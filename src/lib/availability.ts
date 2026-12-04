import { DateTime } from "luxon";
import { prisma } from "@/lib/db";
import { generateSlots, type BusyInterval, type DayHours } from "@/lib/slots";
import { dayBounds, parseDay, weekdayIndex, ZONE } from "@/lib/time";

export async function loadHours(weekday: number): Promise<DayHours | null> {
  const row = await prisma.workingHours.findUnique({ where: { weekday } });
  if (!row) return null;
  return row;
}

export async function busyIntervals(
  dayStart: Date,
  dayEnd: Date,
  excludeBookingId?: string,
): Promise<BusyInterval[]> {
  const [cells, external] = await Promise.all([
    prisma.occupancy.findMany({
      where: {
        startAt: { gte: dayStart, lt: dayEnd },
        ...(excludeBookingId
          ? { OR: [{ bookingId: null }, { bookingId: { not: excludeBookingId } }] }
          : {}),
      },
      select: { startAt: true, endAt: true },
    }),
    prisma.externalBusy.findMany({
      where: { startAt: { lt: dayEnd }, endAt: { gt: dayStart } },
      select: { startAt: true, endAt: true },
    }),
  ]);
  return [
    ...cells.map((cell) => ({ start: cell.startAt, end: cell.endAt })),
    ...external.map((item) => ({ start: item.startAt, end: item.endAt })),
  ];
}

export async function slotsForService(
  serviceId: string,
  date: string,
  now = new Date(),
  excludeBookingId?: string,
) {
  const service = await prisma.service.findUnique({ where: { id: serviceId } });
  if (!service || !service.active || !service.bookable) return [];
  const day = parseDay(date);
  if (!day) return [];
  const off = await prisma.dayOff.findUnique({ where: { date } });
  if (off) return [];
  const hours = await loadHours(weekdayIndex(day));
  if (!hours) return [];
  const { start, end } = dayBounds(date);
  const busy = await busyIntervals(start, end, excludeBookingId);
  return generateSlots({
    date,
    durationMin: service.durationMin,
    hours,
    busy,
    now,
    zone: ZONE,
  });
}

export async function monthAvailability(
  serviceId: string,
  month: string,
  now = new Date(),
  excludeBookingId?: string,
) {
  const cursor = DateTime.fromISO(`${month}-01`, { zone: ZONE });
  if (!cursor.isValid) return [];
  const days = cursor.daysInMonth ?? 30;
  const result: Array<{ date: string; closed: boolean; count: number }> = [];
  for (let day = 1; day <= days; day += 1) {
    const date = cursor.set({ day }).toFormat("yyyy-MM-dd");
    const slots = await slotsForService(serviceId, date, now, excludeBookingId);
    const hours = await loadHours(weekdayIndex(cursor.set({ day })));
    const off = await prisma.dayOff.findUnique({ where: { date } });
    result.push({
      date,
      closed: Boolean(off) || !hours?.isOpen,
      count: slots.length,
    });
  }
  return result;
}
