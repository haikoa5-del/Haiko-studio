import { runCalendarSync } from "@/lib/calendar-sync";
import { googleChannelMatches } from "@/lib/google";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const channelId = request.headers.get("x-goog-channel-id");
  const token = request.headers.get("x-goog-channel-token");
  const state = request.headers.get("x-goog-resource-state");
  if (!(await googleChannelMatches(channelId, token))) return new Response("forbidden", { status: 403 });
  if (state !== "sync") await runCalendarSync();
  return new Response("ok");
}
