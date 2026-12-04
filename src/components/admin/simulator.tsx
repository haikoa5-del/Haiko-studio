"use client";

import { useState } from "react";
import { simulateIncomingAction } from "@/app/admin/(panel)/actions";

const SAMPLES = ["מה שעות הפתיחה?", "איפה אתם ואיך נכנסים?", "כמה עולה תספורת?", "אני רוצה לקבוע תור", "אני רוצה לבטל את התור", "יש חניה ברחוב?"];

export function Simulator() {
  const [phone, setPhone] = useState("0521111111");
  const [text, setText] = useState("מה שעות הפתיחה?");
  const [reply, setReply] = useState("");
  const [intent, setIntent] = useState("");
  const [error, setError] = useState("");

  async function send(value = text) {
    setError("");
    const result = await simulateIncomingAction(phone, value);
    setIntent(result.intent);
    setReply(result.reply || "אין מענה אוטומטי. ההודעה נכנסה לתיבת ההודעות.");
    if (result.error) setError(result.error);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {SAMPLES.map((sample) => (
          <button key={sample} type="button" className="min-h-11 rounded-xl border border-line bg-paper px-3 text-sm" onClick={() => { setText(sample); void send(sample); }}>
            {sample}
          </button>
        ))}
      </div>
      <label className="block text-sm font-semibold">
        מספר שולח
        <input dir="ltr" className="mt-1 min-h-11 w-full rounded-xl border border-line bg-paper px-3 text-left" value={phone} onChange={(event) => setPhone(event.target.value)} />
      </label>
      <label className="block text-sm font-semibold">
        הודעה נכנסת
        <textarea className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2" rows={3} value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <button type="button" className="min-h-11 rounded-xl bg-ink px-4 text-sm font-semibold text-cream" onClick={() => void send()}>
        שליחה כאילו מוואטסאפ
      </button>
      {error && <p className="text-sm text-wood">{error}</p>}
      {(reply || intent) && (
        <div className="rounded-card border border-sage/30 bg-sage/10 p-4 text-sm">
          <p className="text-xs font-semibold text-sage-deep">כוונה: {intentLabel(intent)}</p>
          <p className="mt-2 whitespace-pre-wrap">{reply}</p>
        </div>
      )}
    </div>
  );
}

function intentLabel(intent: string) {
  if (intent === "hours") return "שעות";
  if (intent === "address") return "כתובת";
  if (intent === "prices") return "מחירים";
  if (intent === "book") return "קביעת תור";
  if (intent === "cancel") return "ביטול";
  return "לא זוהתה — עבר לתיבה";
}
