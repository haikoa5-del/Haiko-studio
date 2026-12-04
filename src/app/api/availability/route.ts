import { monthAvailability, slotsForService } from "@/lib/availability";
import { ensureCatalog } from "@/lib/catalog";
import { prisma, prepareSqlite } from "@/lib/db";
import { verifyBookingToken } from "@/lib/sign";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  await prepareSqlite();
  await ensureCatalog(prisma);
  const url = new URL(request.url);
  const serviceId = url.searchParams.get("serviceId") || "";
  const date = url.searchParams.get("date");
  const month = url.searchParams.get("month");
  const token = url.searchParams.get("token");
  const exclude = token ? (await verifyBookingToken(token)) ?? undefined : undefined;
  if (month && /^\d{4}-\d{2}$/.test(month)) {
    const days = await monthAvailability(serviceId, month, new Date(), exclude);
    return Response.json({ days });
  }
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return Response.json({ slots: [] });
  const slots = await slotsForService(serviceId, date, new Date(), exclude);
  return Response.json({
    slots: slots.map((slot) => ({
      start: slot.start.toISOString(),
      end: slot.end.toISOString(),
      label: slot.label,
    })),
  });
}
