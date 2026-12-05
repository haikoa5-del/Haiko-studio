export const business = {
  name: "HAIKO STUDIO",
  owner: "חייקו אטנאו",
  tagline: "מספרת גברים וילדים",
  hero:
    "אווירה רגועה, יחס אישי ודיוק בכל תספורת. בוחרים שירות ושעה, והכיסא נשמר.",
  address: "אביגדור המאירי 25, רמת גן",
  entry: "נכנסים בשביל של הבית ופונים ימינה — דלת אפורה.",
  phoneDisplay: "054-2144009",
  phoneTel: "0542144009",
  phoneE164: "+972542144009",
  whatsappNumber: "972542144009",
  paymentNote: "תשלום במקום בלבד.",
  zone: "Asia/Jerusalem",
  wazeUrl:
    "https://waze.com/ul?q=" +
    encodeURIComponent("אביגדור המאירי 25 רמת גן") +
    "&navigate=yes",
} as const;

export function waLink(text: string) {
  return `https://wa.me/${business.whatsappNumber}?text=${encodeURIComponent(text)}`;
}

export function isMockMode() {
  return process.env.APP_MODE !== "live";
}

export function baseUrl() {
  const raw = process.env.BASE_URL || "http://localhost:3000";
  return raw.replace(/\/$/, "");
}
