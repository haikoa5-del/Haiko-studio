import { prisma } from "@/lib/db";
import { baseUrl, business, waLink } from "@/lib/business";
import { matchIntent, type Intent } from "@/lib/intents";
import { normalizePhone, formatPhone } from "@/lib/phone";
import { CANONICAL_SERVICES } from "@/lib/catalog";
import { signBookingId } from "@/lib/sign";
import { formatLongDate, formatTime } from "@/lib/time";
import { sendSessionText } from "@/lib/whatsapp";

const HOURS_TEXT = [
  `שעות הפתיחה של ${business.name}:`,
  "ראשון–חמישי 08:00–19:00 (הפסקה 13:00–15:00)",
  "שישי 08:00–13:00",
  "שבת סגור",
  "אם חייקו שינה שעות ביומן, השעות באתר הן הקובעות.",
].join("\n");

function addressText() {
  return [
    `הכתובת: ${business.address}`,
    business.entry,
    `ניווט ב-Waze: ${business.wazeUrl}`,
    `טלפון: ${business.phoneDisplay}`,
  ].join("\n");
}

async function pricesText() {
  const services = await prisma.service.findMany({
    where: { active: true },
    orderBy: { sortOrder: "asc" },
  });
  const rows = (services.length ? services : CANONICAL_SERVICES).map((service) => {
    const duration = "bookable" in service && service.bookable === false ? service.priceLabel : `${service.priceLabel} · ${service.durationMin} דק׳`;
    return `• ${service.name} — ${duration}`;
  });
  return [`המחירון של ${business.name} (${business.paymentNote})`, ...rows, `לקביעת תור: ${baseUrl()}`].join("\n");
}

async function cancelText(phone: string | null) {
  const lines = [
    "כדי לבטל או לשנות תור משתמשים בקישור מהאישור, או מזינים את קוד התור באתר.",
    baseUrl(),
  ];
  if (!phone) return lines.join("\n");
  const customer = await prisma.customer.findUnique({
    where: { phone },
    include: {
      bookings: {
        where: { status: "confirmed", startAt: { gte: new Date() } },
        include: { service: true },
        orderBy: { startAt: "asc" },
        take: 3,
      },
    },
  });
  if (!customer || customer.bookings.length === 0) {
    lines.push("לא מצאנו תור פעיל למספר הזה. אם הקוד אצלכם, אפשר לבטל דרך האתר.");
    return lines.join("\n");
  }
  lines.push("התורים הפעילים:");
  for (const booking of customer.bookings) {
    const token = await signBookingId(booking.id);
    lines.push(
      `• ${booking.service.name}, ${formatLongDate(booking.startAt)} ${formatTime(booking.startAt)} — ${baseUrl()}/booking/manage?token=${encodeURIComponent(token)}`,
    );
  }
  return lines.join("\n");
}

export async function replyForIntent(intent: Intent, phone: string | null) {
  if (intent === "hours") return HOURS_TEXT;
  if (intent === "address") return addressText();
  if (intent === "prices") return pricesText();
  if (intent === "book") {
    return [`בשמחה. קובעים תור כאן, והשעה נתפסת מיד:`, baseUrl(), business.paymentNote].join("\n");
  }
  if (intent === "cancel") return cancelText(phone);
  return null;
}

export async function handleIncoming(input: {
  from: string;
  text: string;
  waId?: string | null;
  profileName?: string | null;
}) {
  const phone = normalizePhone(input.from);
  const storedPhone = phone ?? input.from.replace(/\s/g, "").slice(0, 20);
  if (input.waId) {
    const existing = await prisma.message.findUnique({ where: { waId: input.waId } });
    if (existing) return { intent: "unknown" as Intent, reply: null, duplicate: true };
  }
  let customer = phone ? await prisma.customer.findUnique({ where: { phone } }) : null;
  if (phone && !customer) {
    customer = await prisma.customer.create({
      data: { phone, name: (input.profileName || "לקוח וואטסאפ").slice(0, 80) },
    });
  }

  const intent = matchIntent(input.text);
  await prisma.message.create({
    data: {
      phone: storedPhone,
      customerId: customer?.id,
      direction: "in",
      body: input.text.slice(0, 4000),
      kind: "customer",
      status: intent === "unknown" ? "unread" : "auto_replied",
      waId: input.waId || null,
    },
  });

  const reply = await replyForIntent(intent, phone);
  if (reply) {
    await sendSessionText({
      to: storedPhone,
      body: reply,
      customerId: customer?.id,
      kind: "auto",
    });
  }
  return { intent, reply, duplicate: false, phone: storedPhone, display: formatPhone(storedPhone) };
}

export { waLink };
