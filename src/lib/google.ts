import { DateTime } from "luxon";
import { prisma } from "@/lib/db";
import { baseUrl, business } from "@/lib/business";

const CAL_SCOPE = "https://www.googleapis.com/auth/calendar";

export function googleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function googleRedirectUri() {
  return process.env.GOOGLE_REDIRECT_URI || `${baseUrl()}/api/google/callback`;
}

export function googleAuthUrl(state: string) {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID || "",
    redirect_uri: googleRedirectUri(),
    response_type: "code",
    scope: CAL_SCOPE,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

type TokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  error?: string;
  error_description?: string;
};

async function tokenRequest(body: URLSearchParams) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const json = (await response.json()) as TokenResponse;
  if (!response.ok || !json.access_token) {
    throw new Error(json.error_description || json.error || "Google סירב להנפיק אסימון");
  }
  return json;
}

export async function connectGoogle(code: string) {
  const tokens = await tokenRequest(
    new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID || "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
      redirect_uri: googleRedirectUri(),
      grant_type: "authorization_code",
    }),
  );
  const existing = await prisma.googleConnection.findUnique({ where: { id: "owner" } });
  await prisma.googleConnection.upsert({
    where: { id: "owner" },
    create: {
      id: "owner",
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token || "",
      expiry: new Date(Date.now() + tokens.expires_in * 1000),
      calendarId: process.env.GOOGLE_CALENDAR_ID || "primary",
    },
    update: {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token || existing?.refreshToken || "",
      expiry: new Date(Date.now() + tokens.expires_in * 1000),
      calendarId: process.env.GOOGLE_CALENDAR_ID || existing?.calendarId || "primary",
      lastSyncError: "",
      syncToken: null,
    },
  });
}

async function authorizedConnection() {
  const conn = await prisma.googleConnection.findUnique({ where: { id: "owner" } });
  if (!conn || !conn.refreshToken) throw new Error("היומן לא מחובר");
  if (conn.expiry.getTime() > Date.now() + 60_000) return conn;
  const tokens = await tokenRequest(
    new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID || "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
      refresh_token: conn.refreshToken,
      grant_type: "refresh_token",
    }),
  );
  return prisma.googleConnection.update({
    where: { id: "owner" },
    data: {
      accessToken: tokens.access_token,
      expiry: new Date(Date.now() + tokens.expires_in * 1000),
    },
  });
}

async function calendarFetch(path: string, init?: RequestInit) {
  const conn = await authorizedConnection();
  const response = await fetch(`https://www.googleapis.com/calendar/v3${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${conn.accessToken}`,
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  return response;
}

type GoogleEvent = {
  id: string;
  status?: string;
  transparency?: string;
  summary?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  extendedProperties?: { private?: { haikoBookingId?: string } };
};

function intervalOf(event: GoogleEvent) {
  if (event.start?.dateTime && event.end?.dateTime) {
    const start = new Date(event.start.dateTime);
    const end = new Date(event.end.dateTime);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
    return { start, end };
  }
  if (event.start?.date && event.end?.date) {
    const start = DateTime.fromISO(event.start.date, { zone: business.zone }).startOf("day");
    const end = DateTime.fromISO(event.end.date, { zone: business.zone }).startOf("day");
    if (!start.isValid || !end.isValid) return null;
    return { start: start.toJSDate(), end: end.toJSDate() };
  }
  return null;
}

export async function upsertGoogleEvent(bookingId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { customer: true, service: true },
  });
  if (!booking || booking.status !== "confirmed") return null;
  const conn = await prisma.googleConnection.findUnique({ where: { id: "owner" } });
  if (!conn) throw new Error("היומן לא מחובר");
  const cal = encodeURIComponent(conn.calendarId || "primary");
  const body = JSON.stringify({
    summary: `${business.name} — ${booking.customer.name} — ${booking.service.name}`,
    location: business.address,
    description: [
      `טלפון: ${booking.customer.phone}`,
      `קוד: ${booking.publicCode}`,
      booking.notes ? `הערה: ${booking.notes}` : "",
      business.name,
    ]
      .filter(Boolean)
      .join("\n"),
    start: { dateTime: booking.startAt.toISOString(), timeZone: business.zone },
    end: { dateTime: booking.endAt.toISOString(), timeZone: business.zone },
    extendedProperties: { private: { haikoBookingId: booking.id } },
  });

  if (booking.googleEventId && !booking.googleEventId.startsWith("mock-")) {
    const patched = await calendarFetch(`/calendars/${cal}/events/${encodeURIComponent(booking.googleEventId)}`, {
      method: "PATCH",
      body,
    });
    if (patched.ok) {
      const json = (await patched.json()) as { id: string };
      return json.id;
    }
    if (patched.status !== 404) throw new Error((await patched.text()).slice(0, 240));
  }

  const created = await calendarFetch(`/calendars/${cal}/events`, { method: "POST", body });
  if (!created.ok) throw new Error((await created.text()).slice(0, 240));
  const json = (await created.json()) as { id: string };
  return json.id;
}

export async function deleteGoogleEvent(eventId: string | null) {
  if (!eventId || eventId.startsWith("mock-")) return;
  const conn = await prisma.googleConnection.findUnique({ where: { id: "owner" } });
  if (!conn) return;
  const cal = encodeURIComponent(conn.calendarId || "primary");
  await calendarFetch(`/calendars/${cal}/events/${encodeURIComponent(eventId)}`, { method: "DELETE" });
}

