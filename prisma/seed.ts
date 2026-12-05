import { DateTime } from "luxon";
import { prisma, prepareSqlite } from "../src/lib/db";
import { CANONICAL_SERVICES, DEFAULT_HOURS } from "../src/lib/catalog";
import { createBooking } from "../src/lib/booking";
import { handleIncoming } from "../src/lib/bot";
import { slotsForService } from "../src/lib/availability";
import { nowZoned, startOfWeek, ZONE } from "../src/lib/time";

async function main() {
  await prepareSqlite();
  // Upsert by stable id so a later build updates the same row. Includes תספורת מספריים.
  for (const service of CANONICAL_SERVICES) {
    await prisma.service.upsert({
      where: { id: service.id },
      create: { ...service, active: true },
      update: service,
    });
  }
  if ((await prisma.workingHours.count()) === 0) {
    for (const row of DEFAULT_HOURS) await prisma.workingHours.create({ data: row });
  }
  await prisma.setting.upsert({
    where: { key: "missYouWeeks" },
    create: { key: "missYouWeeks", value: "8" },
    update: {},
  });

  if (process.env.APP_MODE === "live") {
    console.log("catalog ready, demo customers skipped in live mode");
    return;
  }
  if (await prisma.customer.findUnique({ where: { phone: "+972521000001" } })) {
    console.log("demo data already present");
    return;
  }

  const now = nowZoned();
  const week = startOfWeek(now);
  const samples = [
    { name: "יוסי כהן", phone: "0521000001", serviceId: "mens", tags: "פייד, רגיש למכונה", notes: "הערה פרטית: פייד, רגיש למכונה, מגיע עם ילד", daysAgo: 3 },
    { name: "דניאל לוי", phone: "0521000002", serviceId: "beard", tags: "", notes: "", daysAgo: 1 },
    { name: "איתי מזרחי", phone: "0531000006", serviceId: "mens-beard", tags: "זקן", notes: "", daysAgo: 2 },
    { name: "משה אביב", phone: "0521000004", serviceId: "scissors-beard", tags: "מתגעגעים", notes: "לא היה כבר כמה חודשים", daysAgo: 80 },
    { name: "רועי חדד", phone: "0581000005", serviceId: "mens", tags: "", notes: "", daysAgo: 18, status: "no_show" },
  ];

  for (const [index, sample] of samples.entries()) {
    const shifted = now.minus({ days: sample.daysAgo }).set({ hour: 10 + (index % 3), minute: 0, second: 0, millisecond: 0 });
    const when = shifted.weekday % 7 === 6 ? shifted.minus({ days: 1 }) : shifted;
    const start = when.toJSDate();
    const service = CANONICAL_SERVICES.find((item) => item.id === sample.serviceId)!;
    const customer = await prisma.customer.create({
      data: {
        phone: `+972${sample.phone.slice(1)}`,
        name: sample.name,
        tags: sample.tags,
        notes: sample.notes,
        noShowCount: sample.status === "no_show" ? 1 : 0,
      },
    });
    await prisma.booking.create({
      data: {
        publicCode: `DEMO${1000 + index}`,
        serviceId: service.id,
        customerId: customer.id,
        startAt: start,
        endAt: DateTime.fromJSDate(start).plus({ minutes: service.durationMin }).toJSDate(),
        status: sample.status ?? "confirmed",
        notes: sample.notes,
        priceEstimate: service.priceEstimate ?? 0,
        source: "admin",
        googleSyncStatus: "mock",
        googleEventId: `mock-demo-${index}`,
      },
    });
  }

  for (let index = 0; index < 5; index += 1) {
    const day = week.plus({ days: index });
    if (day.startOf("day") >= now.startOf("day")) continue;
    const start = day.set({ hour: 16, minute: 0, second: 0, millisecond: 0 }).toJSDate();
    const service = CANONICAL_SERVICES[index % 3];
    const phone = `+97252111000${index}`;
    const customer = await prisma.customer.create({
      data: { phone, name: `לקוח שבוע ${index + 1}` },
    });
    await prisma.booking.create({
      data: {
        publicCode: `WEEK${1000 + index}`,
        serviceId: service.id,
        customerId: customer.id,
        startAt: start,
        endAt: DateTime.fromJSDate(start, { zone: ZONE }).plus({ minutes: service.durationMin }).toJSDate(),
        priceEstimate: service.priceEstimate ?? 0,
        source: "online",
        googleSyncStatus: "mock",
      },
    });
  }

  let upcoming: Date | null = null;
  for (let offset = 0; offset < 14; offset += 1) {
    const date = now.plus({ days: offset }).toFormat("yyyy-MM-dd");
    const slots = await slotsForService("kids", date);
    const pick = slots.find((slot) => slot.label === "11:00") ?? slots[0];
    if (pick) {
      upcoming = pick.start;
      break;
    }
  }
  if (upcoming) {
    await createBooking({
      serviceId: "kids",
      start: upcoming,
      name: "נועם ברק",
      phone: "0521000003",
      notes: "ילד, פעם ראשונה בסטודיו",
      source: "online",
    });
  }

  await handleIncoming({
    from: "0521000007",
    text: "יש חניה ליד הבית? אפשר להגיע עם עגלה?",
    waId: "seed-inbox-1",
    profileName: "גל עדן",
  });
  await handleIncoming({
    from: "0521000002",
    text: "מה שעות הפתיחה?",
    waId: "seed-hours-1",
    profileName: "דניאל לוי",
  });

  console.log("seed complete");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
