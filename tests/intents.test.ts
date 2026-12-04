import { describe, expect, it } from "vitest";
import { matchIntent } from "@/lib/intents";

describe("whatsapp auto-reply intents", () => {
  it("recognizes hours, address, prices, booking and cancellation", () => {
    expect(matchIntent("מה שעות הפתיחה?")).toBe("hours");
    expect(matchIntent("מתי אתם פתוחים היום")).toBe("hours");
    expect(matchIntent("איפה אתם נמצאים ואיך נכנסים?")).toBe("address");
    expect(matchIntent("אפשר וויז?")).toBe("address");
    expect(matchIntent("כמה עולה תספורת גבר")).toBe("prices");
    expect(matchIntent("יש מחירון?")).toBe("prices");
    expect(matchIntent("אני רוצה לקבוע תור")).toBe("book");
    expect(matchIntent("אפשר תור לילד")).toBe("book");
    expect(matchIntent("אני רוצה לבטל את התור")).toBe("cancel");
    expect(matchIntent("ביטול תור בבקשה")).toBe("cancel");
  });

  it("sends anything else to the inbox", () => {
    expect(matchIntent("שלום")).toBe("unknown");
    expect(matchIntent("יש חניה ליד הבית?")).toBe("unknown");
    expect(matchIntent("אפשר להגיע עם עגלה?")).toBe("unknown");
    expect(matchIntent("תתקשרו אליי בטלפון")).toBe("unknown");
    expect(matchIntent("")).toBe("unknown");
  });

  it("prefers cancellation and prices over a generic booking word", () => {
    expect(matchIntent("אפשר לבטל תור שקבעתי?")).toBe("cancel");
    expect(matchIntent("כמה עולה לקבוע תור לזקן")).toBe("prices");
  });
});
