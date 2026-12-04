"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { blockTime, manualBook } from "@/app/admin/(panel)/actions";

type ServiceOption = { id: string; name: string; bookable: boolean };
type SlotDto = { start: string; label: string };

export function CalendarTools({ services, date }: { services: ServiceOption[]; date: string }) {
  const router = useRouter();
  const bookable = services.filter((service) => service.bookable);
  const [serviceId, setServiceId] = useState(bookable[0]?.id ?? "");
  const [day, setDay] = useState(date);
  const [slots, setSlots] = useState<SlotDto[]>([]);
  const [start, setStart] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");
  const [blockStart, setBlockStart] = useState("13:00");
  const [blockEnd, setBlockEnd] = useState("15:00");
  const [reason, setReason] = useState("הפסקה");

  async function loadSlots(nextService = serviceId, nextDay = day) {
    if (!nextService || !nextDay) return;
    const response = await fetch(`/api/availability?serviceId=${nextService}&date=${nextDay}`);
    const data = (await response.json()) as { slots?: SlotDto[] };
    setSlots(data.slots ?? []);
    setStart("");
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <form
        className="space-y-3 rounded-card border border-line bg-paper p-4"
        onSubmit={async (event) => {
          event.preventDefault();
          const result = await manualBook({ serviceId, start, name, phone, notes });
          if (result && "error" in result && result.error) {
            setMessage(result.error);
            return;
          }
          setMessage("התור נקבע ביומן");
          setName("");
          setPhone("");
          setNotes("");
          router.refresh();
        }}
      >
        <h2 className="font-display text-2xl">קביעת תור</h2>
        <label className="block text-sm font-semibold">
          שירות
          <select
            className="mt-1 min-h-11 w-full rounded-xl border border-line bg-paper px-3"
            value={serviceId}
            onChange={(event) => {
              setServiceId(event.target.value);
              void loadSlots(event.target.value, day);
            }}
          >
            {bookable.map((service) => (
              <option key={service.id} value={service.id}>
                {service.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold">
          יום
          <input
            type="date"
            dir="ltr"
            className="mt-1 min-h-11 w-full rounded-xl border border-line px-3"
            value={day}
            onChange={(event) => {
              setDay(event.target.value);
              void loadSlots(serviceId, event.target.value);
            }}
          />
        </label>
        <button type="button" className="text-sm font-semibold underline" onClick={() => void loadSlots()}>
          טעינת שעות פנויות
        </button>
        <div className="grid grid-cols-3 gap-2">
          {slots.map((slot) => (
            <button
              key={slot.start}
              type="button"
              aria-pressed={start === slot.start}
              onClick={() => setStart(slot.start)}
              className={`min-h-11 rounded-xl border text-sm font-semibold ${start === slot.start ? "bg-ink text-cream" : "border-line"}`}
              dir="ltr"
            >
              {slot.label}
            </button>
          ))}
        </div>
        <label className="block text-sm font-semibold">
          שם הלקוח
          <input className="mt-1 min-h-11 w-full rounded-xl border border-line px-3" value={name} onChange={(event) => setName(event.target.value)} required />
        </label>
        <label className="block text-sm font-semibold">
          טלפון
          <input dir="ltr" className="mt-1 min-h-11 w-full rounded-xl border border-line px-3 text-left" value={phone} onChange={(event) => setPhone(event.target.value)} required />
        </label>
        <label className="block text-sm font-semibold">
          הערה
          <input className="mt-1 min-h-11 w-full rounded-xl border border-line px-3" value={notes} onChange={(event) => setNotes(event.target.value)} />
        </label>
        <button className="min-h-11 rounded-xl bg-ink px-4 text-sm font-semibold text-cream" type="submit" disabled={!start}>
          שמירת התור
        </button>
      </form>
      <form
        className="space-y-3 rounded-card border border-line bg-paper p-4"
        onSubmit={async (event) => {
          event.preventDefault();
          const result = await blockTime({ date: day, start: blockStart, end: blockEnd, reason });
          if (result && "error" in result && result.error) {
            setMessage(result.error);
            return;
          }
          setMessage("השעה נחסמה");
          router.refresh();
        }}
      >
        <h2 className="font-display text-2xl">חסימת זמן</h2>
        <label className="block text-sm font-semibold">
          התחלה
          <TimeSelect value={blockStart} onChange={setBlockStart} />
        </label>
        <label className="block text-sm font-semibold">
          סיום
          <TimeSelect value={blockEnd} onChange={setBlockEnd} />
        </label>
        <label className="block text-sm font-semibold">
          סיבה
          <input className="mt-1 min-h-11 w-full rounded-xl border border-line px-3" value={reason} onChange={(event) => setReason(event.target.value)} />
        </label>
        <button className="min-h-11 rounded-xl bg-wood px-4 text-sm font-semibold text-cream" type="submit">
          חסימה ביומן
        </button>
        {message && <p className="text-sm font-semibold text-sage-deep">{message}</p>}
      </form>
    </div>
  );
}

function TimeSelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const options: string[] = [];
  for (let minutes = 7 * 60; minutes <= 20 * 60; minutes += 30) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    options.push(`${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`);
  }
  return (
    <select dir="ltr" className="mt-1 min-h-11 w-full rounded-xl border border-line bg-paper px-3 text-left" value={value} onChange={(event) => onChange(event.target.value)}>
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}
