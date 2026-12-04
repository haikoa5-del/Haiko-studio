import { describe, expect, it } from "vitest";
import { signBookingId, verifyBookingToken } from "@/lib/sign";

describe("signed manage links", () => {
  it("round-trips a booking id and rejects tampering", async () => {
    const token = await signBookingId("ckbooking123");
    expect(await verifyBookingToken(token)).toBe("ckbooking123");
    const [body, sig] = token.split(".");
    expect(await verifyBookingToken(`${body}.${sig.slice(0, -1)}x`)).toBeNull();
    expect(await verifyBookingToken("not-a-token")).toBeNull();
  });
});
