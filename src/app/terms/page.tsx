import { PublicShell } from "@/components/public-shell";
import { business } from "@/lib/business";

export default function TermsPage() {
  return (
    <PublicShell>
      <article className="space-y-4 rounded-card border border-line bg-paper p-5 text-sm leading-7">
        <h1 className="font-display text-3xl">תנאים וביטולים</h1>
        <p>עודכן: נובמבר 2026.</p>
        <p>התור הוא בסטודיו {business.address}, אלא אם תואם ביקור בית. התשלום במקום, לא באתר.</p>
        <p>מחירים, כולל טווחים, עשויים להשתנות לפי העבודה. ביקור בית הוא בתיאום אישי ולא תופס שעה ביומן הסטודיו.</p>
        <p>אם אי אפשר להגיע, מבטלים עם קוד התור באתר או מעדכנים ב-WhatsApp, כדי לפנות את השעה.</p>
        <p>איחור משמעותי עלול לקצר את השירות, כי היום בנוי אחד-על-אחד.</p>
      </article>
    </PublicShell>
  );
}
