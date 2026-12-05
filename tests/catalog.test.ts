import { describe, expect, it } from "vitest";
import { CANONICAL_SERVICES } from "@/lib/catalog";

describe("canonical services", () => {
  it("places the scissor haircut after a men's haircut and keeps it bookable", () => {
    const names = CANONICAL_SERVICES.map((service) => service.name);
    const scissors = CANONICAL_SERVICES.find((service) => service.id === "scissors");
    expect(names.indexOf("תספורת מספריים")).toBe(names.indexOf("תספורת גבר") + 1);
    expect(scissors).toMatchObject({
      name: "תספורת מספריים",
      priceLabel: "₪120",
      priceEstimate: 120,
      durationMin: 30,
      bookable: true,
      sortOrder: 2,
    });
    expect(new Set(CANONICAL_SERVICES.map((service) => service.id)).size).toBe(CANONICAL_SERVICES.length);
    expect(new Set(CANONICAL_SERVICES.map((service) => service.sortOrder)).size).toBe(CANONICAL_SERVICES.length);
  });
});
