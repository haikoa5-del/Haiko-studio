import { DateTime } from "luxon";
import { describe, expect, it } from "vitest";
import { generateSlots, occupancyStarts, type DayHours } from "@/lib/slots";
import { ZONE } from "@/lib/time";

const studio: DayHours = {
  isOpen: true,
  startMin: 480,
  endMin: 1140,
  breakOn: true,
  breakStartMin: 780,
  breakEndMin: 900,
};

const friday: DayHours = {
  isOpen: true,
  startMin: 480,
  endMin: 780,
  breakOn: false,
  breakStartMin: 780,
  breakEndMin: 900,
};

const closed: DayHours = { ...friday, isOpen: false };

function labels(date: string, hours: DayHours, durationMin: number, extra?: { busy?: { start: Date; end: Date }[]; now?: Date }) {
  return generateSlots({ date, durationMin, hours, zone: ZONE, ...extra }).map((slot) => slot.label);
}

function at(iso: string) {
  return DateTime.fromISO(iso, { zone: ZONE }).toJSDate();
}

describe("slot availability", () => {
  it("offers Sunday studio slots around the break and keeps a 20 minute service inside opening hours", () => {
    const open = labels("2026-12-06", studio, 20);
    expect(open[0]).toBe("08:00");
    expect(open).toContain("12:40");
    expect(open).not.toContain("12:50");
    expect(open).not.toContain("13:00");
    expect(open).not.toContain("14:50");
    expect(open).toContain("15:00");
    expect(open.at(-1)).toBe("18:40");
    expect(open).not.toContain("18:50");
  });

  it("closes Friday at 13:00 and keeps Saturday shut", () => {
    const open = labels("2026-12-04", friday, 30);
    expect(open).toContain("12:30");
    expect(open).not.toContain("12:40");
    expect(labels("2026-12-05", closed, 20)).toEqual([]);
  });

  it("removes slots that overlap a busy interval and hides times that already passed", () => {
    const busy = [{ start: at("2026-12-06T09:00:00"), end: at("2026-12-06T09:30:00") }];
    const open = labels("2026-12-06", { ...studio, breakOn: false }, 20, { busy });
    expect(open).toContain("08:40");
    expect(open).not.toContain("08:50");
    expect(open).not.toContain("09:00");
    expect(open).not.toContain("09:20");
    expect(open).toContain("09:30");

    const later = labels("2026-12-06", { ...studio, breakOn: false }, 20, { now: at("2026-12-06T10:00:00") });
    expect(later).not.toContain("10:00");
    expect(later).not.toContain("10:10");
    expect(later).toContain("10:20");
  });

  it("locks every 10 minute cell a service touches, including overlaps", () => {
    const thirty = occupancyStarts(at("2030-06-02T10:00:00"), at("2030-06-02T10:30:00"));
    const twenty = occupancyStarts(at("2030-06-02T10:20:00"), at("2030-06-02T10:40:00"));
    expect(thirty).toHaveLength(3);
    expect(twenty).toHaveLength(2);
    const shared = thirty.filter((cell) => twenty.some((other) => other.getTime() === cell.getTime()));
    expect(shared).toHaveLength(1);
  });
});
