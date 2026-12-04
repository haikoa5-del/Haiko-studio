"use client";

import { useState } from "react";
import { saveHours, saveServices } from "@/app/admin/(panel)/actions";
import type { HoursDraft, ServiceDraft } from "@/lib/drafts";
import { WEEKDAYS, minutesLabel } from "@/lib/time";

export function ServiceEditor({ initial }: { initial: ServiceDraft[] }) {
  const [rows, setRows] = useState(initial);
  const [saved, setSaved] = useState(false);

  function update(index: number, patch: Partial<ServiceDraft>) {
    setRows((current) => current.map((row, i) => (i === index ? { ...row, ...patch } : row)));
    setSaved(false);
  }

  return (
    <form
      className="space-y-3"
      onSubmit={async (event) => {
        event.preventDefault();
        await saveServices(rows);
        setSaved(true);
      }}
    >
      {rows.map((row, index) => (
        <div key={row.id || index} className="grid gap-2 rounded-card border border-line bg-paper p-3 md:grid-cols-2">
          <label className="text-sm font-semibold">
            מזהה
            <input className="mt-1 min-h-11 w-full rounded-xl border border-line px-3" value={row.id} onChange={(event) => update(index, { id: event.target.value })} />
          </label>
          <label className="text-sm font-semibold">
            שם שירות
            <input className="mt-1 min-h-11 w-full rounded-xl border border-line px-3" value={row.name} onChange={(event) => update(index, { name: event.target.value })} />
          </label>
          <label className="text-sm font-semibold md:col-span-2">
            תיאור
            <textarea className="mt-1 w-full rounded-xl border border-line px-3 py-2" rows={2} value={row.description} onChange={(event) => update(index, { description: event.target.value })} />
          </label>
          <label className="text-sm font-semibold">
            משך בדקות
            <input type="number" min={10} max={240} step={10} className="mt-1 min-h-11 w-full rounded-xl border border-line px-3" value={row.durationMin} onChange={(event) => update(index, { durationMin: Number(event.target.value) })} />
          </label>
          <label className="text-sm font-semibold">
            מחיר
            <input className="mt-1 min-h-11 w-full rounded-xl border border-line px-3" value={row.priceLabel} onChange={(event) => update(index, { priceLabel: event.target.value })} />
          </label>
          <label className="text-sm font-semibold">
            הערכת מחיר בשקלים
            <input type="number" min={0} className="mt-1 min-h-11 w-full rounded-xl border border-line px-3" value={row.priceEstimate ?? ""} onChange={(event) => update(index, { priceEstimate: event.target.value === "" ? null : Number(event.target.value) })} />
          </label>
          <label className="text-sm font-semibold">
            סדר
            <input type="number" className="mt-1 min-h-11 w-full rounded-xl border border-line px-3" value={row.sortOrder} onChange={(event) => update(index, { sortOrder: Number(event.target.value) })} />
          </label>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={row.active} onChange={(event) => update(index, { active: event.target.checked })} />
            מוצג ללקוחות
          </label>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={row.bookable} onChange={(event) => update(index, { bookable: event.target.checked })} />
            תופס שעה ביומן
          </label>
        </div>
      ))}
      <button
        type="button"
        className="text-sm font-semibold underline"
        onClick={() =>
          setRows((current) => [
            ...current,
            { id: `service-${current.length + 1}`, name: "", description: "", durationMin: 20, priceLabel: "", priceEstimate: null, bookable: true, active: true, sortOrder: current.length + 1 },
          ])
        }
      >
        שירות חדש
      </button>
      <div>
        <button className="min-h-11 rounded-xl bg-ink px-4 text-sm font-semibold text-cream" type="submit">
          שמירת שירותים
        </button>
        {saved && <p className="mt-2 text-sm text-sage-deep">השירותים נשמרו</p>}
      </div>
    </form>
  );
}

const TIMES = Array.from({ length: 48 }, (_, index) => index * 30);

export function HoursEditor({ initial }: { initial: HoursDraft[] }) {
  const [rows, setRows] = useState(initial);
  const [saved, setSaved] = useState(false);
  function update(weekday: number, patch: Partial<HoursDraft>) {
    setRows((current) => current.map((row) => (row.weekday === weekday ? { ...row, ...patch } : row)));
    setSaved(false);
  }
  return (
    <form
      className="space-y-3"
      onSubmit={async (event) => {
        event.preventDefault();
        await saveHours(rows);
        setSaved(true);
      }}
    >
      {rows.map((row) => (
        <div key={row.weekday} className="grid gap-2 rounded-card border border-line bg-paper p-3 md:grid-cols-6 md:items-end">
          <p className="font-semibold">{WEEKDAYS[row.weekday]}</p>
          <label className="text-sm font-semibold">
            פתוח
            <input type="checkbox" className="ms-2" checked={row.isOpen} onChange={(event) => update(row.weekday, { isOpen: event.target.checked })} />
          </label>
          <TimeSelect label="פתיחה" value={row.startMin} onChange={(startMin) => update(row.weekday, { startMin })} />
          <TimeSelect label="סגירה" value={row.endMin} onChange={(endMin) => update(row.weekday, { endMin })} />
          <label className="text-sm font-semibold">
            הפסקה
            <input type="checkbox" className="ms-2" checked={row.breakOn} onChange={(event) => update(row.weekday, { breakOn: event.target.checked })} />
          </label>
          <div className="grid grid-cols-2 gap-2 md:col-span-2">
            <TimeSelect label="מתחילה" value={row.breakStartMin} onChange={(breakStartMin) => update(row.weekday, { breakStartMin })} />
            <TimeSelect label="נגמרת" value={row.breakEndMin} onChange={(breakEndMin) => update(row.weekday, { breakEndMin })} />
          </div>
        </div>
      ))}
      <button className="min-h-11 rounded-xl bg-ink px-4 text-sm font-semibold text-cream" type="submit">
        שמירת שעות
      </button>
      {saved && <p className="text-sm text-sage-deep">שעות הפעילות נשמרו</p>}
    </form>
  );
}

function TimeSelect({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  const options = TIMES.includes(value) ? TIMES : [...TIMES, value].sort((a, b) => a - b);
  return (
    <label className="text-sm font-semibold">
      {label}
      <select className="mt-1 min-h-11 w-full rounded-xl border border-line bg-paper px-2" value={value} onChange={(event) => onChange(Number(event.target.value))}>
        {options.map((minutes) => (
          <option key={minutes} value={minutes}>
            {minutesLabel(minutes)}
          </option>
        ))}
      </select>
    </label>
  );
}
