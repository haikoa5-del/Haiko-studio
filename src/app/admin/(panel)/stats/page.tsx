import Link from "next/link";
import { prisma } from "@/lib/db";
import { missYouCustomers } from "@/lib/crm";
import { dayKey, formatShortDate, nowZoned, startOfWeek, WEEKDAYS_SHORT } from "@/lib/time";
import { saveMissYou } from "../actions";

export default async function StatsPage() {
  const now = nowZoned();
  const weekStart = startOfWeek(now);
  const weekEnd = weekStart.plus({ days: 7 });
  const [weekBookings, customers, setting] = await Promise.all([
    prisma.booking.findMany({
      where: {
        startAt: { gte: weekStart.toJSDate(), lt: weekEnd.toJSDate() },
        status: { notIn: ["cancelled", "no_show"] },
      },
      include: { service: true },
    }),
    prisma.customer.findMany({ include: { bookings: true } }),
    prisma.setting.findUnique({ where: { key: "missYouWeeks" } }),
  ]);
  const weeks = Math.max(1, Number(setting?.value || 8));
  const days = Array.from({ length: 7 }, (_, index) => {
    const day = weekStart.plus({ days: index });
    const key = day.toFormat("yyyy-MM-dd");
    const rows = weekBookings.filter((booking) => dayKey(booking.startAt) === key);
    return {
      key,
      label: WEEKDAYS_SHORT[index],
      count: rows.length,
      revenue: rows.reduce((sum, booking) => sum + booking.priceEstimate, 0),
    };
  });
  const max = Math.max(1, ...days.map((day) => day.count));
  const revenue = days.reduce((sum, day) => sum + day.revenue, 0);
  const counts = new Map<string, { name: string; count: number }>();
  for (const booking of weekBookings) {
    const current = counts.get(booking.serviceId) || { name: booking.service.name, count: 0 };
    current.count += 1;
    counts.set(booking.serviceId, current);
  }
  const top = [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 5);
  const missed = missYouCustomers(
    customers.map((customer) => ({ customer, bookings: customer.bookings })),
    weeks,
  );

  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl">סטטיסטיקה</h1>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-card border border-line bg-paper p-4">
          <p className="text-sm text-ink/60">תורים השבוע</p>
          <p className="font-display text-4xl">{weekBookings.length}</p>
        </div>
        <div className="rounded-card border border-line bg-paper p-4">
          <p className="text-sm text-ink/60">הערכת הכנסות</p>
          <p className="font-display text-4xl">₪{revenue}</p>
          <p className="text-xs text-ink/50">לפי מחיר המינימום של כל שירות, בלי ביטולים ובלי אי-הגעה.</p>
        </div>
        <div className="rounded-card border border-line bg-paper p-4">
          <p className="text-sm text-ink/60">לקוחות</p>
          <p className="font-display text-4xl">{customers.length}</p>
        </div>
      </div>
      <section className="rounded-card border border-line bg-paper p-4">
        <h2 className="font-display text-2xl">תורים לפי יום</h2>
        <div className="mt-4 grid grid-cols-7 items-end gap-2">
          {days.map((day) => (
            <div key={day.key} className="text-center">
              <div className="mx-auto flex h-32 w-8 items-end rounded-full bg-cream">
                <div className="w-full rounded-full bg-sage" style={{ height: `${(day.count / max) * 100}%` }} />
              </div>
              <p className="mt-2 text-xs font-semibold">{day.label}</p>
              <p className="text-xs text-ink/60">{day.count}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="rounded-card border border-line bg-paper p-4">
        <h2 className="font-display text-2xl">שירותים מובילים השבוע</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {top.map((item) => (
            <li key={item.name} className="flex justify-between border-b border-line py-2">
              <span>{item.name}</span>
              <span>{item.count}</span>
            </li>
          ))}
          {top.length === 0 && <li>עדיין אין תורים השבוע.</li>}
        </ul>
      </section>
      <section className="rounded-card border border-line bg-paper p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl">מתגעגעים</h2>
            <p className="text-sm text-ink/70">לקוחות שהביקור האחרון שלהם היה לפני יותר מ-{weeks} שבועות, ואין להם תור קדימה.</p>
          </div>
          <form action={saveMissYou} className="flex items-center gap-2">
            <label className="text-sm font-semibold">
              שבועות
              <input name="weeks" type="number" min={1} max={104} defaultValue={weeks} className="ms-2 min-h-11 w-20 rounded-xl border border-line px-2" />
            </label>
            <button className="min-h-11 rounded-xl bg-ink px-3 text-sm font-semibold text-cream" type="submit">
              עדכון
            </button>
          </form>
        </div>
        <ul className="mt-4 space-y-2 text-sm">
          {missed.map((row) => (
            <li key={row.customer.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2">
              <Link href={`/admin/customers/${row.customer.id}`} className="font-semibold underline">
                {row.customer.name}
              </Link>
              <span>ביקור אחרון: {row.summary.lastVisit ? formatShortDate(row.summary.lastVisit) : ""}</span>
            </li>
          ))}
          {missed.length === 0 && <li>אין לקוחות ברשימה הזו כרגע.</li>}
        </ul>
      </section>
    </div>
  );
}
