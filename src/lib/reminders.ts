import { prisma } from "@/lib/db";
import { notifyReminder } from "@/lib/notify";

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
      const result = await notifyReminder(booking, "reminder24");
      if (result.ok) {
        await prisma.booking.update({ where: { id: booking.id }, data: { reminder24SentAt: new Date() } });
        sent += 1;
      }
    }
    if (!booking.reminder2SentAt && hours <= 2.25 && hours >= 1.25) {
      const result = await notifyReminder(booking, "reminder2");
      if (result.ok) {
        await prisma.booking.update({ where: { id: booking.id }, data: { reminder2SentAt: new Date() } });
        sent += 1;
      }
    }
  }
  return { checked: bookings.length, sent };
}
