"use client";

import { useEffect, useState } from "react";
import { business } from "@/lib/business";

type SlotDto = { start: string; label: string };

export function ManageBooking({
  token,
  status,
  serviceId,
  serviceName,
  when,
  time,
  code,
  durationMin,
  today,
}: {
  token: string;
  status: string;
  serviceId: string;
  serviceName: string;
  when: string;
  time: string;
  code: string;
  durationMin: number;
  today: string;
}) {
  const [date, setDate] = useState(today);
  const [slots, setSlots] = useState<SlotDto[]>([]);
  const [start, setStart] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [currentStatus, setCurrentStatus] = useState(status);

  useEffect(() => {
    if (currentStatus !== "confirmed") return;
    let cancelled = false;
    fetch(`/api/availability?serviceId=${serviceId}&date=${date}&token=${encodeURIComponent(token)}`)
      .then((response) => response.json())
      .then((data: { slots?: SlotDto[] }) => {
        if (!cancelled) setSlots(data.slots ?? []);
      })
      .catch(() => setMessage("לא הצלחנו לטעון שעות"));
    return () => {
      cancelled = true;
    };
  }, [date, serviceId, token, currentStatus]);

  async function cancel() {
    if (!window.confirm("לבטל את התור ולפנות את השעה?")) return;
    setLoading(true);
    const response = await fetch("/api/bookings/cancel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    const data = (await response.json()) as { error?: string };
    setLoading(false);
    if (!response.ok) {
      setMessage(data.error || "לא הצלחנו לבטל");
      return;
    }
    setCurrentStatus("cancelled");
    setMessage("התור בוטל והשעה פנויה");
  }

  async function reschedule() {
    if (!start) return;
    setLoading(true);
    const response = await fetch("/api/bookings/reschedule", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, start }),
    });
    const data = (await response.json()) as { error?: string };
    setLoading(false);
    if (!response.ok) {
      setMessage(data.error || "השעה לא פנויה");
      return;
    }
    window.location.reload();
  }

  return (
    <section className="space-y-4 rounded-card border border-line bg-paper p-5">
      <p className="text-sm font-semibold text-sage">הודעות על התור</p>
      <h1 className="font-display text-3xl">{serviceName}</h1>
      {currentStatus === "cancelled" ? (
        <p>התור בוטל. אפשר לקבוע שעה חדשה בעמוד הראשי.</p>
      ) : (
        <>
          <p>
            {when} · <span dir="ltr">{time}</span> · {durationMin} דקות
          </p>
          <p>
            קוד תור: <strong dir="ltr">{code}</strong>
          </p>
          <p className="text-sm text-sage-deep">{business.paymentNote} {business.address}. {business.entry}</p>
          <button type="button" disabled={loading} onClick={() => void cancel()} className="min-h-11 rounded-xl bg-wood px-4 text-sm font-semibold text-cream">
            ביטול התור
          </button>
          <div className="space-y-3 border-t border-line pt-4">
            <h2 className="font-display text-2xl">שינוי שעה</h2>
            <label className="block text-sm font-semibold">
              יום
              <input type="date" dir="ltr" min={today} className="mt-1 min-h-11 w-full rounded-xl border border-line px-3" value={date} onChange={(event) => setDate(event.target.value)} />
            </label>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {slots.map((slot) => (
                <button
                  key={slot.start}
                  type="button"
                  aria-pressed={start === slot.start}
                  onClick={() => setStart(slot.start)}
                  className={`min-h-11 rounded-xl border text-sm font-semibold ${start === slot.start ? "border-ink bg-ink text-cream" : "border-line"}`}
                  dir="ltr"
                >
                  {slot.label}
                </button>
              ))}
            </div>
            {slots.length === 0 && <p className="text-sm text-ink/70">אין חלון פנוי ביום הזה.</p>}
            <button type="button" disabled={!start || loading} onClick={() => void reschedule()} className="min-h-11 rounded-xl bg-ink px-4 text-sm font-semibold text-cream disabled:opacity-40">
              שמירת השעה החדשה
            </button>
          </div>
        </>
      )}
      {message && <p className="text-sm font-semibold text-sage-deep">{message}</p>}
    </section>
  );
}
