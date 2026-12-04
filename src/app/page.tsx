import { prisma } from "@/lib/db";
import { ensureCatalog } from "@/lib/catalog";
import { dayKey, nowZoned } from "@/lib/time";
import { BookingFlow } from "@/components/booking-flow";
import { Hero } from "@/components/hero";
import { PublicShell } from "@/components/public-shell";

export default async function HomePage() {
  await ensureCatalog(prisma);
  const services = await prisma.service.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } });
  return (
    <PublicShell>
      <div className="space-y-5">
        <Hero />
        <BookingFlow
          today={dayKey(nowZoned())}
          services={services.map((service) => ({
            id: service.id,
            name: service.name,
            description: service.description,
            durationMin: service.durationMin,
            priceLabel: service.priceLabel,
            bookable: service.bookable,
          }))}
        />
      </div>
    </PublicShell>
  );
}
