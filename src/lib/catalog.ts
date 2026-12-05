import type { PrismaClient } from "@prisma/client";
import type { DayHours } from "@/lib/slots";

export type CatalogService = {
  id: string;
  name: string;
  description: string;
  durationMin: number;
  priceLabel: string;
  priceEstimate: number | null;
  bookable: boolean;
  sortOrder: number;
};

export const CANONICAL_SERVICES: CatalogService[] = [
  {
    id: "mens",
    name: "תספורת גבר",
    description: "Skin Fade, Taper, Mullet, French Crop, Buzz Cut ועבודת מספריים מדויקת",
    durationMin: 20,
    priceLabel: "₪90",
    priceEstimate: 90,
    bookable: true,
    sortOrder: 1,
  },
  {
    id: "scissors",
    name: "תספורת מספריים",
    description: "תספורת מלאה בעבודת מספריים מדויקת",
    durationMin: 30,
    priceLabel: "₪120",
    priceEstimate: 120,
    bookable: true,
    sortOrder: 2,
  },
  {
    id: "mens-beard",
    name: "תספורת וזקן",
    description: "תספורת מלאה בשילוב עיצוב, דירוג, קווי מתאר וטיפוח זקן",
    durationMin: 30,
    priceLabel: "₪120–130",
    priceEstimate: 120,
    bookable: true,
    sortOrder: 3,
  },
  {
    id: "scissors-beard",
    name: "תספורת מספריים וזקן",
    description: "תספורת מלאה בעבודת מספריים מדויקת בשילוב עיצוב וטיפוח זקן",
    durationMin: 40,
    priceLabel: "₪150",
    priceEstimate: 150,
    bookable: true,
    sortOrder: 4,
  },
  {
    id: "beard",
    name: "זקן",
    description: "עיצוב, סידור, קווי מתאר נקיים וטיפוח זקן",
    durationMin: 20,
    priceLabel: "₪45–60",
    priceEstimate: 45,
    bookable: true,
    sortOrder: 5,
  },
  {
    id: "kids",
    name: "תספורת ילד עד גיל 10",
    description: "אווירה רגועה וסבלנית אחד-על-אחד, גם לילדים שחוששים מתספורת",
    durationMin: 20,
    priceLabel: "₪80",
    priceEstimate: 80,
    bookable: true,
    sortOrder: 6,
  },
  {
    id: "home",
    name: "אפשרות לביקור בית",
    description:
      "תספורת בבית הלקוח באזור פתח תקווה וסירקין — בתיאום אישי, בלי לתפוס שעה בסטודיו",
    durationMin: 60,
    priceLabel: "בתיאום אישי",
    priceEstimate: null,
    bookable: false,
    sortOrder: 7,
  },
  {
    id: "online",
    name: "תיאום אונליין",
    description:
      "לא מצאתם שעה מתאימה, או שצריך משהו מיוחד. שולחים לחייקו ב-WhatsApp והוא חוזר עם שעה. הכיסא לא נתפס עד שסוגרים.",
    durationMin: 20,
    priceLabel: "בתיאום",
    priceEstimate: null,
    bookable: false,
    sortOrder: 8,
  },
];

export const DEFAULT_HOURS: Array<DayHours & { weekday: number }> = [0, 1, 2, 3, 4, 5, 6].map(
  (weekday) => {
    if (weekday === 6) {
      return {
        weekday,
        isOpen: false,
        startMin: 480,
        endMin: 780,
        breakOn: false,
        breakStartMin: 780,
        breakEndMin: 900,
      };
    }
    if (weekday === 5) {
      return {
        weekday,
        isOpen: true,
        startMin: 480,
        endMin: 780,
        breakOn: false,
        breakStartMin: 780,
        breakEndMin: 900,
      };
    }
    return {
      weekday,
      isOpen: true,
      startMin: 480,
      endMin: 1140,
      breakOn: true,
      breakStartMin: 780,
      breakEndMin: 900,
    };
  },
);

type Db = Pick<PrismaClient, "service" | "workingHours" | "setting">;

let ready = false;

export async function ensureCatalog(db: Db) {
  if (ready) return;
  const count = await db.service.count();
  if (count === 0) {
    for (const service of CANONICAL_SERVICES) {
      await db.service.create({ data: { ...service, active: true } });
    }
  }
  const hours = await db.workingHours.count();
  if (hours === 0) {
    for (const row of DEFAULT_HOURS) {
      await db.workingHours.create({ data: row });
    }
  }
  const weeks = await db.setting.findUnique({ where: { key: "missYouWeeks" } });
  if (!weeks) await db.setting.create({ data: { key: "missYouWeeks", value: "8" } });
  ready = true;
}

export function resetCatalogCache() {
  ready = false;
}
