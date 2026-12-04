import { cronAuthorized } from "@/lib/cron-auth";
import { sendDueReminders } from "@/lib/reminders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function handle(request: Request) {
  if (!cronAuthorized(request)) return new Response("unauthorized", { status: 401 });
  const result = await sendDueReminders();
  return Response.json(result);
}

export const GET = handle;
export const POST = handle;
