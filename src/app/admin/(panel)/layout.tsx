import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { business } from "@/lib/business";
import { googleConfigured } from "@/lib/google";
import { whatsappConfigured } from "@/lib/whatsapp";
import { prisma } from "@/lib/db";
import { ensureCatalog } from "@/lib/catalog";
import { AdminNav } from "@/components/admin/nav";
import { BrandLogo } from "@/components/brand-logo";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  await ensureCatalog(prisma);
  const unread = await prisma.message.count({ where: { direction: "in", status: "unread" } });
  return (
    <div className="min-h-dvh pb-safe">
      <header className="safe-top sticky top-0 z-30 border-b border-line bg-cream/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <Link href="/" className="flex items-center gap-2">
              <BrandLogo className="h-14 w-auto sm:h-16" />
              <span>
                <span className="block font-display leading-none">{business.name}</span>
                <span className="text-xs font-semibold tracking-widest text-sage">ניהול</span>
              </span>
            </Link>
            <Link href="/" className="text-sm font-semibold underline">
              לאתר
            </Link>
          </div>
          <AdminNav unread={unread} />
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl space-y-4 px-4 py-5">
        {(!whatsappConfigured() || !googleConfigured()) && (
          <p className="rounded-card border border-sage/30 bg-sage/10 px-4 py-3 text-sm text-sage-deep">
            {whatsappConfigured()
              ? "וואטסאפ שולח הודעות אמיתיות."
              : "וואטסאפ לא מוגדר: ההודעות נשמרות ביומן היוצא, ואפשר לבדוק מענה אוטומטי בסימולטור."}{" "}
            {googleConfigured()
              ? "יומן Google פועל לפי המפתחות שהוגדרו, גם כשהאתר במצב הדגמה."
              : "אין מפתחות Google, והסנכרון מדומה."}
          </p>
        )}
        {children}
      </main>
    </div>
  );
}
