import { PublicShell } from "@/components/public-shell";
import { business } from "@/lib/business";

export default function PrivacyPage() {
  return (
    <PublicShell>
      <article className="space-y-4 rounded-card border border-line bg-paper p-5 text-sm leading-7">
        <h1 className="font-display text-3xl">מדיניות פרטיות</h1>
        <p>עודכן: נובמבר 2026.</p>
        <p>בקביעת תור נשמרים סוג השירות, התאריך, השעה, השם, הטלפון והערה אם נכתבה.</p>
        <p>
          השם, הטלפון וההערה הפרטית על הלקוח גלויים רק לחייקו בניהול. הודעות על התור נשמרות עם קוד התור. לקוחות אחרים רואים רק אם השעה תפוסה, בלי שם ובלי טלפון.
        </p>
        <p>הערות שנשלחות ב-WhatsApp נשמרות אצל חייקו רק אם נכתבו בטופס הקביעה או בתיבת ההודעות. אין מעקב פרסומי ואין מכירת מידע.</p>
        <p>קוד התור וקישור חתום משמשים לביטול או לשינוי. מי שמחזיק בקוד יכול לנהל את התור.</p>
        <p>
          למחיקה או שאלה: {business.phoneDisplay}, או WhatsApp לאותו מספר. הסטודיו: {business.address}.
        </p>
      </article>
    </PublicShell>
  );
}
