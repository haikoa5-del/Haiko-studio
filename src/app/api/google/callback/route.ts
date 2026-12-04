import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import { connectGoogle } from "@/lib/google";
import { runCalendarSync } from "@/lib/calendar-sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login?next=/admin/settings");
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const jar = await cookies();
  const expected = jar.get("haiko_google_state")?.value;
  jar.delete("haiko_google_state");
  if (!code || !state || !expected || state !== expected) redirect("/admin/settings?google=error");
  try {
    await connectGoogle(code);
    await runCalendarSync();
  } catch (error) {
    console.error(error);
    redirect("/admin/settings?google=error");
  }
  redirect("/admin/settings?google=connected");
}
