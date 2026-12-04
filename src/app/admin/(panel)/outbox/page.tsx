import { prisma } from "@/lib/db";
import { formatPhone } from "@/lib/phone";
import { formatShortDate, formatTime } from "@/lib/time";

export default async function OutboxPage() {
  const messages = await prisma.message.findMany({
    where: { direction: "out" },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-3xl">יומן יוצא</h1>
        <p className="text-sm text-ink/70">במצב הדגמה זו התיבה של הודעות הוואטסאפ שלא נשלחו ל-Meta. במצב אמת נשמרת כאן גם היסטוריית השליחה.</p>
      </div>
      <div className="space-y-3">
        {messages.map((message) => (
          <article key={message.id} className="rounded-card border border-line bg-paper p-4 text-sm">
            <p className="text-xs text-ink/50">
              <span dir="ltr">{formatPhone(message.phone)}</span> · {message.template || message.kind} · {message.status} · {formatShortDate(message.createdAt)}{" "}
              <span dir="ltr">{formatTime(message.createdAt)}</span>
            </p>
            <p className="mt-2 whitespace-pre-wrap">{message.body}</p>
          </article>
        ))}
        {messages.length === 0 && <p className="rounded-card border border-dashed border-line bg-paper p-4">עוד אין הודעות יוצאות.</p>}
      </div>
    </div>
  );
}
