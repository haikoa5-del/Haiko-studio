import Link from "next/link";
import { prisma } from "@/lib/db";
import { dayBounds, dayKey, formatTime, nowZoned, startOfWeek, WEEKDAYS, ZONE } from "@/lib/time";
import { DateTime } from "luxon";
import { adminCancel, adminNoShow, removeBlock } from "./actions";
import { CalendarTools } from "@/components/admin/tools";
import { formatPhone } from "@/lib/phone";

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ date?: string; view?: string }> }) {
  const sp = await searchParams;
  const today = dayKey(nowZoned());
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : today;
  const view = sp.view === "week" ? "week" : "day";
  const focus = DateTime.fromISO(date, { zone: ZONE });
  const weekStart = startOfWeek(focus);
  const rangeStart = (view === "week" ? weekStart : focus.startOf("day")).toJSDate();
  const rangeEnd = (view === "week" ? weekStart.plus({ days: 7 }) : focus.startOf("day").plus({ days: 1 })).toJSDate();
  const [bookings, blocks, busy, services] = await Promise.all([
    prisma.booking.findMany({
      where: { startAt: { gte: rangeStart, lt: rangeEnd }, status: { not: "cancelled" } },
      include: { customer: true, service: true },
      orderBy: { startAt: "asc" },
    }),
    prisma.block.findMany({
      where: { startAt: { lt: rangeEnd }, endAt: { gt: rangeStart } },
      orderBy: { startAt: "asc" },
    }),
    prisma.externalBusy.findMany({
      where: { startAt: { lt: rangeEnd }, endAt: { gt: rangeStart } },
      orderBy: { startAt: "asc" },
    }),
    prisma.service.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
  ]);

  const prev = focus.minus({ days: view === "week" ? 7 : 1 }).toFormat("yyyy-MM-dd");
  const next = focus.plus({ days: view === "week" ? 7 : 1 }).toFormat("yyyy-MM-dd");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">יומן</h1>
          <p className="text-sm text-ink/70">{view === "week" ? "שבוע" : "יום"} · {date}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link className="min-h-11 rounded-xl border border-line bg-paper px-3 py-2 text-sm font-semibold" href={`/admin?date=${prev}&view=${view}`}>
            הקודם
          </Link>
          <Link className="min-h-11 rounded-xl border border-line bg-paper px-3 py-2 text-sm font-semibold" href={`/admin?date=${today}&view=${view}`}>
            היום
          </Link>
          <Link className="min-h-11 rounded-xl border border-line bg-paper px-3 py-2 text-sm font-semibold" href={`/admin?date=${next}&view=${view}`}>
            הבא
          </Link>
          <Link className={`min-h-11 rounded-xl px-3 py-2 text-sm font-semibold ${view === "day" ? "bg-ink text-cream" : "bg-paper"}`} href={`/admin?date=${date}&view=day`}>
            יום
          </Link>
          <Link className={`min-h-11 rounded-xl px-3 py-2 text-sm font-semibold ${view === "week" ? "bg-ink text-cream" : "bg-paper"}`} href={`/admin?date=${date}&view=week`}>
            שבוע
          </Link>
        </div>
      </div>

      {view === "day" ? (
        <section className="space-y-3 rounded-card border border-line bg-paper p-4">
          {bookings.length === 0 && blocks.length === 0 && busy.length === 0 && <p>אין תורים ביום הזה.</p>}
          {bookings.map((booking) => (
            <article key={booking.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-3 last:border-0">
              <div>
                <p className="font-semibold">
                  <span dir="ltr">{formatTime(booking.startAt)}</span> · {booking.customer.name}
                </p>
                <p className="text-sm text-ink/70">
                  {booking.service.name} · <span dir="ltr">{formatPhone(booking.customer.phone)}</span>
                  {booking.status === "no_show" ? " · לא הגיע" : ""}
                  {booking.notes ? ` · ${booking.notes}` : ""}
                </p>
              </div>
              <div className="flex gap-2">
                <a className="min-h-11 rounded-xl border border-line px-3 py-2 text-sm font-semibold" href={`https://wa.me/${booking.customer.phone.replace(/\D/g, "")}`}>
                  וואטסאפ
                </a>
                {booking.status === "confirmed" && (
                  <form action={adminNoShow.bind(null, booking.id)}>
                    <button className="min-h-11 rounded-xl border border-line px-3 text-sm font-semibold" type="submit">
                      לא הגיע
                    </button>
                  </form>
                )}
                <form action={adminCancel.bind(null, booking.id)}>
                  <button className="min-h-11 rounded-xl bg-wood px-3 text-sm font-semibold text-cream" type="submit">
                    ביטול
                  </button>
                </form>
              </div>
            </article>
          ))}
          {blocks.map((block) => (
            <article key={block.id} className="flex items-center justify-between gap-3 rounded-xl bg-wood/10 px-3 py-2">
              <p>
                <span dir="ltr">{formatTime(block.startAt)}–{formatTime(block.endAt)}</span> · {block.reason || "חסימה"}
              </p>
              <form action={removeBlock.bind(null, block.id)}>
                <button className="min-h-11 text-sm font-semibold underline" type="submit">
                  הסרה
                </button>
              </form>
            </article>
          ))}
          {busy.map((item) => (
            <article key={item.id} className="rounded-xl bg-ink/5 px-3 py-2 text-sm">
              <span dir="ltr">{formatTime(item.startAt)}–{formatTime(item.endAt)}</span> · תפוס ביומן גוגל · {item.summary}
            </article>
          ))}
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-2 md:grid-cols-7">
          {Array.from({ length: 7 }, (_, index) => {
            const day = weekStart.plus({ days: index });
            const key = day.toFormat("yyyy-MM-dd");
            const { start, end } = dayBounds(key);
            const dayBookings = bookings.filter((booking) => booking.startAt >= start && booking.startAt < end);
            return (
              <Link key={key} href={`/admin?date=${key}&view=day`} className={`rounded-card border p-3 ${key === date ? "border-ink bg-paper" : "border-line bg-paper/70"}`}>
                <p className="text-sm font-semibold">{WEEKDAYS[index]}</p>
                <p className="text-xs text-ink/60">{day.toFormat("d.M")}</p>
                <ul className="mt-2 space-y-1 text-xs">
                  {dayBookings.map((booking) => (
                    <li key={booking.id}>
                      <span dir="ltr">{formatTime(booking.startAt)}</span> {booking.customer.name}
                    </li>
                  ))}
                  {dayBookings.length === 0 && <li className="text-ink/40">פנוי</li>}
                </ul>
              </Link>
            );
          })}
        </div>
      )}

      <CalendarTools
        date={date}
        services={services.map((service) => ({ id: service.id, name: service.name, bookable: service.bookable }))}
      />
    </div>
  );
}
