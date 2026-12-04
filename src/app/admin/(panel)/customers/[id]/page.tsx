import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { customerSummary } from "@/lib/crm";
import { formatPhone } from "@/lib/phone";
import { formatLongDate, formatTime } from "@/lib/time";
import { saveCustomer } from "../../actions";

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const customer = await prisma.customer.findUnique({
    where: { id },
    include: { bookings: { include: { service: true }, orderBy: { startAt: "desc" } } },
  });
  if (!customer) notFound();
  const summary = customerSummary(customer, customer.bookings);
  return (
    <div className="space-y-4">
      <Link href="/admin/customers" className="text-sm font-semibold underline">
        חזרה ללקוחות
      </Link>
      <div className="grid items-start gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="space-y-3 rounded-card border border-line bg-paper p-4">
          <h1 className="font-display text-3xl">{customer.name}</h1>
          <p dir="ltr" className="text-left text-sm">
            {formatPhone(customer.phone)}
          </p>
          <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            <Stat label="ביקורים" value={String(summary.visits)} />
            <Stat label="הוצאה משוערת" value={`₪${summary.totalSpend}`} />
            <Stat label="לא הגיע" value={String(summary.noShowCount)} />
            <Stat label="תורים קדימה" value={String(summary.upcoming)} />
          </div>
          <p className="text-sm text-ink/70">ביקור אחרון: {summary.lastVisit ? formatLongDate(summary.lastVisit) : "עדיין בלי ביקור ביומן"}</p>
          <form
            action={async (formData) => {
              "use server";
              await saveCustomer({
                id: customer.id,
                name: String(formData.get("name") || ""),
                notes: String(formData.get("notes") || ""),
                tags: String(formData.get("tags") || ""),
              });
            }}
            className="space-y-3"
          >
            <label className="block text-sm font-semibold">
              שם
              <input name="name" defaultValue={customer.name} className="mt-1 min-h-11 w-full rounded-xl border border-line px-3" />
            </label>
            <label className="block text-sm font-semibold">
              תגיות
              <input name="tags" defaultValue={customer.tags} placeholder="פייד, רגיש למכונה" className="mt-1 min-h-11 w-full rounded-xl border border-line px-3" />
            </label>
            <label className="block text-sm font-semibold">
              הערה פרטית
              <textarea name="notes" defaultValue={customer.notes} rows={4} className="mt-1 w-full rounded-xl border border-line px-3 py-2" />
            </label>
            <button className="min-h-11 rounded-xl bg-ink px-4 text-sm font-semibold text-cream" type="submit">
              שמירת כרטיס
            </button>
          </form>
        </section>
        <section className="rounded-card border border-line bg-paper p-4 self-start">
          <h2 className="font-display text-2xl">היסטוריה</h2>
          <ul className="mt-3 space-y-3">
            {customer.bookings.map((booking) => (
              <li key={booking.id} className="border-b border-line pb-3 text-sm last:border-0">
                <p className="font-semibold">{booking.service.name}</p>
                <p>
                  {formatLongDate(booking.startAt)} · <span dir="ltr">{formatTime(booking.startAt)}</span>
                </p>
                <p className="text-ink/70">
                  {statusLabel(booking.status)} · ₪{booking.priceEstimate}
                  {booking.notes ? ` · ${booking.notes}` : ""}
                </p>
              </li>
            ))}
            {customer.bookings.length === 0 && <li>אין תורים עדיין.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-cream px-3 py-2">
      <p className="text-xs text-ink/60">{label}</p>
      <p className="font-semibold">{value}</p>
    </div>
  );
}

function statusLabel(status: string) {
  if (status === "cancelled") return "בוטל";
  if (status === "no_show") return "לא הגיע";
  return "מאושר";
}
