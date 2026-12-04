import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import { isMockMode } from "@/lib/business";
import { googleAuthUrl, googleConfigured } from "@/lib/google";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login?next=/admin/settings");
  if (isMockMode() || !googleConfigured()) redirect("/admin/settings?google=mock");
  const state = crypto.randomUUID();
  const jar = await cookies();
  jar.set("haiko_google_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  redirect(googleAuthUrl(state));
}
