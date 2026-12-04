import { createHmac } from "node:crypto";
import { prisma } from "@/lib/db";
import { isMockMode } from "@/lib/business";
import { whatsappTo } from "@/lib/phone";
import { WHATSAPP_TEMPLATES, sanitizeTemplateParam, type TemplateKey } from "@/lib/whatsapp-templates";

type SendInput = {
  to: string;
  template: TemplateKey;
  params: string[];
  bodyPreview: string;
  customerId?: string | null;
};

function configured() {
  return Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

export async function sendTemplate(input: SendInput) {
  const spec = WHATSAPP_TEMPLATES[input.template];
  const preview = input.bodyPreview;
  if (isMockMode() || !configured()) {
    await prisma.message.create({
      data: {
        phone: input.to,
        customerId: input.customerId ?? null,
        direction: "out",
        body: preview,
        kind: "template",
        template: spec.name,
        status: isMockMode() ? "mock" : "skipped",
      },
    });
    return { ok: true, mode: isMockMode() ? "mock" : "unconfigured" } as const;
  }

  const response = await fetch(
    `https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: whatsappTo(input.to),
        type: "template",
        template: {
          name: spec.name,
          language: { code: spec.language },
          components: [
            {
              type: "body",
              parameters: input.params.map((text) => ({
                type: "text",
                text: sanitizeTemplateParam(text),
              })),
            },
          ],
        },
      }),
    },
  );
  const payload = (await response.json().catch(() => ({}))) as { messages?: Array<{ id?: string }>; error?: { message?: string } };
  const ok = response.ok;
  await prisma.message.create({
    data: {
      phone: input.to,
      customerId: input.customerId ?? null,
      direction: "out",
      body: preview,
      kind: "template",
      template: spec.name,
      status: ok ? "sent" : "failed",
      waId: payload.messages?.[0]?.id,
    },
  });
  if (!ok) console.error("whatsapp template failed", payload.error?.message || response.status);
  return { ok, mode: "live" } as const;
}

export async function sendSessionText(input: {
  to: string;
  body: string;
  customerId?: string | null;
  kind?: string;
}) {
  if (isMockMode() || !configured()) {
    await prisma.message.create({
      data: {
        phone: input.to,
        customerId: input.customerId ?? null,
        direction: "out",
        body: input.body,
        kind: input.kind ?? "session",
        status: isMockMode() ? "mock" : "skipped",
      },
    });
    return { ok: true, mode: isMockMode() ? "mock" : "unconfigured" } as const;
  }
  const response = await fetch(
    `https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: whatsappTo(input.to),
        type: "text",
        text: { body: input.body.slice(0, 4000) },
      }),
    },
  );
  const payload = (await response.json().catch(() => ({}))) as { messages?: Array<{ id?: string }> };
  await prisma.message.create({
    data: {
      phone: input.to,
      customerId: input.customerId ?? null,
      direction: "out",
      body: input.body,
      kind: input.kind ?? "session",
      status: response.ok ? "sent" : "failed",
      waId: payload.messages?.[0]?.id,
    },
  });
  return { ok: response.ok, mode: "live" } as const;
}

export function verifyMetaSignature(rawBody: string, header: string | null) {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret || !header) return false;
  const expected = `sha256=${createHmac("sha256", secret).update(rawBody).digest("hex")}`;
  if (expected.length !== header.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) diff |= expected.charCodeAt(i) ^ header.charCodeAt(i);
  return diff === 0;
}
