const encoder = new TextEncoder();

function bytesToB64Url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/g, "");
}

function b64UrlToBytes(value: string) {
  const padded = value.replaceAll("-", "+").replaceAll("_", "/") + "===".slice((value.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function hmac(secret: string, value: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return bytesToB64Url(new Uint8Array(sig));
}

export function bookingSecret() {
  const secret = process.env.BOOKING_LINK_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("BOOKING_LINK_SECRET חסר או קצר מדי");
  }
  return secret;
}

export async function signBookingId(id: string) {
  const body = bytesToB64Url(encoder.encode(id));
  const sig = await hmac(bookingSecret(), body);
  return `${body}.${sig}`;
}

export async function verifyBookingToken(token: string | null | undefined) {
  if (!token || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = await hmac(bookingSecret(), body);
  if (!safeEqual(expected, sig)) return null;
  try {
    const id = new TextDecoder().decode(b64UrlToBytes(body));
    if (!id || id.length > 80) return null;
    return id;
  } catch {
    return null;
  }
}

export async function signSession(payload: { u: string; exp: number }) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 16) return null;
  const body = bytesToB64Url(encoder.encode(JSON.stringify(payload)));
  const sig = await hmac(secret, body);
  return `${body}.${sig}`;
}

export async function readSession(token: string | undefined | null) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 16 || !token || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = await hmac(secret, body);
  if (!safeEqual(expected, sig)) return null;
  try {
    const json = JSON.parse(new TextDecoder().decode(b64UrlToBytes(body))) as { u?: string; exp?: number };
    if (!json.u || !json.exp || json.exp < Date.now()) return null;
    return { u: json.u, exp: json.exp };
  } catch {
    return null;
  }
}
