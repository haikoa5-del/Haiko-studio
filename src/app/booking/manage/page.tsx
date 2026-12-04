import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { verifyBookingToken } from "@/lib/sign";
import { dayKey, formatLongDate, formatTime, nowZoned } from "@/lib/time";
import { ManageBooking } from "@/components/manage-booking";
import { PublicShell } from "@/components/public-shell";

export default async function ManagePage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const token = (await searchParams).token || "";
  const id = await verifyBookingToken(token);
  if (!id) notFound();
  const booking = await prisma.booking.findUnique({ where: { id }, include: { service: true, customer: true } });
  if (!booking) notFound();
  return (
    <PublicShell>
      <ManageBooking
        token={token}
        status={booking.status}
        serviceId={booking.serviceId}
        serviceName={booking.service.name}
        when={formatLongDate(booking.startAt)}
        time={formatTime(booking.startAt)}
        code={booking.publicCode}
        durationMin={booking.service.durationMin}
        today={dayKey(nowZoned())}
      />
    </PublicShell>
  );
}
