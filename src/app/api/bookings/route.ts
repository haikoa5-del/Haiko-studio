import { z } from "zod";
import { createBooking } from "@/lib/booking";
import { ensureCatalog } from "@/lib/catalog";
import { prisma, prepareSqlite } from "@/lib/db";
import { publicError } from "@/lib/errors";
import { signBookingId } from "@/lib/sign";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  serviceId: z.string().min(1).max(40),
  start: z.string().refine((value) => !Number.isNaN(Date.parse(value)), "שעה לא תקינה"),
  name: z.string().min(2).max(80),
  phone: z.string().min(9).max(20),
  notes: z.string().max(500).optional(),
});

export async function POST(request: Request) {
  try {
    await prepareSqlite();
    await ensureCatalog(prisma);
    const body = schema.parse(await request.json());
    const booking = await createBooking({
      serviceId: body.serviceId,
      start: new Date(body.start),
      name: body.name,
      phone: body.phone,
      notes: body.notes,
      source: "online",
    });
    const token = await signBookingId(booking.id);
    return Response.json({
      code: booking.publicCode,
      token,
      start: booking.startAt.toISOString(),
      end: booking.endAt.toISOString(),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json({ error: "בדקו את השם, הטלפון והשעה." }, { status: 400 });
    }
    return Response.json({ error: publicError(error) }, { status: 400 });
  }
}
