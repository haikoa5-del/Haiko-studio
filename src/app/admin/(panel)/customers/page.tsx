import Link from "next/link";
import { prisma } from "@/lib/db";
import { customerSummary } from "@/lib/crm";
import { formatPhone } from "@/lib/phone";
import { formatShortDate } from "@/lib/time";

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q || "").trim();
  const digits = q.replace(/\D/g, "");
  const phoneFilters = digits
    ? [{ phone: { contains: digits } }, ...(digits.startsWith("0") ? [{ phone: { contains: `972${digits.slice(1)}` } }] : [])]
    : [];
  const customers = await prisma.customer.findMany({
    where: q
      ? { OR: [{ name: { contains: q } }, { tags: { contains: q } }, ...phoneFilters] }
      : undefined,
    include: { bookings: true },
    orderBy: { updatedAt: "desc" },
    take: 200,
  });
  const rows = customers.map((customer) => customerSummary(customer, customer.bookings));
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-3xl">לקוחות</h1>
        <p className="text-sm text-ink/70">לקוח נוצר אוטומטית ברגע שקובעים לו תור או שכותבים אליו בוואטסאפ.</p>
      </div>
      <form className="flex gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="חיפוש לפי שם או טלפון"
          aria-label="חיפוש לקוח"
          className="min-h-11 w-full rounded-xl border border-line bg-paper px-3"
        />
        <button className="min-h-11 rounded-xl bg-ink px-4 text-sm font-semibold text-cream" type="submit">
          חיפוש
        </button>
      </form>
      {rows.length === 0 && <p className="rounded-card border border-dashed border-line bg-paper p-4">אין לקוח שמתאים לחיפוש.</p>}
      <div className="overflow-x-auto rounded-card border border-line bg-paper">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="text-ink/60">
            <tr>
              <th className="px-3 py-3 text-right font-semibold">שם</th>
              <th className="px-3 py-3 text-right font-semibold">טלפון</th>
              <th className="px-3 py-3 text-right font-semibold">ביקורים</th>
              <th className="px-3 py-3 text-right font-semibold">ביקור אחרון</th>
              <th className="px-3 py-3 text-right font-semibold">הוצאה</th>
              <th className="px-3 py-3 text-right font-semibold">לא הגיע</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-line">
                <td className="px-3 py-3">
                  <Link href={`/admin/customers/${row.id}`} className="font-semibold underline">
                    {row.name}
                  </Link>
                  {row.tags && <p className="text-xs text-wood">{row.tags}</p>}
                </td>
                <td className="px-3 py-3" dir="ltr">
                  {formatPhone(row.phone)}
                </td>
                <td className="px-3 py-3">{row.visits}</td>
                <td className="px-3 py-3">{row.lastVisit ? formatShortDate(row.lastVisit) : "עדיין בלי ביקור"}</td>
                <td className="px-3 py-3">₪{row.totalSpend}</td>
                <td className="px-3 py-3">{row.noShowCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
