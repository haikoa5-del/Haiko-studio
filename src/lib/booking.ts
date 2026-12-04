import { Prisma } from "@prisma/client";
import { prisma, prepareSqlite } from "@/lib/db";
import { BookingError } from "@/lib/errors";
import { normalizePhone } from "@/lib/phone";
import { occupancyStarts } from "@/lib/slots";
import { slotsForService } from "@/lib/availability";
import { signBookingId } from "@/lib/sign";
import { pushBookingToCalendar, removeBookingFromCalendar } from "@/lib/calendar-sync";
import { notifyBookingCancelled, notifyBookingChanged, notifyBookingConfirmed } from "@/lib/notify";
import { fromJs } from "@/lib/time";

function isUnique(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

function makeCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

async function assertFreeExternal(start: Date, end: Date, tx: Prisma.TransactionClient) {
  const clash = await tx.externalBusy.findFirst({
    where: { startAt: { lt: end }, endAt: { gt: start } },
  });
  if (clash) throw new BookingError("השעה תפוסה ביומן. בחרו שעה אחרת.");
}

export async function createBooking(input: {
  serviceId: string;
  start: Date;
  name: string;
  phone: string;
  notes?: string;
  source?: "online" | "admin";
  notify?: boolean;
}) {
  await prepareSqlite();
  const service = await prisma.service.findUnique({ where: { id: input.serviceId } });
  if (!service || !service.active || !service.bookable) {
    throw new BookingError("השירות לא זמין לקביעה באתר.");
  }
  const name = input.name.trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 80) throw new BookingError("איך לקרוא לכם? שם מלא קצר מדי");
  const phone = normalizePhone(input.phone);
  if (!phone) throw new BookingError("מספר נייד ישראלי לא תקין");
  const notes = (input.notes ?? "").trim().slice(0, 500);
  const date = fromJs(input.start).toFormat("yyyy-MM-dd");
  const slots = await slotsForService(service.id, date);
  const match = slots.find((slot) => Math.abs(slot.start.getTime() - input.start.getTime()) < 1000);
  if (!match) throw new BookingError("השעה לא פנויה. בחרו שעה אחרת.");

  try {
    const booking = await prisma.$transaction(async (tx) => {
      await assertFreeExternal(match.start, match.end, tx);
      const customer = await tx.customer.upsert({
        where: { phone },
        create: { phone, name },
        update: { name },
      });
      let createdId = "";
      for (let attempt = 0; attempt < 4; attempt += 1) {
        try {
          const row = await tx.booking.create({
            data: {
              publicCode: makeCode(),
              serviceId: service.id,
              customerId: customer.id,
              startAt: match.start,
              endAt: match.end,
              notes,
              priceEstimate: service.priceEstimate ?? 0,
              source: input.source ?? "online",
              status: "confirmed",
            },
          });
          createdId = row.id;
          break;
        } catch (error) {
          if (isUnique(error) && attempt < 3) continue;
          throw error;
        }
      }
      if (!createdId) throw new BookingError("משהו השתבש. נסו שוב בעוד רגע.");
      const cells = occupancyStarts(match.start, match.end);
      await tx.occupancy.createMany({
        data: cells.map((startAt) => ({
          startAt,
          endAt: new Date(startAt.getTime() + 10 * 60 * 1000),
          kind: "booking",
          bookingId: createdId,
        })),
      });
      return tx.booking.findUniqueOrThrow({
        where: { id: createdId },
        include: { service: true, customer: true },
      });
    });

    if (input.notify !== false) {
      const token = await signBookingId(booking.id);
      await notifyBookingConfirmed(booking, token).catch((error) => console.error(error));
      await pushBookingToCalendar(booking.id).catch((error) => console.error(error));
    }
    return booking;
  } catch (error) {
    if (error instanceof BookingError) throw error;
    if (isUnique(error)) throw new BookingError("השעה נתפסה ביומן. בחרו שעה אחרת.");
    throw error;
  }
}

