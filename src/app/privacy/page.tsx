import type { Metadata } from "next";
import { PublicShell } from "@/components/public-shell";
import { business } from "@/lib/business";

export const metadata: Metadata = {
  title: "מדיניות פרטיות — HAIKO STUDIO",
  description: "מדיניות הפרטיות של HAIKO STUDIO: פרטי תור, הודעות וואטסאפ, ושימוש ביומן Google של בעל העסק בלבד.",
};

export default function PrivacyPage() {
  return (
    <PublicShell>
      <article className="space-y-4 rounded-card border border-line bg-paper p-5 text-sm leading-7">
        <h1 className="font-display text-3xl">מדיניות פרטיות</h1>
        <p>עודכן: דצמבר 2026.</p>
        <p>
          {business.name}, {business.address}. ליצירת קשר:{" "}
          <a className="font-semibold underline" href={`tel:${business.phoneTel}`}>
            <span dir="ltr">{business.phoneDisplay}</span>
          </a>
          .
        </p>
        <h2 className="font-display text-2xl">מה נשמר, ולמה</h2>
        <p>
          בקביעת תור נשמרים השם, מספר הטלפון, ופרטי התור: השירות, התאריך, השעה, והערה אם נכתבה. המידע הזה משמש רק לניהול התורים ולשליחת אישור ותזכורות ב-WhatsApp. אין מעקב פרסומי ואין מכירת מידע.
        </p>
        <p>לקוחות אחרים רואים רק אם שעה תפוסה, בלי שם ובלי טלפון. השם והטלפון גלויים רק לבעל העסק בניהול.</p>
        <h2 className="font-display text-2xl">יומן Google</h2>
        <p>
          הגישה ליומן Google משמשת רק את בעל העסק, כדי לסנכרן תורים ליומן שלו עצמו. נתוני המשתמש מ-Google לא משותפים עם אחרים, לא נמכרים, ולא משמשים לפרסום.
        </p>
        <p>
          השימוש בנתונים מ-Google עומד ב-Google API Services User Data Policy, כולל דרישות Limited Use: הנתונים משמשים רק להצגת התורים ולסנכרון היומן של בעל העסק, ולא לכל מטרה אחרת.
        </p>
        <h2 className="font-display text-2xl">מחיקה</h2>
        <p>
          אפשר לבקש מחיקה של הפרטים האישיים בטלפון{" "}
          <a className="font-semibold underline" href={`tel:${business.phoneTel}`}>
            <span dir="ltr">{business.phoneDisplay}</span>
          </a>
          .
        </p>
      </article>
    </PublicShell>
  );
}
