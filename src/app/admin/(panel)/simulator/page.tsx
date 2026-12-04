import { Simulator } from "@/components/admin/simulator";

export default function SimulatorPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-3xl">סימולטור וואטסאפ</h1>
        <p className="text-sm text-ink/70">
          שולחים הודעה מדומה בלי Meta. שעות, כתובת, מחירים, קביעת תור וביטול נענים אוטומטית. כל השאר מחכה בתיבת ההודעות.
        </p>
      </div>
      <Simulator />
    </div>
  );
}