export async function cancelBookingById(id: string, notify = true) {
  await prepareSqlite();
  const existing = await prisma.booking.findUnique({
    where: { id },
    include: { service: true, customer: true },
  });
  if (!existing) throw new BookingError("התור לא נמצא");
  if (existing.status === "cancelled") return existing;
  await prisma.$transaction([
    prisma.occupancy.deleteMany({ where: { bookingId: id } }),
    prisma.booking.update({ where: { id }, data: { status: "cancelled" } }),
  ]);
  const booking = { ...existing, status: "cancelled" };
  if (notify) {
    await notifyBookingCancelled(booking).catch((error) => console.error(error));
    await removeBookingFromCalendar(booking).catch((error) => console.error(error));
  }
  return booking;
}

export async function rescheduleBooking(id: string, start: Date, notify = true) {
  await prepareSqlite();
  const existing = await prisma.booking.findUnique({
    where: { id },
    include: { service: true, customer: true },
  });
  if (!existing || existing.status !== "confirmed") throw new BookingError("התור לא נמצא או שכבר בוטל");
  const date = fromJs(start).toFormat("yyyy-MM-dd");
  const slots = await slotsForService(existing.serviceId, date, new Date(), id);
  const sameSlot = Math.abs(existing.startAt.getTime() - start.getTime()) < 1000;
  const match =
    slots.find((slot) => Math.abs(slot.start.getTime() - start.getTime()) < 1000) ??
    (sameSlot
      ? { start: existing.startAt, end: existing.endAt, label: "" }
      : undefined);
  if (!match) throw new BookingError("השעה לא פנויה. בחרו שעה אחרת.");

  try {
    const booking = await prisma.$transaction(async (tx) => {
      await tx.occupancy.deleteMany({ where: { bookingId: id } });
      await assertFreeExternal(match.start, match.end, tx);
      const cells = occupancyStarts(match.start, match.end);
      await tx.occupancy.createMany({
        data: cells.map((startAt) => ({
          startAt,
          endAt: new Date(startAt.getTime() + 10 * 60 * 1000),
          kind: "booking",
          bookingId: id,
        })),
      });
      return tx.booking.update({
        where: { id },
        data: { startAt: match.start, endAt: match.end, googleSyncStatus: "pending" },
        include: { service: true, customer: true },
      });
    });
    if (notify) {
      const token = await signBookingId(booking.id);
      await notifyBookingChanged(booking, token).catch((error) => console.error(error));
      await pushBookingToCalendar(booking.id).catch((error) => console.error(error));
    }
    return booking;
  } catch (error) {
    if (error instanceof BookingError) throw error;
    if (isUnique(error)) throw new BookingError("השעה נתפסה ביומן. בחרו שעה אחרת.");
    throw error;
  }
}

export async function createBlock(start: Date, end: Date, reason: string) {
  await prepareSqlite();
  if (end.getTime() <= start.getTime()) throw new BookingError("שעת הסיום חייבת להיות אחרי ההתחלה");
  const cells = occupancyStarts(start, end);
  if (cells.length === 0) throw new BookingError("טווח הזמן קצר מדי");
  try {
    return await prisma.$transaction(async (tx) => {
      const block = await tx.block.create({
        data: { startAt: start, endAt: end, reason: reason.trim().slice(0, 200) },
      });
      await tx.occupancy.createMany({
        data: cells.map((startAt) => ({
          startAt,
          endAt: new Date(startAt.getTime() + 10 * 60 * 1000),
          kind: "block",
          blockId: block.id,
        })),
      });
      return block;
    });
  } catch (error) {
    if (isUnique(error)) throw new BookingError("הטווח חופף לתור או לחסימה קיימת");
    throw error;
  }
}

export async function deleteBlock(id: string) {
  await prisma.block.delete({ where: { id } });
}

export async function markNoShow(id: string) {
  const booking = await prisma.booking.update({
    where: { id },
    data: { status: "no_show" },
    include: { customer: true },
  });
  const count = await prisma.booking.count({
    where: { customerId: booking.customerId, status: "no_show" },
  });
  await prisma.customer.update({
    where: { id: booking.customerId },
    data: { noShowCount: count },
  });
  return booking;
}
