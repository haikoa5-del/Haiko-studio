export const WHATSAPP_TEMPLATES = {
  confirmed: {
    name: "haiko_booking_confirmed",
    language: "he",
    body: "שלום {{1}}, התור שלך ב-HAIKO STUDIO נקבע.\nשירות: {{2}}\nתאריך: {{3}}\nשעה: {{4}}\nכתובת: אביגדור המאירי 25, רמת גן. תשלום במקום.\nלביטול או שינוי: {{5}}",
  },
  reminder24: {
    name: "haiko_reminder_24h",
    language: "he",
    body: "היי {{1}}, תזכורת מ-HAIKO STUDIO.\nמחר, {{2}}, יש לך תור: {{3}} בשעה {{4}}.\nנתראה מחר.",
  },
  reminder2: {
    name: "haiko_reminder_2h",
    language: "he",
    body: "היי {{1}}, תזכורת מ-HAIKO STUDIO.\nהיום יש לך תור: {{2}} בשעה {{3}}.\nמחכים לך. אביגדור המאירי 25, רמת גן.",
  },
  cancelled: {
    name: "haiko_booking_cancelled",
    language: "he",
    body: "שלום {{1}}, התור ב-HAIKO STUDIO ב-{{2}} בשעה {{3}} בוטל.\nלקביעת שעה חדשה: {{4}}",
  },
  changed: {
    name: "haiko_booking_changed",
    language: "he",
    body: "שלום {{1}}, התור ב-HAIKO STUDIO עודכן.\nשירות: {{2}}\nתאריך חדש: {{3}}\nשעה: {{4}}\nלניהול התור: {{5}}",
  },
} as const;

export type TemplateKey = keyof typeof WHATSAPP_TEMPLATES;

export function sanitizeTemplateParam(value: string) {
  return value.replace(/[\r\n\t]+/g, " ").replace(/ {2,}/g, " ").trim().slice(0, 900) || "-";
}
