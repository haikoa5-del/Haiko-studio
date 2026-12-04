export type Intent = "hours" | "address" | "prices" | "book" | "cancel" | "unknown";

function normalize(text: string) {
  return text
    .toLowerCase()
    .replace(/[\u0591-\u05C7]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const RULES: Array<{ intent: Intent; patterns: RegExp[] }> = [
  {
    intent: "cancel",
    patterns: [/לבטל/, /ביטול/, /תבטל/, /בטלו/, /\bcancel\b/],
  },
  {
    intent: "prices",
    patterns: [/מחיר/, /מחירון/, /כמה עולה/, /עלות/, /כמה זה/, /\bprice\b/, /מחירי/],
  },
  {
    intent: "address",
    patterns: [/כתובת/, /איפה/, /איך מגיעים/, /איך נכנסים/, /וויז/, /וייז/, /\bwaze\b/, /ניווט/, /מיקום/, /הגעה/, /אביגדור/],
  },
  {
    intent: "hours",
    patterns: [/שעות/, /מתי פתוח/, /מתי אתם/, /פתוחים/, /שעת פתיחה/, /מתי סוגרים/, /\bhours\b/, /\bopen\b/, /מתי אפשר להגיע/],
  },
  {
    intent: "book",
    patterns: [/לקבוע/, /קביעת/, /לקבע/, /להסתפר/, /רוצה תור/, /אפשר תור/, /יש תור/, /תור/, /\bbook\b/, /appointment/],
  },
];

export function matchIntent(text: string): Intent {
  const normalized = normalize(text);
  if (!normalized) return "unknown";
  for (const rule of RULES) {
    if (rule.patterns.some((pattern) => pattern.test(normalized))) return rule.intent;
  }
  return "unknown";
}
