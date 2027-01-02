import { describe, expect, it } from "vitest";
import { findRatingConflict, isRatingDeviceId } from "@/lib/note-ratings";

const row = (device_id: string, member_id: string | null, stars = 4) => ({ device_id, member_id, stars });

describe("banknote rating limits", () => {
  it("blocks a second rating from the same device", () => {
    expect(findRatingConflict([row("device-a", null)], "device-a", null)).toEqual({ reason: "device", stars: 4 });
  });

  it("blocks a member even when they use another device", () => {
    expect(findRatingConflict([row("device-a", "member-1")], "device-b", "member-1")).toEqual({ reason: "member", stars: 4 });
  });

  it("allows a different visitor and a different member", () => {
    expect(findRatingConflict([row("device-a", "member-1")], "device-b", "member-2")).toBeNull();
  });

  it("accepts only a persisted UUID-shaped device id", () => {
    expect(isRatingDeviceId("11111111-1111-4111-8111-111111111111")).toBe(true);
    expect(isRatingDeviceId("member-1")).toBe(false);
  });
});
