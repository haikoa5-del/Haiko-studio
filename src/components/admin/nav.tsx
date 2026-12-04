"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/admin/(panel)/actions";

const LINKS = [
  ["/admin", "יומן"],
  ["/admin/customers", "לקוחות"],
  ["/admin/stats", "סטטיסטיקה"],
  ["/admin/inbox", "הודעות"],
  ["/admin/simulator", "סימולטור"],
  ["/admin/outbox", "יומן יוצא"],
  ["/admin/services", "שירותים"],
  ["/admin/hours", "שעות"],
  ["/admin/settings", "הגדרות"],
] as const;

export function AdminNav({ unread }: { unread: number }) {
  const pathname = usePathname();
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1">
      <nav className="flex min-w-max gap-1" aria-label="ניהול">
        {LINKS.map(([href, label]) => {
          const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold ${
                active ? "bg-ink text-cream" : "bg-paper text-ink"
              }`}
            >
              {label}
              {href === "/admin/inbox" && unread > 0 && (
                <span className="ms-2 rounded-full bg-wood px-2 text-xs text-cream">{unread}</span>
              )}
            </Link>
          );
        })}
      </nav>
      <form action={logout}>
        <button className="min-h-11 rounded-xl px-3 text-sm font-semibold text-ink/70" type="submit">
          יציאה
        </button>
      </form>
    </div>
  );
}
