import { cancelBookingById } from "@/lib/booking";
import { publicError } from "@/lib/errors";
import { verifyBookingToken } from "@/lib/sign";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { token?: string };
    const id = await verifyBookingToken(body.token);
    if (!id) return Response.json({ error: "הקישור לא תקין" }, { status: 401 });
    await cancelBookingById(id);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: publicError(error) }, { status: 400 });
  }
}
