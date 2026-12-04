import { prisma } from "@/lib/db";
import { ServiceEditor } from "@/components/admin/editors";

export default async function ServicesPage() {
  const services = await prisma.service.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-3xl">שירותים</h1>
        <p className="text-sm text-ink/70">המחיר שמוצג ללקוח הוא הטקסט. הערכת ההכנסות משתמשת במחיר בשקלים, ובטווח נלקח הסכום הנמוך.</p>
      </div>
      <ServiceEditor
        initial={services.map((service) => ({
          id: service.id,
          name: service.name,
          description: service.description,
          durationMin: service.durationMin,
          priceLabel: service.priceLabel,
          priceEstimate: service.priceEstimate,
          bookable: service.bookable,
          active: service.active,
          sortOrder: service.sortOrder,
        }))}
      />
    </div>
  );
}
