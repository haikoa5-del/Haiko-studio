"use server";

import { redirect } from "next/navigation";
import { createSessionCookie, safeNextPath, secretsEqual } from "@/lib/auth";

export async function login(formData: FormData) {
  const username = String(formData.get("username") || "");
  const password = String(formData.get("password") || "");
  const expectedUser = process.env.ADMIN_USERNAME || "";
  const expectedPass = process.env.ADMIN_PASSWORD || "";
  const next = safeNextPath(formData.get("next"));
  const userOk = expectedUser.length > 0 && secretsEqual(username, expectedUser);
  const passOk = expectedPass.length > 0 && secretsEqual(password, expectedPass);
  if (!userOk || !passOk) {
    redirect(`/admin/login?error=1&next=${encodeURIComponent(next)}`);
  }
  await createSessionCookie(username);
  redirect(next);
}
