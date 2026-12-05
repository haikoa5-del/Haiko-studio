import { prisma } from "@/lib/db";
import {
  deleteGoogleEvent,
  ensureGoogleWatch,
  googleConfigured,
  syncGoogleCalendar,
  upsertGoogleEvent,
} from "@/lib/google";

async function log(action: string, detail: string) {
  await prisma.syncLog.create({ data: { provider: "google", action, detail: detail.slice(0, 400) } });
}

export async function pushBookingToCalendar(bookingId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { customer: true, service: true },
  });
  if (!booking) return;
  const label = `${booking.customer.name} · ${booking.service.name} · ${booking.publicCode}`;
  if (!googleConfigured()) {
    await prisma.booking.update({
      where: { id: bookingId },
      data: { googleSyncStatus: "unconfigured" },
    });
    await log("upsert", `${label} (חסרים מפתחות Google)`);
    return;
  }
  const conn = await prisma.googleConnection.findUnique({ where: { id: "owner" } });
  if (!conn) {
    await prisma.booking.update({ where: { id: bookingId }, data: { googleSyncStatus: "unconfigured" } });
    await log("upsert", `${label} — היומן עדיין לא מחובר`);
    return;
  }
  try {
    const eventId = await upsertGoogleEvent(bookingId);
    await prisma.booking.update({
      where: { id: bookingId },
      data: { googleEventId: eventId, googleSyncStatus: "synced" },
    });
    await log("upsert", label);
  } catch (error) {
    const detail = error instanceof Error ? error.message : "שגיאת סנכרון";
    await prisma.booking.update({ where: { id: bookingId }, data: { googleSyncStatus: "error" } });
    await log("error", `${label}: ${detail}`);
  }
}

export async function removeBookingFromCalendar(booking: { id: string; googleEventId: string | null; publicCode: string }) {
  if (!googleConfigured()) {
    await prisma.booking.update({
      where: { id: booking.id },
      data: { googleSyncStatus: "unconfigured" },
    });
    await log("delete", `${booking.publicCode} (חסרים מפתחות Google)`);
    return;
  }
  try {
    await deleteGoogleEvent(booking.googleEventId);
    await prisma.booking.update({ where: { id: booking.id }, data: { googleSyncStatus: "synced" } });
    await log("delete", booking.publicCode);
  } catch (error) {
    const detail = error instanceof Error ? error.message : "שגיאת מחיקה";
    await log("error", `${booking.publicCode}: ${detail}`);
  }
}

export async function runCalendarSync() {
  if (!googleConfigured()) {
    await log("poll", "חסרים מפתחות Google — הסנכרון לא רץ");
    return { mode: "unconfigured", imported: 0 };
  }
  const conn = await prisma.googleConnection.findUnique({ where: { id: "owner" } });
  if (!conn) {
    await log("poll", "היומן לא מחובר");
    return { mode: "disconnected", imported: 0 };
  }
  try {
    const result = await syncGoogleCalendar();
    await ensureGoogleWatch();
    const pending = await prisma.booking.findMany({
      where: { status: "confirmed", googleSyncStatus: { in: ["pending", "error"] } },
      take: 25,
      select: { id: true },
    });
    for (const row of pending) await pushBookingToCalendar(row.id);
    await log("poll", `יובאו ${result.imported} אירועים תפוסים`);
    return { mode: "live", imported: result.imported };
  } catch (error) {
    const detail = error instanceof Error ? error.message : "שגיאת סנכרון";
    await prisma.googleConnection.update({ where: { id: "owner" }, data: { lastSyncError: detail.slice(0, 300) } });
    await log("error", detail);
    return { mode: "error", imported: 0 };
  }
}
