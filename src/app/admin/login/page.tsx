import { business, isMockMode } from "@/lib/business";
import { googleConfigured } from "@/lib/google";
import { whatsappConfigured } from "@/lib/whatsapp";
import { BrandLogo } from "@/components/brand-logo";
import { login } from "./actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const sp = await searchParams;
  const next = sp.next && sp.next.startsWith("/admin") ? sp.next : "/admin";
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
      <div className="rounded-card border border-line bg-paper p-6 shadow-card">
        <div className="mb-5 flex items-center gap-3">
          <BrandLogo className="h-14 w-auto" />
          <div>
            <p className="font-display text-xl">ניהול {business.name}</p>
            <p className="text-xs font-semibold tracking-widest text-sage">היומן של חייקו</p>
          </div>
        </div>
        {(isMockMode() || !whatsappConfigured() || !googleConfigured()) && (
          <p className="mb-4 rounded-xl bg-sage/10 px-3 py-2 text-sm text-sage-deep">
            {whatsappConfigured() ? "וואטסאפ שולח הודעות אמיתיות." : "וואטסאפ לא נשלח החוצה כל עוד אין מפתחות Meta."}{" "}
            {googleConfigured() ? "יומן Google זמין לחיבור לפי המפתחות שהוגדרו." : "אין מפתחות Google, והסנכרון מדומה."}{" "}
            הסיסמה היא זו שהוגדרה ב-ADMIN_PASSWORD.
          </p>
        )}
        <form action={login} className="space-y-3">
          <input type="hidden" name="next" value={next} />
          <label className="block text-sm font-semibold">
            שם משתמש
            <input name="username" autoComplete="username" className="mt-1 min-h-11 w-full rounded-xl border border-line px-3" required />
          </label>
          <label className="block text-sm font-semibold">
            סיסמה
            <input name="password" type="password" autoComplete="current-password" className="mt-1 min-h-11 w-full rounded-xl border border-line px-3" required />
          </label>
          {sp.error && <p className="text-sm text-wood">השם או הסיסמה לא נכונים.</p>}
          <button className="min-h-11 w-full rounded-xl bg-ink font-semibold text-cream" type="submit">
            כניסה
          </button>
        </form>
      </div>
    </main>
  );
}
