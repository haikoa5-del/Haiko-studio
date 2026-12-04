import { DateTime } from "luxon";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { prisma, prepareSqlite } from "@/lib/db";
import { cancelBookingById, createBooking } from "@/lib/booking";
import { BookingError } from "@/lib/errors";
import { ZONE } from "@/lib/time";

function at(iso: string) {
  return DateTime.fromISO(iso, { zone: ZONE }).toJSDate();
}

beforeAll(async () => {
  await prepareSqlite();
  for (const weekday of [0, 1, 2, 3, 4, 5, 6]) {
    await prisma.workingHours.upsert({
      where: { weekday },
      create: {
        weekday,
        isOpen: true,
        startMin: 480,
        endMin: 1140,
        breakOn: false,
        breakStartMin: 780,
        breakEndMin: 900,
      },
      update: { isOpen: true, startMin: 480, endMin: 1140, breakOn: false },
    });
  }
  await prisma.service.upsert({
    where: { id: "mens" },
    create: {
      id: "mens",
      name: "תספורת גבר",
      description: "בדיקה",
      durationMin: 20,
      priceLabel: "₪90",
      priceEstimate: 90,
      bookable: true,
      active: true,
      sortOrder: 1,
    },
    update: { durationMin: 20, bookable: true, active: true },
  });
  await prisma.service.upsert({
    where: { id: "mens-beard" },
    create: {
      id: "mens-beard",
      name: "תספורת וזקן",
      description: "בדיקה",
      durationMin: 30,
      priceLabel: "₪120–130",
      priceEstimate: 120,
      bookable: true,
      active: true,
      sortOrder: 2,
    },
    update: { durationMin: 30, bookable: true, active: true },
  });
});

beforeEach(async () => {
  await prisma.occupancy.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.block.deleteMany();
  await prisma.message.deleteMany();
  await prisma.syncLog.deleteMany();
  await prisma.externalBusy.deleteMany();
  await prisma.customer.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("double-booking prevention", () => {
  it("lets two different times through and rejects a second booking of the same slot", async () => {
    const first = await createBooking({
      serviceId: "mens",
      start: at("2030-06-02T10:00:00"),
      name: "אורי",
      phone: "0521111111",
      notify: false,
    });
    const second = await createBooking({
      serviceId: "mens",
      start: at("2030-06-02T11:00:00"),
      name: "בר",
      phone: "0522222222",
      notify: false,
    });
    expect(first.id).not.toBe(second.id);
    await expect(
      createBooking({
        serviceId: "mens",
        start: at("2030-06-02T10:00:00"),
        name: "גל",
        phone: "0523333333",
        notify: false,
      }),
    ).rejects.toBeInstanceOf(BookingError);
    expect(await prisma.booking.count({ where: { status: "confirmed" } })).toBe(2);
  });

  it("rejects an overlapping duration even when the start time is different", async () => {
    await createBooking({
      serviceId: "mens-beard",
      start: at("2030-06-02T10:00:00"),
      name: "דני",
      phone: "0524444444",
      notify: false,
    });
    await expect(
      createBooking({
        serviceId: "mens",
        start: at("2030-06-02T10:10:00"),
        name: "הדר",
        phone: "0525555555",
        notify: false,
      }),
    ).rejects.toBeInstanceOf(BookingError);
    expect(await prisma.booking.count()).toBe(1);
  });

  it("allows only one of two concurrent bookings for the same slot", async () => {
    const start = at("2030-06-02T15:00:00");
    const results = await Promise.allSettled([
      createBooking({ serviceId: "mens", start, name: "זיו", phone: "0526666666", notify: false }),
      createBooking({ serviceId: "mens", start, name: "חן", phone: "0527777777", notify: false }),
    ]);
    const fulfilled = results.filter((result) => result.status === "fulfilled");
    expect(fulfilled).toHaveLength(1);
    expect(await prisma.booking.count()).toBe(1);
    expect(await prisma.occupancy.count()).toBe(2);
  });

  it("frees the slot after cancellation so it can be booked again", async () => {
    const start = at("2030-06-02T16:00:00");
    const booking = await createBooking({
      serviceId: "mens",
      start,
      name: "טל",
      phone: "0528888888",
      notify: false,
    });
    await cancelBookingById(booking.id, false);
    const again = await createBooking({
      serviceId: "mens",
      start,
      name: "יובל",
      phone: "0529999999",
      notify: false,
    });
    expect(again.publicCode).not.toBe(booking.publicCode);
    expect(await prisma.booking.count({ where: { status: "confirmed" } })).toBe(1);
  });

  it("rejects a phone number that is not an Israeli mobile", async () => {
    await expect(
      createBooking({
        serviceId: "mens",
        start: at("2030-06-02T17:00:00"),
        name: "כפיר",
        phone: "031234567",
        notify: false,
      }),
    ).rejects.toThrow("מספר נייד ישראלי לא תקין");
  });
});
