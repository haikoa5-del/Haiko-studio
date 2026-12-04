import { secretsEqual } from "@/lib/auth";

export function cronAuthorized(request: Request) {
  const secret = process.env.CRON_SECRET || "";
  if (secret.length < 8) return false;
  const header = request.headers.get("authorization") || "";
  const bearer = /^Bearer\s+/i.test(header) ? header.replace(/^Bearer\s+/i, "") : "";
  const alt = request.headers.get("x-cron-secret") || "";
  if (bearer && secretsEqual(bearer, secret)) return true;
  if (alt && secretsEqual(alt, secret)) return true;
  return false;
}
