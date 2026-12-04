import { runCalendarSync } from "@/lib/calendar-sync";
import { cronAuthorized } from "@/lib/cron-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function handle(request: Request) {
  if (!cronAuthorized(request)) return new Response("unauthorized", { status: 401 });
  const result = await runCalendarSync();
  return Response.json(result);
}

export const GET = handle;
export const POST = handle;
