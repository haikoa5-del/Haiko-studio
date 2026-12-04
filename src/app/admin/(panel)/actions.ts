"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { DateTime } from "luxon";
import { clearSessionCookie, requireAdmin } from "@/lib/auth";
import { handleIncoming } from "@/lib/bot";
import { cancelBookingById, createBlock, createBooking, deleteBlock, markNoShow } from "@/lib/booking";
import { isMockMode } from "@/lib/business";
import { prisma } from "@/lib/db";
import { BookingError } from "@/lib/errors";
import { normalizePhone } from "@/lib/phone";
import { ZONE } from "@/lib/time";
import type { HoursDraft, ServiceDraft } from "@/lib/drafts";
import { sendSessionText } from "@/lib/whatsapp";

export async function logout() {
  await clearSessionCookie();
  redirect("/admin/login");
}

function atLocal(date: string, time: string) {
  const value = DateTime.fromISO(`${date}T${time}`, { zone: ZONE });
  if (!value.isValid) throw new BookingError("שעה לא תקינה");
  return value.toJSDate();
}

export async function manualBook(input: { serviceId: string; start: string; name: string; phone: string; notes?: string }) {
  await requireAdmin();
  try {
    await createBooking({
      serviceId: input.serviceId,
      start: new Date(input.start),
      name: input.name,
      phone: input.phone,
      notes: input.notes,
      source: "admin",
    });
  } catch (error) {
    return { error: error instanceof BookingError ? error.message : "לא הצלחנו לקבוע" };
  }
  revalidatePath("/admin");
  return { ok: true as const };
}

export async function blockTime(input: { date: string; start: string; end: string; reason: string }) {
  await requireAdmin();
  try {
    await createBlock(atLocal(input.date, input.start), atLocal(input.date, input.end), input.reason || "חסימה");
  } catch (error) {
    return { error: error instanceof BookingError ? error.message : "לא הצלחנו לחסום" };
  }
  revalidatePath("/admin");
  return { ok: true as const };
}

export async function removeBlock(id: string) {
  await requireAdmin();
  await deleteBlock(id);
  revalidatePath("/admin");
}

export async function adminCancel(id: string) {
  await requireAdmin();
  await cancelBookingById(id);
  revalidatePath("/admin");
}

export async function adminNoShow(id: string) {
  await requireAdmin();
  await markNoShow(id);
  revalidatePath("/admin");
  revalidatePath("/admin/customers");
}

export async function saveCustomer(input: { id: string; name: string; notes: string; tags: string }) {
  await requireAdmin();
  await prisma.customer.update({
    where: { id: input.id },
    data: {
      name: input.name.trim().slice(0, 80) || "לקוח",
      notes: input.notes.trim().slice(0, 2000),
      tags: input.tags.trim().slice(0, 200),
    },
  });
  revalidatePath(`/admin/customers/${input.id}`);
}

export async function replyInbox(input: { phone: string; body: string }) {
  await requireAdmin();
  const text = input.body.trim().slice(0, 1000);
  if (!text) return;
  const phone = normalizePhone(input.phone) || input.phone;
  const customer = phone.startsWith("+") ? await prisma.customer.findUnique({ where: { phone } }) : null;
  await sendSessionText({ to: phone, body: text, customerId: customer?.id, kind: "admin" });
  await prisma.message.updateMany({
    where: { phone, direction: "in", status: "unread" },
    data: { status: "read" },
  });
  revalidatePath("/admin/inbox");
  revalidatePath("/admin/outbox");
}

export async function saveServices(rows: ServiceDraft[]) {
  await requireAdmin();
  for (const row of rows) {
    const id = row.id.trim().toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40);
    if (!id || !row.name.trim()) continue;
    const data = {
      name: row.name.trim().slice(0, 80),
      description: row.description.trim().slice(0, 400),
      durationMin: Math.min(240, Math.max(10, Math.round(Number(row.durationMin) / 10) * 10)),
      priceLabel: row.priceLabel.trim().slice(0, 40) || "בתיאום",
      priceEstimate: row.priceEstimate == null || Number.isNaN(row.priceEstimate) ? null : Math.max(0, Math.round(row.priceEstimate)),
      bookable: Boolean(row.bookable),
      active: Boolean(row.active),
      sortOrder: Number(row.sortOrder) || 0,
    };
    await prisma.service.upsert({ where: { id }, create: { id, ...data }, update: data });
  }
  revalidatePath("/admin/services");
  revalidatePath("/");
}

export async function saveHours(rows: HoursDraft[]) {
  await requireAdmin();
  for (const row of rows) {
    if (row.weekday < 0 || row.weekday > 6) continue;
    if (row.endMin <= row.startMin) continue;
    await prisma.workingHours.upsert({
      where: { weekday: row.weekday },
      create: row,
      update: row,
    });
  }
  revalidatePath("/admin/hours");
}

export async function addDayOff(formData: FormData) {
  await requireAdmin();
  const date = String(formData.get("date") || "");
  const reason = String(formData.get("reason") || "").slice(0, 120);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
  await prisma.dayOff.upsert({ where: { date }, create: { date, reason }, update: { reason } });
  revalidatePath("/admin/hours");
}

export async function removeDayOff(id: string) {
  await requireAdmin();
  await prisma.dayOff.delete({ where: { id } });
  revalidatePath("/admin/hours");
}

export async function saveMissYou(formData: FormData) {
  await requireAdmin();
  const weeks = Math.min(104, Math.max(1, Number(formData.get("weeks")) || 8));
  await prisma.setting.upsert({
    where: { key: "missYouWeeks" },
    create: { key: "missYouWeeks", value: String(weeks) },
    update: { value: String(weeks) },
  });
  revalidatePath("/admin/stats");
}

export async function simulateIncomingAction(phone: string, text: string) {
  await requireAdmin();
  if (!isMockMode() && process.env.ALLOW_WA_SIMULATOR !== "true") {
    return { error: "הסימולטור כבוי במצב אמת", reply: null as string | null, intent: "unknown" };
  }
  const result = await handleIncoming({
    from: phone,
    text,
    waId: `sim-${crypto.randomUUID()}`,
    profileName: "סימולטור",
  });
  revalidatePath("/admin/inbox");
  revalidatePath("/admin/outbox");
  return { error: null as string | null, reply: result.reply, intent: result.intent };
}
