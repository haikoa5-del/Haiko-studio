import { DateTime } from "luxon";
import { ZONE } from "@/lib/time";

export const STEP_MIN = 10;

export type DayHours = {
  isOpen: boolean;
  startMin: number;
  endMin: number;
  breakOn: boolean;
  breakStartMin: number;
  breakEndMin: number;
};

export type BusyInterval = { start: Date; end: Date };

export type Slot = { start: Date; end: Date; label: string };

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number) {
  return aStart < bEnd && aEnd > bStart;
}

export function generateSlots(opts: {
  date: string;
  durationMin: number;
  hours: DayHours;
  busy?: BusyInterval[];
  now?: Date;
  leadMin?: number;
  stepMin?: number;
  zone?: string;
}): Slot[] {
  const zone = opts.zone ?? ZONE;
  const step = opts.stepMin ?? STEP_MIN;
  const { hours, durationMin, date } = opts;
  if (!hours.isOpen || durationMin <= 0 || hours.endMin <= hours.startMin) return [];

  const day = DateTime.fromISO(date, { zone }).startOf("day");
  if (!day.isValid) return [];

  const busy = (opts.busy ?? []).map((item) => ({
    start: item.start.getTime(),
    end: item.end.getTime(),
  }));
  const nowMs = opts.now ? opts.now.getTime() : null;
  const leadMs = (opts.leadMin ?? 15) * 60 * 1000;
  const slots: Slot[] = [];

  for (let min = hours.startMin; min + durationMin <= hours.endMin; min += step) {
    if (
      hours.breakOn &&
      overlaps(min, min + durationMin, hours.breakStartMin, hours.breakEndMin)
    ) {
      continue;
    }
    const start = day.plus({ minutes: min });
    const end = start.plus({ minutes: durationMin });
    if (!start.isValid || !end.isValid) continue;
    const startMs = start.toMillis();
    const endMs = end.toMillis();
    if (nowMs != null && startMs < nowMs + leadMs) continue;
    if (busy.some((item) => overlaps(startMs, endMs, item.start, item.end))) continue;
    slots.push({
      start: start.toJSDate(),
      end: end.toJSDate(),
      label: start.toFormat("HH:mm"),
    });
  }
  return slots;
}

/** Every 10-minute cell touched by [start, end). These rows are the slot lock. */
export function occupancyStarts(start: Date, end: Date, stepMin = STEP_MIN, zone = ZONE): Date[] {
  const startDt = DateTime.fromJSDate(start, { zone });
  const endDt = DateTime.fromJSDate(end, { zone });
  if (!startDt.isValid || !endDt.isValid || endDt <= startDt) return [];

  const cells: Date[] = [];
  let day = startDt.startOf("day");
  const lastDay = endDt.startOf("day");
  while (day <= lastDay) {
    const dayStartMin = day.hasSame(startDt, "day")
      ? Math.round(startDt.diff(day, "minutes").minutes)
      : 0;
    const dayEndMin = day.hasSame(endDt, "day")
      ? Math.round(endDt.diff(day, "minutes").minutes)
      : 24 * 60;
    let min = Math.floor(dayStartMin / stepMin) * stepMin;
    for (; min < dayEndMin; min += stepMin) {
      if (min + stepMin > dayStartMin) cells.push(day.plus({ minutes: min }).toJSDate());
    }
    day = day.plus({ days: 1 });
    if (cells.length > 24 * 14) break;
  }
  return cells;
}