export async function syncGoogleCalendar() {
  const conn = await prisma.googleConnection.findUnique({ where: { id: "owner" } });
  if (!conn) return { imported: 0, connected: false };
  const cal = encodeURIComponent(conn.calendarId || "primary");
  let pageToken = "";
  let syncToken = conn.syncToken || "";
  let nextSync = "";
  let imported = 0;
  let fullRetry = false;

  for (let page = 0; page < 20; page += 1) {
    const params = new URLSearchParams({ singleEvents: "true", showDeleted: "true", maxResults: "250" });
    if (pageToken) params.set("pageToken", pageToken);
    else if (syncToken) params.set("syncToken", syncToken);
    else {
      params.set("timeMin", new Date().toISOString());
      params.set("timeMax", new Date(Date.now() + 60 * 24 * 3600 * 1000).toISOString());
    }
    const response = await calendarFetch(`/calendars/${cal}/events?${params.toString()}`);
    if (response.status === 410 && !fullRetry) {
      fullRetry = true;
      syncToken = "";
      pageToken = "";
      await prisma.googleConnection.update({ where: { id: "owner" }, data: { syncToken: null } });
      continue;
    }
    if (!response.ok) throw new Error((await response.text()).slice(0, 240));
    const data = (await response.json()) as {
      items?: GoogleEvent[];
      nextPageToken?: string;
      nextSyncToken?: string;
    };
    for (const event of data.items ?? []) {
      const owned = Boolean(event.extendedProperties?.private?.haikoBookingId);
      const known = await prisma.booking.findFirst({
        where: { googleEventId: event.id },
        select: { id: true },
      });
      if (owned || known || event.status === "cancelled" || event.transparency === "transparent") {
        await prisma.externalBusy.deleteMany({ where: { googleEventId: event.id } });
        continue;
      }
      const interval = intervalOf(event);
      if (!interval) {
        await prisma.externalBusy.deleteMany({ where: { googleEventId: event.id } });
        continue;
      }
      await prisma.externalBusy.upsert({
        where: { googleEventId: event.id },
        create: {
          googleEventId: event.id,
          startAt: interval.start,
          endAt: interval.end,
          summary: (event.summary || "תפוס ביומן גוגל").slice(0, 180),
        },
        update: {
          startAt: interval.start,
          endAt: interval.end,
          summary: (event.summary || "תפוס ביומן גוגל").slice(0, 180),
        },
      });
      imported += 1;
    }
    if (data.nextSyncToken) nextSync = data.nextSyncToken;
    if (!data.nextPageToken) break;
    pageToken = data.nextPageToken;
  }

  await prisma.googleConnection.update({
    where: { id: "owner" },
    data: {
      syncToken: nextSync || syncToken || null,
      lastSyncAt: new Date(),
      lastSyncError: "",
    },
  });
  return { imported, connected: true };
}

export async function ensureGoogleWatch() {
  const conn = await prisma.googleConnection.findUnique({ where: { id: "owner" } });
  if (!conn) return;
  if (conn.channelId && conn.channelExpiry && conn.channelExpiry.getTime() > Date.now() + 24 * 3600 * 1000) {
    return;
  }
  const channelId = crypto.randomUUID();
  const channelToken = process.env.GOOGLE_WEBHOOK_TOKEN || crypto.randomUUID();
  const expiration = Date.now() + 6 * 24 * 3600 * 1000;
  const cal = encodeURIComponent(conn.calendarId || "primary");
  const response = await calendarFetch(`/calendars/${cal}/events/watch`, {
    method: "POST",
    body: JSON.stringify({
      id: channelId,
      type: "web_hook",
      address: `${baseUrl()}/api/google/webhook`,
      token: channelToken,
      expiration: String(expiration),
    }),
  });
  if (!response.ok) {
    await prisma.syncLog.create({
      data: { provider: "google", action: "watch-error", detail: (await response.text()).slice(0, 240) },
    });
    return;
  }
  const json = (await response.json()) as { resourceId?: string; expiration?: string };
  await prisma.googleConnection.update({
    where: { id: "owner" },
    data: {
      channelId,
      resourceId: json.resourceId || "",
      channelToken,
      channelExpiry: new Date(Number(json.expiration || expiration)),
    },
  });
}

export async function disconnectGoogle() {
  const conn = await prisma.googleConnection.findUnique({ where: { id: "owner" } });
  if (conn?.channelId && conn.resourceId) {
    await calendarFetch("/channels/stop", {
      method: "POST",
      body: JSON.stringify({ id: conn.channelId, resourceId: conn.resourceId }),
    }).catch(() => undefined);
  }
  await prisma.externalBusy.deleteMany({});
  await prisma.googleConnection.deleteMany({});
}

export async function googleChannelMatches(channelId: string | null, token: string | null) {
  if (!channelId || !token) return false;
  const conn = await prisma.googleConnection.findUnique({ where: { id: "owner" } });
  const expected = conn?.channelToken || process.env.GOOGLE_WEBHOOK_TOKEN || "";
  if (!conn || conn.channelId !== channelId || !expected || expected.length !== token.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) diff |= expected.charCodeAt(i) ^ token.charCodeAt(i);
  return diff === 0;
}
