import { rescheduleBooking } from "@/lib/booking";
import { publicError } from "@/lib/errors";
import { verifyBookingToken } from "@/lib/sign";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { token?: string; start?: string };
    const id = await verifyBookingToken(body.token);
    if (!id || !body.start) return Response.json({ error: "הקישור לא תקין" }, { status: 401 });
    const booking = await rescheduleBooking(id, new Date(body.start));
    return Response.json({ ok: true, start: booking.startAt.toISOString() });
  } catch (error) {
    return Response.json({ error: publicError(error) }, { status: 400 });
  }
}
