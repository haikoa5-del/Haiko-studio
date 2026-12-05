import { prisma } from "@/lib/db";
import { baseUrl, isMockMode } from "@/lib/business";
import { googleConfigured } from "@/lib/google";
import { whatsappConfigured } from "@/lib/whatsapp";
import { formatLongDate, formatTime } from "@/lib/time";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ google?: string }> }) {
  const sp = await searchParams;
  const [connection, logs] = await Promise.all([
    prisma.googleConnection.findUnique({ where: { id: "owner" } }),
    prisma.syncLog.findMany({ orderBy: { createdAt: "desc" }, take: 12 }),
  ]);
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl">הגדרות</h1>
      {sp.google === "error" && <p className="rounded-xl bg-wood/10 px-3 py-2 text-sm text-wood">חיבור גוגל לא הושלם.</p>}
      {sp.google === "connected" && <p className="rounded-xl bg-sage/10 px-3 py-2 text-sm text-sage-deep">היומן חובר והסנכרון רץ.</p>}
      {sp.google === "unconfigured" && <p className="rounded-xl bg-wood/10 px-3 py-2 text-sm text-wood">חסרים מפתחות Google, אי אפשר לחבר יומן.</p>}
      <section className="grid gap-3 md:grid-cols-2">
        <article className="rounded-card border border-line bg-paper p-4 text-sm leading-7">
          <h2 className="font-display text-2xl">מצב מערכת</h2>
          <p>מצב האתר: {isMockMode() ? "הדגמה" : "אמת"}</p>
          <p>כתובת האתר: <span dir="ltr">{baseUrl()}</span></p>
          <p>וואטסאפ: {whatsappConfigured() ? "שליחה אמיתית" : "לא מוגדר — ההודעות נשמרות ביומן היוצא"}</p>
          <p>גוגל: {googleConfigured() ? "מפתחות קיימים — סנכרון אמיתי" : "חסרים מפתחות — סנכרון מדומה"}</p>
          <p>יומן מחובר: {connection ? "כן" : "לא"}</p>
          {connection?.lastSyncAt && (
            <p>
              סנכרון אחרון: {formatLongDate(connection.lastSyncAt)} <span dir="ltr">{formatTime(connection.lastSyncAt)}</span>
            </p>
          )}
          {connection?.lastSyncError && <p className="text-wood">{connection.lastSyncError}</p>}
        </article>
        <article className="rounded-card border border-line bg-paper p-4 text-sm leading-7">
          <h2 className="font-display text-2xl">יומן גוגל</h2>
          <p>כל תור חדש, שינוי או ביטול נכתב ליומן. אירועים תפוסים שהבעלים מוסיף בגוגל חוסמים שעות. ההתראה מגיעה ב-webhook, ואם היא לא הגיעה יש סנכרון כל 15 דקות.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a className="inline-flex min-h-11 items-center rounded-xl bg-ink px-4 text-sm font-semibold text-cream" href="/api/google/start">
              חיבור יומן
            </a>
            <form action="/api/google/sync" method="post">
              <button className="min-h-11 rounded-xl border border-line px-4 text-sm font-semibold" type="submit">
                סנכרון עכשיו
              </button>
            </form>
            <form action="/api/google/sync?action=disconnect" method="post">
              <button className="min-h-11 rounded-xl bg-wood px-4 text-sm font-semibold text-cream" type="submit">
                ניתוק
              </button>
            </form>
          </div>
        </article>
      </section>
      <section className="rounded-card border border-line bg-paper p-4">
        <h2 className="font-display text-2xl">יומן סנכרון</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {logs.map((log) => (
            <li key={log.id} className="border-b border-line py-2">
              <span className="text-ink/50">
                {formatShort(log.createdAt)} · {log.action}
              </span>
              <p>{log.detail}</p>
            </li>
          ))}
          {logs.length === 0 && <li>עדיין אין פעולות סנכרון. קביעת תור רושמת כאן אירוע מדומה.</li>}
        </ul>
      </section>
    </div>
  );
}

function formatShort(date: Date) {
  return `${formatLongDate(date)} ${formatTime(date)}`;
}
