import { DoorOpen, MapPin, MessageCircle, Navigation, Phone } from "lucide-react";
import { business, waLink } from "@/lib/business";

export function Hero() {
  return (
    <div className="space-y-5">
      <section className="relative flex min-h-72 flex-col justify-end overflow-hidden rounded-card border border-line bg-ink text-cream">
        {/* studio photograph from the live booking page */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/studio.jpg"
          alt="כיסא תספורת, אור בוקר וקירות שמנת בסטודיו"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/75 to-ink/20" />
        <div className="relative space-y-3 p-4 sm:p-6">
          <p className="inline-flex rounded-full bg-sage px-3 py-1 text-xs font-semibold">סטודיו פרטי · אחד על אחד · בלי המתנה</p>
          <h1 className="font-display text-3xl leading-tight sm:text-4xl">
            {business.owner} — {business.tagline}
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-cream/90">{business.hero}</p>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <span className="col-span-2 inline-flex min-h-11 items-center gap-2 rounded-xl bg-ink/55 px-3 backdrop-blur-sm">
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              {business.address}
            </span>
            <a className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-ink/55 px-3" href={`tel:${business.phoneTel}`}>
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span dir="ltr">{business.phoneDisplay}</span>
            </a>
            <a
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-sage px-3 font-semibold"
              href={waLink("היי חייקו, אשמח לקבוע תור.")}
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              WhatsApp
            </a>
            <a
              className="col-span-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-ink px-3 font-semibold"
              href={business.wazeUrl}
              target="_blank"
              rel="noreferrer"
            >
              <Navigation className="h-4 w-4" aria-hidden="true" />
              נווט ב-Waze
            </a>
          </div>
        </div>
      </section>
      <div className="flex items-start gap-3 rounded-card border border-line bg-wood/10 px-4 py-3 text-sm">
        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-wood/15 text-wood">
          <DoorOpen className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <p className="font-semibold text-ink">איך נכנסים? {business.address}</p>
          <p className="mt-1 text-ink/70">{business.entry}</p>
        </div>
      </div>
      <p className="rounded-card border border-sage/25 bg-sage/10 px-4 py-3 text-sm leading-relaxed text-sage-deep">
        השעה נתפסת ביומן ברגע האישור, גם אם מישהו אחר קובע במקביל. השם והטלפון נשמרים רק אצל חייקו, כדי לשלוח אישור ותזכורת בוואטסאפ.
      </p>
    </div>
  );
}
