import { prisma } from "@/lib/db";
import { business } from "@/lib/business";
import { verifyBookingToken } from "@/lib/sign";
import { googleUtcStamp } from "@/lib/time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  const id = await verifyBookingToken(token);
  if (!id) return new Response("הקישור לא תקין", { status: 401 });
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: { service: true },
  });
  if (!booking || booking.status === "cancelled") return new Response("התור לא פעיל", { status: 404 });
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//HAIKO STUDIO//Booking//HE",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${booking.id}@haiko.cuts`,
    `DTSTAMP:${googleUtcStamp(new Date())}`,
    `DTSTART:${googleUtcStamp(booking.startAt)}`,
    `DTEND:${googleUtcStamp(booking.endAt)}`,
    `SUMMARY:${business.name} — ${booking.service.name}`,
    `LOCATION:${business.address}`,
    `DESCRIPTION:קוד תור ${booking.publicCode}. תשלום במקום.`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="haiko-${booking.publicCode}.ics"`,
    },
  });
}
