import type { Metadata, Viewport } from "next";
import { Frank_Ruhl_Libre, Heebo } from "next/font/google";
import { business } from "@/lib/business";
import "./globals.css";

const heebo = Heebo({
  subsets: ["hebrew", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-heebo",
});

const display = Frank_Ruhl_Libre({
  subsets: ["hebrew", "latin"],
  weight: ["600", "700"],
  variable: "--font-display",
});

export const metadata: Metadata = {
  title: `${business.name} — קביעת תור`,
  description: `קביעת תור לסטודיו ${business.name} של חייקו אטנאו — מספרת גברים וילדים ברמת גן. תשלום במקום.`,
  openGraph: {
    title: business.name,
    description: "קביעת תור למספרת גברים וילדים ברמת גן.",
    images: ["/og.jpg"],
    locale: "he_IL",
  },
};

export const viewport: Viewport = { themeColor: "#1E2D3D" };

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="he" dir="rtl" className={`${heebo.variable} ${display.variable}`}>
      <body className="min-h-dvh bg-cream font-sans text-ink antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:right-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-paper focus:px-3 focus:py-2">
          דלגו לתוכן
        </a>
        {children}
        <p className="sr-only">{business.name}</p>
      </body>
    </html>
  );
}
