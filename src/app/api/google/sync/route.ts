import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth";
import { runCalendarSync } from "@/lib/calendar-sync";
import { disconnectGoogle } from "@/lib/google";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const admin = await getAdmin();
  if (!admin) return new Response("unauthorized", { status: 401 });
  const action = new URL(request.url).searchParams.get("action");
  if (action === "disconnect") await disconnectGoogle();
  else await runCalendarSync();
  return NextResponse.redirect(new URL("/admin/settings", request.url), 303);
}
