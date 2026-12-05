"use client";

import { useEffect, useMemo, useState } from "react";
import { business, waLink } from "@/lib/business";
import { WEEKDAYS_SHORT } from "@/lib/time";

export type ServiceCard = {
  id: string;
  name: string;
  description: string;
  durationMin: number;
  priceLabel: string;
  bookable: boolean;
};

type SlotDto = { start: string; end: string; label: string };
type DayDto = { date: string; closed: boolean; count: number };

const STEPS = ["שירות", "תאריך ושעה", "פרטים"] as const;

function monthKey(date: string) {
  return date.slice(0, 7);
}

function shiftMonth(month: string, delta: number) {
  const [year, mon] = month.split("-").map(Number);
  const next = new Date(Date.UTC(year, mon - 1 + delta, 1));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`;
}

function prettyDay(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("he-IL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

function monthLabel(month: string) {
  const [year, mon] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("he-IL", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, mon - 1, 1)),
  );
}

export function BookingFlow({ services, today }: { services: ServiceCard[]; today: string }) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [service, setService] = useState<ServiceCard | null>(null);
  const [month, setMonth] = useState(monthKey(today));
  const [days, setDays] = useState<DayDto[]>([]);
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState<SlotDto[]>([]);
  const [slot, setSlot] = useState<SlotDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [lookup, setLookup] = useState("");
  const [done, setDone] = useState<{ code: string; token: string; start: string; end: string } | null>(null);
  const [coordDay, setCoordDay] = useState(today);
  const [part, setPart] = useState<"בוקר" | "אחרי הצהריים">("בוקר");

  useEffect(() => {
    if (!service?.bookable || step < 2) return;
    let cancelled = false;
    setLoading(true);
    fetch(`/api/availability?serviceId=${service.id}&month=${month}`)
      .then((response) => response.json())
      .then((data: { days?: DayDto[] }) => {
        if (cancelled) return;
        const list = data.days ?? [];
        setDays(list);
        setDate((current) => {
          if (current.startsWith(month) && list.some((day) => day.date === current && day.count > 0)) return current;
          return list.find((day) => day.count > 0)?.date ?? "";
        });
      })
      .catch(() => setError("לא הצלחנו לטעון את החודש"))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [service, month, step]);

  useEffect(() => {
    if (!service?.bookable || !date) {
      setSlots([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetch(`/api/availability?serviceId=${service.id}&date=${date}`)
      .then((response) => response.json())
      .then((data: { slots?: SlotDto[] }) => {
        if (!cancelled) setSlots(data.slots ?? []);
      })
      .catch(() => setError("לא הצלחנו לטעון שעות פנויות"))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [service, date]);

  const morning = slots.filter((item) => item.label < "13:00");
  const afternoon = slots.filter((item) => item.label >= "13:00");
  const grid = useMemo(() => {
    const [year, mon] = month.split("-").map(Number);
    const first = new Date(Date.UTC(year, mon - 1, 1));
    const blanks = first.getUTCDay();
    const count = new Date(Date.UTC(year, mon, 0)).getUTCDate();
    const cells: Array<string | null> = [...Array(blanks).fill(null)];
    for (let day = 1; day <= count; day += 1) {
      cells.push(`${month}-${String(day).padStart(2, "0")}`);
    }
    return cells;
  }, [month]);

  function chooseService(next: ServiceCard) {
    setService(next);
    setError("");
    setSlot(null);
    setDone(null);
    if (next.bookable) setStep(2);
  }

  async function confirmBooking() {
    if (!service || !slot) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serviceId: service.id, start: slot.start, name, phone, notes }),
      });
      const data = (await response.json()) as { error?: string; code?: string; token?: string; start?: string; end?: string };
      if (!response.ok || !data.code || !data.token || !data.start || !data.end) {
        setError(data.error || "משהו השתבש. נסו שוב בעוד רגע.");
        return;
      }
      setDone({ code: data.code, token: data.token, start: data.start, end: data.end });
      setStep(4);
    } catch {
      setError("משהו השתבש. נסו שוב בעוד רגע.");
    } finally {
      setLoading(false);
    }
  }

  async function openManage(cancel: boolean) {
    setError("");
    const response = await fetch("/api/bookings/lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: lookup }),
    });
    const data = (await response.json()) as { token?: string; error?: string };
    if (!response.ok || !data.token) {
      setError(data.error || "לא מצאנו תור עם הקוד הזה");
      return;
    }
    if (!cancel) {
      window.location.href = `/booking/manage?token=${encodeURIComponent(data.token)}`;
      return;
    }
    if (!window.confirm("לבטל את התור ולפנות את השעה?")) return;
    const cancelled = await fetch("/api/bookings/cancel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: data.token }),
    });
    const body = (await cancelled.json()) as { error?: string };
    if (!cancelled.ok) {
      setError(body.error || "לא הצלחנו לבטל");
      return;
    }
    setLookup("");
    setError("");
    setCode("התור בוטל והשעה פנויה");
  }

  function sendCoordination() {
    if (!service) return;
    if (name.trim().length < 2 || phone.trim().length < 9) {
      setError("כדי לשלוח, צריך שם ומספר נייד");
      return;
    }
    const home = service.id === "home";
    const lines = [
      home ? "היי חייקו, אשמח לתאם ביקור בית." : "היי חייקו, אשמח לתאם תור אונליין.",
      `שירות: ${service.name}`,
      `שם: ${name.trim()}`,
      `טלפון: ${phone.trim()}`,
      `יום: ${coordDay}`,
      `חלק ביום: ${part === "בוקר" ? "בוקר, עד 13:00" : "אחרי הצהריים, מ-15:00"}`,
      home ? "אזור: פתח תקווה / סירקין" : "בלי לתפוס כיסא עד שסוגרים שעה.",
      notes.trim() ? `הערה: ${notes.trim()}` : "",
    ].filter(Boolean);
    window.location.href = waLink(lines.join("\n"));
  }

  return (
    <div className="space-y-5">
      <ol id="booking-flow" className="grid grid-cols-3 gap-2">
        {STEPS.map((label, index) => {
          const number = index + 1;
          const active = step === number || (step === 4 && number === 3);
          return (
            <li key={label}>
              <button
                type="button"
                disabled
                className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border px-2 text-sm font-semibold ${
                  active ? "border-ink bg-ink text-cream" : "border-line bg-cream text-ink/45"
                }`}
              >
                <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${active ? "bg-cream text-ink" : "bg-sage/15 text-sage-deep"}`}>
                  {number}
                </span>
                {label}
              </button>
            </li>
          );
        })}
      </ol>

      {step === 1 && (
        <section className="rise space-y-3">
          <div>
            <h2 className="font-display text-2xl text-ink">איזה שירות תרצו?</h2>
            <p className="mt-1 text-sm text-ink/70">תשלום במקום בלבד. בוחרים שירות, ורואים רק שעות שבאמת פנויות.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {services.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={service?.id === item.id}
                onClick={() => chooseService(item)}
                className={`rounded-card border p-4 text-right transition ${
                  service?.id === item.id ? "border-ink bg-sage/10" : "border-line bg-paper hover:border-sage"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="font-semibold text-ink">{item.name}</span>
                  <span className="shrink-0 text-sm font-semibold text-sage-deep" dir="ltr">
                    {item.priceLabel}
                  </span>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-ink/70">{item.description}</p>
                <p className="mt-3 text-xs font-semibold text-wood">
                  {item.bookable
                    ? `${item.durationMin} דקות בסטודיו`
                    : item.id === "home"
                      ? "לא תופס שעה בסטודיו"
                      : "תיאום ב-WhatsApp"}
                </p>
              </button>
            ))}
          </div>

          {service && !service.bookable && (
            <div className="rise space-y-3 rounded-card border border-line bg-paper p-4">
              <h3 className="font-display text-xl">{service.id === "home" ? "ביקור בית — בתיאום אישי" : "תיאום אונליין"}</h3>
              <p className="text-sm text-ink/70">
                {service.id === "home"
                  ? "פתח תקווה וסירקין. זה לא תופס כיסא בסטודיו."
                  : "בוחרים שירות, יום ובוקר או אחה״צ. חייקו חוזר עם שעה מדויקת, והכיסא לא נתפס עד שסוגרים."}
              </p>
              <label className="block text-sm font-semibold">
                שם
                <input className="mt-1 min-h-11 w-full rounded-xl border border-line bg-paper px-3" value={name} onChange={(event) => setName(event.target.value)} />
              </label>
              <label className="block text-sm font-semibold">
                טלפון נייד
                <input dir="ltr" className="mt-1 min-h-11 w-full rounded-xl border border-line bg-paper px-3 text-left" value={phone} onChange={(event) => setPhone(event.target.value)} />
              </label>
              <label className="block text-sm font-semibold">
                יום מועדף
                <input type="date" dir="ltr" className="mt-1 min-h-11 w-full rounded-xl border border-line bg-paper px-3" value={coordDay} onChange={(event) => setCoordDay(event.target.value)} />
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(["בוקר", "אחרי הצהריים"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={part === value}
                    onClick={() => setPart(value)}
                    className={`min-h-11 rounded-xl border text-sm font-semibold ${part === value ? "border-ink bg-ink text-cream" : "border-line bg-paper"}`}
                  >
                    {value}
                  </button>
                ))}
              </div>
              <label className="block text-sm font-semibold">
                הערה, אם יש
                <textarea className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2" rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} />
              </label>
              <button type="button" onClick={sendCoordination} className="min-h-11 w-full rounded-xl bg-sage px-4 text-sm font-semibold text-cream">
                שליחה לחייקו ב-WhatsApp
              </button>
            </div>
          )}

          <form
            className="space-y-2 rounded-card border border-dashed border-line bg-paper/70 p-4"
            onSubmit={(event) => {
              event.preventDefault();
              void openManage(true);
            }}
          >
            <p className="text-sm font-semibold text-ink">תור קיים</p>
            <div className="flex gap-2">
              <input
                className="min-h-11 w-full rounded-xl border border-line bg-paper px-3 text-base text-ink outline-none focus-visible:border-sage"
                dir="ltr"
                placeholder="קוד התור"
                aria-label="קוד תור"
                value={lookup}
                onChange={(event) => setLookup(event.target.value.toUpperCase())}
              />
              <button type="button" onClick={() => void openManage(false)} className="min-h-11 shrink-0 rounded-xl border border-line px-3 text-sm font-semibold">
                הודעות
              </button>
              <button type="submit" className="min-h-11 shrink-0 rounded-xl bg-wood px-4 text-sm font-semibold text-cream">
                ביטול
              </button>
            </div>
            {code && <p className="text-sm text-sage-deep">{code}</p>}
          </form>
        </section>
      )}

      {step === 2 && service && (
        <section className="rise space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl">מתי נוח?</h2>
              <p className="text-sm text-ink/70">
                {service.name} · {service.durationMin} דקות
              </p>
            </div>
            <button type="button" className="min-h-11 rounded-xl border border-line px-3 text-sm font-semibold" onClick={() => setStep(1)}>
              חזרה
            </button>
          </div>
          <div className="rounded-card border border-line bg-paper p-4">
            <div className="mb-3 flex items-center justify-between">
              <button type="button" className="min-h-11 rounded-xl px-3 text-sm font-semibold" onClick={() => setMonth(shiftMonth(month, -1))}>
                חודש קודם
              </button>
              <p className="font-semibold">{monthLabel(month)}</p>
              <button type="button" className="min-h-11 rounded-xl px-3 text-sm font-semibold" onClick={() => setMonth(shiftMonth(month, 1))}>
                חודש הבא
              </button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-ink/50">
              {WEEKDAYS_SHORT.map((label) => (
                <div key={label} className="py-1">
                  {label}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {grid.map((cell, index) => {
                if (!cell) return <div key={`blank-${index}`} />;
                const info = days.find((day) => day.date === cell);
                const disabled = !info || info.closed || info.count === 0 || cell < today;
                return (
                  <button
                    key={cell}
                    type="button"
                    disabled={disabled}
                    aria-pressed={date === cell}
                    onClick={() => {
                      setDate(cell);
                      setSlot(null);
                    }}
                    className={`min-h-11 rounded-xl text-sm font-semibold ${
                      date === cell ? "bg-ink text-cream" : disabled ? "text-ink/30" : "bg-sage/10 text-ink"
                    }`}
                  >
                    {Number(cell.slice(-2))}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-ink/60">ימים אפורים סגורים, מלאים, או שעברו. בחרו יום ביומן.</p>
          </div>
          <div className="space-y-3">
            <h3 className="font-semibold">התחלות</h3>
            {loading && <p className="text-sm text-ink/70">בודקים מה פנוי ביומן</p>}
            {!loading && date && slots.length === 0 && (
              <p className="text-sm text-ink/70">אין חלון פנוי באורך המדויק של השירות. נסו יום אחר.</p>
            )}
            {[{ title: "בוקר", items: morning }, { title: "אחרי הצהריים", items: afternoon }]
              .filter((group) => group.items.length > 0)
              .map((group) => (
                <div key={group.title}>
                  <p className="mb-2 text-xs font-semibold text-wood">{group.title}</p>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {group.items.map((item) => (
                      <button
                        key={item.start}
                        type="button"
                        aria-pressed={slot?.start === item.start}
                        onClick={() => setSlot(item)}
                        className={`min-h-11 rounded-xl border text-sm font-semibold ${
                          slot?.start === item.start ? "border-ink bg-ink text-cream" : "border-line bg-paper"
                        }`}
                        dir="ltr"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
          </div>
          <a
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-sage px-4 text-sm font-semibold text-cream"
            href={waLink(`היי חייקו, לא מצאתי שעה מתאימה ל${service.name}. אשמח שתחזור אליי עם שעה.`)}
          >
            לא מצאתם שעה? דברו עם חייקו ב-WhatsApp
          </a>
          <button
            type="button"
            disabled={!slot}
            onClick={() => setStep(3)}
            className="min-h-11 w-full rounded-xl bg-ink px-4 text-sm font-semibold text-cream disabled:opacity-40"
          >
            המשך לפרטים
          </button>
        </section>
      )}

      {step === 3 && service && slot && (
        <section className="rise space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl">כמעט קבענו</h2>
            <button type="button" className="min-h-11 rounded-xl border border-line px-3 text-sm font-semibold" onClick={() => setStep(2)}>
              חזרה
            </button>
          </div>
          <div className="rounded-card border border-line bg-paper p-4 text-sm leading-7">
            <p>
              <span className="text-ink/60">שירות: </span>
              {service.name} · {service.priceLabel}
            </p>
            <p>
              <span className="text-ink/60">מתי: </span>
              {prettyDay(date)} · <span dir="ltr">{slot.label}</span>
            </p>
            <p>
              <span className="text-ink/60">משך: </span>
              {service.durationMin} דקות
            </p>
            <p className="text-sage-deep">{business.paymentNote}</p>
          </div>
          <label className="block text-sm font-semibold">
            איך לקרוא לכם?
            <input className="mt-1 min-h-11 w-full rounded-xl border border-line bg-paper px-3" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
          </label>
          <label className="block text-sm font-semibold">
            טלפון נייד
            <input dir="ltr" className="mt-1 min-h-11 w-full rounded-xl border border-line bg-paper px-3 text-left" value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" inputMode="tel" />
          </label>
          <label className="block text-sm font-semibold">
            הערה לספר (לא חובה)
            <textarea className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2" rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} />
          </label>
          <button type="button" disabled={loading} onClick={() => void confirmBooking()} className="min-h-11 w-full rounded-xl bg-ink px-4 font-semibold text-cream disabled:opacity-50">
            {loading ? "תופסים את השעה" : "אישור התור"}
          </button>
        </section>
      )}

      {step === 4 && done && service && (
        <section className="rise space-y-4 rounded-card border border-sage/30 bg-paper p-5">
          <p className="text-sm font-semibold text-sage-deep">השעה שלכם</p>
          <h2 className="font-display text-3xl">התור נקבע</h2>
          <p className="text-sm leading-relaxed text-ink/80">
            שמרו את הקוד. התור כבר ביומן, והאישור נשלח לוואטסאפ (במצב הדגמה הוא נשמר ביומן היוצא של חייקו). תזכורת תישלח 24 שעות לפני, ועוד אחת שעתיים לפני.
          </p>
          <p className="text-sm">
            קוד תור: <strong dir="ltr">{done.code}</strong>
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <a className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-ink px-4 text-sm font-semibold text-cream" href={`/booking/manage?token=${encodeURIComponent(done.token)}`}>
              ביטול או שינוי
            </a>
            <a className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-line px-4 text-sm font-semibold" href={`/api/bookings/ics?token=${encodeURIComponent(done.token)}`}>
              הוספה ליומן
            </a>
            <a
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-sage px-4 text-sm font-semibold text-cream"
              href={waLink(`היי חייקו, קבעתי תור באתר ${business.name}:\nשירות: ${service.name}\nקוד תור: ${done.code}`)}
            >
              שלחו את הפרטים לחייקו
            </a>
          </div>
          <button
            type="button"
            className="text-sm font-semibold underline"
            onClick={() => {
              setStep(1);
              setService(null);
              setSlot(null);
              setDone(null);
              setNotes("");
            }}
          >
            קביעת תור נוסף
          </button>
        </section>
      )}

      {error && <p className="rounded-xl border border-wood/30 bg-wood/10 px-3 py-2 text-sm text-wood">{error}</p>}
    </div>
  );
}
