import Link from "next/link";
import { Lock, Scissors } from "lucide-react";

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh pb-safe">
      <header className="safe-top sticky top-0 z-30 border-b border-line bg-cream/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl flex-col gap-2 px-4 py-2 sm:h-16 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/" className="flex min-h-11 items-center gap-2 text-right">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink text-cream">
              <Scissors className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>
              <span className="block font-display text-base leading-none tracking-wide text-ink">HAIKO CUTS</span>
              <span className="mt-1 block text-xs font-semibold tracking-widest text-sage">MEN · KIDS</span>
            </span>
          </Link>
          <nav className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-line/40 p-1 sm:flex" aria-label="ניווט">
            <Link href="/" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-ink px-3 text-sm font-semibold text-cream">
              קביעת תור
            </Link>
            <Link href="/admin" className="inline-flex min-h-11 items-center justify-center gap-1 rounded-lg px-3 text-sm font-semibold text-ink">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              ניהול
            </Link>
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-3xl px-4 py-5">
        {children}
      </main>
      <footer className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-1 px-3 pb-8 text-sm text-ink/60">
        <Link href="/accessibility" className="inline-flex min-h-11 items-center px-2 underline underline-offset-4">
          נגישות
        </Link>
        <Link href="/privacy" className="inline-flex min-h-11 items-center px-2 underline underline-offset-4">
          פרטיות
        </Link>
        <Link href="/terms" className="inline-flex min-h-11 items-center px-2 underline underline-offset-4">
          תנאים וביטולים
        </Link>
      </footer>
    </div>
  );
}
