import { DateTime } from "luxon";
import { business } from "@/lib/business";

export const ZONE = business.zone;

export function nowZoned() {
  return DateTime.now().setZone(ZONE);
}

export function fromJs(date: Date) {
  return DateTime.fromJSDate(date, { zone: ZONE });
}

export function dayKey(date: Date | DateTime) {
  const dt = date instanceof DateTime ? date.setZone(ZONE) : fromJs(date);
  return dt.toFormat("yyyy-MM-dd");
}

export function formatTime(date: Date) {
  return fromJs(date).toFormat("HH:mm");
}

export function formatLongDate(date: Date | string) {
  const dt = typeof date === "string" ? DateTime.fromISO(date, { zone: ZONE }) : fromJs(date);
  return new Intl.DateTimeFormat("he-IL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: ZONE,
  }).format(dt.toJSDate());
}

export function formatShortDate(date: Date | string) {
  const dt = typeof date === "string" ? DateTime.fromISO(date, { zone: ZONE }) : fromJs(date);
  return new Intl.DateTimeFormat("he-IL", {
    day: "numeric",
    month: "short",
    timeZone: ZONE,
  }).format(dt.toJSDate());
}

export const WEEKDAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"] as const;
export const WEEKDAYS_SHORT = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"] as const;

/** Sunday = 0 ... Saturday = 6, matching the stored working hours. */
export function weekdayIndex(dt: DateTime) {
  return dt.setZone(ZONE).weekday % 7;
}

export function parseDay(date: string) {
  const dt = DateTime.fromISO(date, { zone: ZONE });
  if (!dt.isValid || dt.toFormat("yyyy-MM-dd") !== date) return null;
  return dt.startOf("day");
}

export function minutesLabel(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function startOfWeek(dt: DateTime) {
  const z = dt.setZone(ZONE).startOf("day");
  return z.minus({ days: z.weekday % 7 });
}

export function dayBounds(date: string) {
  const start = DateTime.fromISO(date, { zone: ZONE }).startOf("day");
  return { start: start.toJSDate(), end: start.plus({ days: 1 }).toJSDate() };
}

export function googleUtcStamp(date: Date) {
  return DateTime.fromJSDate(date, { zone: "utc" }).toFormat("yyyyMMdd'T'HHmmss'Z'");
}
