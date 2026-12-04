import { prisma } from "@/lib/db";
import { signBookingId } from "@/lib/sign";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { code?: string } | null;
  const code = (body?.code || "").trim().toUpperCase();
  if (!/^[A-Z0-9]{6,12}$/.test(code)) {
    return Response.json({ error: "קוד התור לא תקין" }, { status: 400 });
  }
  const booking = await prisma.booking.findUnique({ where: { publicCode: code } });
  if (!booking) return Response.json({ error: "לא מצאנו תור עם הקוד הזה" }, { status: 404 });
  const token = await signBookingId(booking.id);
  return Response.json({ token, status: booking.status });
}
