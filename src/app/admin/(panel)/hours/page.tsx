import { prisma } from "@/lib/db";
import { HoursEditor } from "@/components/admin/editors";
import { addDayOff, removeDayOff } from "../actions";
import { formatLongDate } from "@/lib/time";

export default async function HoursPage() {
  const [hours, daysOff] = await Promise.all([
    prisma.workingHours.findMany({ orderBy: { weekday: "asc" } }),
    prisma.dayOff.findMany({ orderBy: { date: "asc" } }),
  ]);
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-3xl">שעות פתיחה</h1>
        <p className="text-sm text-ink/70">ברירת המחדל: ראשון–חמישי 08:00–19:00 עם הפסקה 13:00–15:00, שישי 08:00–13:00, שבת סגור.</p>
      </div>
      <HoursEditor initial={hours} />
      <section className="rounded-card border border-line bg-paper p-4">
        <h2 className="font-display text-2xl">ימי חופש</h2>
        <form action={addDayOff} className="mt-3 flex flex-wrap gap-2">
          <input type="date" name="date" required className="min-h-11 rounded-xl border border-line px-3" />
          <input name="reason" placeholder="סיבה" className="min-h-11 flex-1 rounded-xl border border-line px-3" />
          <button className="min-h-11 rounded-xl bg-wood px-4 text-sm font-semibold text-cream" type="submit">
            הוספה
          </button>
        </form>
        <ul className="mt-4 space-y-2 text-sm">
          {daysOff.map((day) => (
            <li key={day.id} className="flex items-center justify-between gap-3">
              <span>
                {formatLongDate(day.date)} {day.reason ? `· ${day.reason}` : ""}
              </span>
              <form action={removeDayOff.bind(null, day.id)}>
                <button className="font-semibold underline" type="submit">
                  מחיקה
                </button>
              </form>
            </li>
          ))}
          {daysOff.length === 0 && <li>אין ימי חופש.</li>}
        </ul>
      </section>
    </div>
  );
}
