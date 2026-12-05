import { afterEach, describe, expect, it } from "vitest";
import { googleConfigured } from "@/lib/google";
import { whatsappConfigured } from "@/lib/whatsapp";

const keys = ["APP_MODE", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "WHATSAPP_TOKEN", "WHATSAPP_PHONE_NUMBER_ID"] as const;
const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));

afterEach(() => {
  for (const key of keys) {
    if (previous[key] == null) delete process.env[key];
    else process.env[key] = previous[key];
  }
});

describe("integration gates", () => {
  it("turns Google on from its own keys even while the app is in mock mode", () => {
    process.env.APP_MODE = "mock";
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    expect(googleConfigured()).toBe(false);
    process.env.GOOGLE_CLIENT_ID = "client";
    process.env.GOOGLE_CLIENT_SECRET = "secret";
    expect(googleConfigured()).toBe(true);
  });

  it("sends WhatsApp only when its own credentials exist", () => {
    process.env.APP_MODE = "mock";
    delete process.env.WHATSAPP_TOKEN;
    delete process.env.WHATSAPP_PHONE_NUMBER_ID;
    expect(whatsappConfigured()).toBe(false);
    process.env.WHATSAPP_TOKEN = "token";
    process.env.WHATSAPP_PHONE_NUMBER_ID = "123";
    expect(whatsappConfigured()).toBe(true);
  });
});
