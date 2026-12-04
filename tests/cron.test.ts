import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma, prepareSqlite } from "@/lib/db";
import { sendDueReminders } from "@/lib/reminders";
import { GET as remindersGet, POST as remindersPost } from "@/app/api/cron/reminders/route";
import { GET as syncGet, POST as syncPost } from "@/app/api/cron/google-sync/route";

const secret = process.env.CRON_SECRET || "";

function authorized(method: "GET" | "POST", path: string) {
  return new Request(`http://localhost${path}`, {
    method,
    headers: { authorization: `Bearer ${secret}` },
  });
}

beforeEach(async () => {
  await prepareSqlite();
  await prisma.message.deleteMany();
  await prisma.occupancy.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.customer.deleteMany({ where: { phone: "+972521234567" } });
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
    update: { bookable: true, active: true },
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

async function bookingIn(hours: number) {
  const customer = await prisma.customer.upsert({
    where: { phone: "+972521234567" },
    create: { phone: "+972521234567", name: "בדיקת תזכורת" },
    update: { name: "בדיקת תזכורת" },
  });
  const start = new Date(Date.now() + hours * 3_600_000);
  return prisma.booking.create({
    data: {
      publicCode: `REM${Math.floor(hours)}X`,
      serviceId: "mens",
      customerId: customer.id,
      startAt: start,
      endAt: new Date(start.getTime() + 20 * 60_000),
      status: "confirmed",
      priceEstimate: 90,
    },
  });
}

describe("cron routes", () => {
  it("rejects missing and wrong bearer tokens on GET and POST", async () => {
    for (const path of ["/api/cron/reminders", "/api/cron/google-sync"]) {
      const getFn = path.endsWith("reminders") ? remindersGet : syncGet;
      const postFn = path.endsWith("reminders") ? remindersPost : syncPost;
      expect((await getFn(new Request(`http://localhost${path}`))).status).toBe(401);
      expect(
        (
          await postFn(
            new Request(`http://localhost${path}`, {
              method: "POST",
              headers: { authorization: "Bearer not-the-secret" },
            }),
          )
        ).status,
      ).toBe(401);
    }
  });

  it("accepts GET and POST with the bearer secret", async () => {
    expect((await remindersGet(authorized("GET", "/api/cron/reminders"))).status).toBe(200);
    expect((await remindersPost(authorized("POST", "/api/cron/reminders"))).status).toBe(200);
    expect((await syncGet(authorized("GET", "/api/cron/google-sync"))).status).toBe(200);
    expect((await syncPost(authorized("POST", "/api/cron/google-sync"))).status).toBe(200);
  });
});

describe("reminder idempotency", () => {
  it("sends the 24 hour reminder once even when the endpoint is pinged again", async () => {
    await bookingIn(23);
    const first = await sendDueReminders();
    const second = await sendDueReminders();
    expect(first.sent).toBe(1);
    expect(second.sent).toBe(0);
    expect(await prisma.message.count({ where: { template: "haiko_reminder_24h" } })).toBe(1);
  });

  it("sends the 2 hour reminder once across overlapping calls", async () => {
    await bookingIn(2);
    const results = await Promise.all([sendDueReminders(), sendDueReminders()]);
    expect(results.reduce((sum, result) => sum + result.sent, 0)).toBe(1);
    expect(await prisma.message.count({ where: { template: "haiko_reminder_2h" } })).toBe(1);
  });

  it("does not send a reminder outside the windows", async () => {
    await bookingIn(10);
    const result = await sendDueReminders();
    expect(result.sent).toBe(0);
    expect(await prisma.message.count()).toBe(0);
  });
});
