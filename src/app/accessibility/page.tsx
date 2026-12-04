import { PublicShell } from "@/components/public-shell";
import { business } from "@/lib/business";

export default function AccessibilityPage() {
  return (
    <PublicShell>
      <article className="space-y-4 rounded-card border border-line bg-paper p-5 text-sm leading-7">
        <h1 className="font-display text-3xl">הצהרת נגישות</h1>
        <p>עודכן: נובמבר 2026.</p>
        <p>{business.owner} — {business.tagline} משתדל שכל לקוח יוכל לקבוע תור בנוחות.</p>
        <p>האתר בעברית, מימין לשמאל, עם ניגודיות גבוהה וכפתורים גדולים למסך טלפון. אם משהו לא נוח, קובעים תור בטלפון או ב-WhatsApp.</p>
        <p>טלפון: {business.phoneDisplay}. הסטודיו: {business.address}.</p>
        <p>לתיאום הגעה או ביקור בית פונים ישירות לחייקו.</p>
      </article>
    </PublicShell>
  );
}
