import type { Booking, Customer, Service } from "@prisma/client";
import { prisma } from "@/lib/db";
import { notifyReminder } from "@/lib/notify";

type FullBooking = Booking & { customer: Customer; service: Service };
type ReminderField = "reminder24SentAt" | "reminder2SentAt";

/**
 * Claim the reminder with a conditional update before sending.
 * A second caller, even one that loaded the same row, updates zero rows and does not send.
 * If the send fails, the claim is released so a later ping can retry.
 */
async function claimAndSend(booking: FullBooking, field: ReminderField, which: "reminder24" | "reminder2") {
  const claimed = await prisma.booking.updateMany({
    where: { id: booking.id, status: "confirmed", [field]: null },
    data: { [field]: new Date() },
  });
  if (claimed.count !== 1) return false;
  try {
    const result = await notifyReminder(booking, which);
    if (!result.ok) {
      await prisma.booking.update({ where: { id: booking.id }, data: { [field]: null } });
      return false;
    }
    return true;
  } catch (error) {
    console.error(error);
    await prisma.booking.update({ where: { id: booking.id }, data: { [field]: null } });
    return false;
  }
}

export async function sendDueReminders(now = new Date()) {
  const horizon = new Date(now.getTime() + 26 * 60 * 60 * 1000);
  const bookings = await prisma.booking.findMany({
    where: { status: "confirmed", startAt: { gt: now, lt: horizon } },
    include: { customer: true, service: true },
  });
  let sent = 0;
  for (const booking of bookings) {
    const hours = (booking.startAt.getTime() - now.getTime()) / 3_600_000;
    if (!booking.reminder24SentAt && hours <= 25 && hours >= 22) {
      if (await claimAndSend(booking, "reminder24SentAt", "reminder24")) sent += 1;
    }
    if (!booking.reminder2SentAt && hours <= 2.25 && hours >= 1.25) {
      if (await claimAndSend(booking, "reminder2SentAt", "reminder2")) sent += 1;
    }
  }
  return { checked: bookings.length, sent };
}
