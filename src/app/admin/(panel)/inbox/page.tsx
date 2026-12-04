import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatPhone } from "@/lib/phone";
import { formatTime, formatShortDate } from "@/lib/time";
import { replyInbox } from "../actions";

export default async function InboxPage({ searchParams }: { searchParams: Promise<{ phone?: string; box?: string }> }) {
  const sp = await searchParams;
  const box = sp.box === "all" ? "all" : "open";
  const inbound = await prisma.message.findMany({
    where: { direction: "in", ...(box === "open" ? { status: "unread" } : {}) },
    orderBy: { createdAt: "desc" },
    take: 300,
  });
  const phones: string[] = [];
  for (const message of inbound) {
    if (!phones.includes(message.phone)) phones.push(message.phone);
  }
  const selected = sp.phone && phones.includes(sp.phone) ? sp.phone : phones[0];
  const thread = selected
    ? await prisma.message.findMany({ where: { phone: selected }, orderBy: { createdAt: "asc" }, take: 200 })
    : [];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">תיבת הודעות</h1>
          <p className="text-sm text-ink/70">שאלות שהמענה האוטומטי לא סגר מחכות כאן. תשובה נשמרת ונשלחת לוואטסאפ (בהדגמה — ליומן היוצא).</p>
        </div>
        <div className="flex gap-2 text-sm font-semibold">
          <Link className={`min-h-11 rounded-xl px-3 py-2 ${box === "open" ? "bg-ink text-cream" : "bg-paper"}`} href="/admin/inbox?box=open">
            ממתינות
          </Link>
          <Link className={`min-h-11 rounded-xl px-3 py-2 ${box === "all" ? "bg-ink text-cream" : "bg-paper"}`} href="/admin/inbox?box=all">
            הכל
          </Link>
        </div>
      </div>
      {phones.length === 0 ? (
        <p className="rounded-card border border-dashed border-line bg-paper p-4">אין הודעות שמחכות לחייקו.</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[16rem_1fr]">
          <ul className="space-y-2">
            {phones.map((phone) => (
              <li key={phone}>
                <Link
                  href={`/admin/inbox?box=${box}&phone=${encodeURIComponent(phone)}`}
                  className={`block rounded-xl border px-3 py-2 text-sm ${selected === phone ? "border-ink bg-paper" : "border-line bg-paper/60"}`}
                >
                  <span dir="ltr">{formatPhone(phone)}</span>
                </Link>
              </li>
            ))}
          </ul>
          <section className="rounded-card border border-line bg-paper p-4">
            <div className="max-h-[28rem] space-y-2 overflow-y-auto">
              {thread.map((message) => (
                <article key={message.id} className={`rounded-xl px-3 py-2 text-sm ${message.direction === "in" ? "bg-cream" : "bg-sage/10"}`}>
                  <p className="text-xs text-ink/50">
                    {message.direction === "in" ? "לקוח" : message.kind === "auto" ? "מענה אוטומטי" : "חייקו"} · {formatShortDate(message.createdAt)}{" "}
                    <span dir="ltr">{formatTime(message.createdAt)}</span>
                  </p>
                  <p className="whitespace-pre-wrap">{message.body}</p>
                </article>
              ))}
            </div>
            {selected && (
              <form
                action={async (formData) => {
                  "use server";
                  await replyInbox({ phone: selected, body: String(formData.get("body") || "") });
                }}
                className="mt-4 space-y-2"
              >
                <label className="block text-sm font-semibold">
                  תשובה ללקוח
                  <textarea name="body" required rows={3} className="mt-1 w-full rounded-xl border border-line px-3 py-2" />
                </label>
                <button className="min-h-11 rounded-xl bg-sage px-4 text-sm font-semibold text-cream" type="submit">
                  שליחה
                </button>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
