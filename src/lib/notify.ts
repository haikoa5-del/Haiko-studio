import type { Booking, Customer, Service } from "@prisma/client";
import { baseUrl, business } from "@/lib/business";
import { formatLongDate, formatTime } from "@/lib/time";
import { sendTemplate } from "@/lib/whatsapp";

type FullBooking = Booking & { customer: Customer; service: Service };

function manageUrl(token: string) {
  return `${baseUrl()}/booking/manage?token=${encodeURIComponent(token)}`;
}

export async function notifyBookingConfirmed(booking: FullBooking, token: string) {
  const when = formatLongDate(booking.startAt);
  const time = formatTime(booking.startAt);
  const link = manageUrl(token);
  const preview = [
    `שלום ${booking.customer.name}, התור שלך ב-${business.name} נקבע.`,
    `שירות: ${booking.service.name}`,
    `תאריך: ${when}`,
    `שעה: ${time}`,
    `כתובת: ${business.address}. תשלום במקום.`,
    `לביטול או שינוי: ${link}`,
    `קוד תור: ${booking.publicCode}`,
  ].join("\n");
  await sendTemplate({
    to: booking.customer.phone,
    customerId: booking.customerId,
    template: "confirmed",
    params: [booking.customer.name, booking.service.name, when, time, link],
    bodyPreview: preview,
  });
}

export async function notifyBookingCancelled(booking: FullBooking) {
  const when = formatLongDate(booking.startAt);
  const time = formatTime(booking.startAt);
  const link = baseUrl();
  const preview = `שלום ${booking.customer.name}, התור ב-${business.name} ב-${when} בשעה ${time} בוטל.\nלקביעת שעה חדשה: ${link}`;
  await sendTemplate({
    to: booking.customer.phone,
    customerId: booking.customerId,
    template: "cancelled",
    params: [booking.customer.name, when, time, link],
    bodyPreview: preview,
  });
}

export async function notifyBookingChanged(booking: FullBooking, token: string) {
  const when = formatLongDate(booking.startAt);
  const time = formatTime(booking.startAt);
  const link = manageUrl(token);
  const preview = `שלום ${booking.customer.name}, התור ב-${business.name} עודכן.\nשירות: ${booking.service.name}\nתאריך חדש: ${when}\nשעה: ${time}\nלניהול התור: ${link}`;
  await sendTemplate({
    to: booking.customer.phone,
    customerId: booking.customerId,
    template: "changed",
    params: [booking.customer.name, booking.service.name, when, time, link],
    bodyPreview: preview,
  });
}

export async function notifyReminder(
  booking: FullBooking,
  which: "reminder24" | "reminder2",
) {
  const when = formatLongDate(booking.startAt);
  const time = formatTime(booking.startAt);
  const preview =
    which === "reminder24"
      ? `היי ${booking.customer.name}, תזכורת מ-${business.name}.\nמחר, ${when}, יש לך תור: ${booking.service.name} בשעה ${time}.\nנתראה מחר.`
      : `היי ${booking.customer.name}, תזכורת מ-${business.name}.\nהיום יש לך תור: ${booking.service.name} בשעה ${time}.\nמחכים לך. ${business.address}.`;
  const params =
    which === "reminder24"
      ? [booking.customer.name, when, booking.service.name, time]
      : [booking.customer.name, booking.service.name, time];
  return sendTemplate({
    to: booking.customer.phone,
    customerId: booking.customerId,
    template: which,
    params,
    bodyPreview: preview,
  });
}
