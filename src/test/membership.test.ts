import { describe, expect, it } from "vitest";
import {
  activityStatus,
  adminMemberSort,
  canChangeAccountAccess,
  inviteRedirectUrl,
  memberStatus,
  levelForSpend,
  listingBenefitText,
  pointsRate,
  spendProgress,
  timeUpgradeDate,
  type Tier,
} from "@/lib/membership";
import { memberRequestLine } from "@/components/souq/cart";

const tier = (
  level: number,
  spend: number | null,
  years: [number | null, number | null],
  fee: number,
  free: number,
  rates: [number, number, number],
  min = 0,
): Tier => ({
  level,
  code: level === 9 ? "8+" : String(level),
  color: "gray",
  name_ar: `م${level}`,
  name_en: `L${level}`,
  spend_threshold: spend,
  years_with_purchases: years[0],
  years_without_purchases: years[1],
  listing_fee_percent: fee,
  free_listings: free,
  points_rate_year1: rates[0],
  points_rate_year2: rates[1],
  points_rate_later: rates[2],
  points_min_order: min,
});
// The owner's membership table.
const tiers: Tier[] = [
  tier(1, 1000, [3, 5], 10, 0, [0.5, 0.5, 0.5], 500),
  tier(2, 2000, [2, 3], 5, 0, [1, 1.5, 1.5]),
  tier(3, 3500, [2, 2], 2.5, 0, [2, 2, 2]),
  tier(4, 5000, [2, 2], 2, 0, [2.5, 2.5, 2.5]),
  tier(5, 8000, [2, 2], 2, 20, [3, 3, 3]),
  tier(6, 10000, [2, 2], 2, 50, [3.5, 3.5, 3.5]),
  tier(7, 20000, [2, 2], 2, 70, [4, 4, 4]),
  tier(8, 50000, [5, 5], 2, 150, [4, 4.5, 5]),
  tier(9, null, [null, null], 0, 250, [5, 5, 5]),
];
const at = (level: number) => tiers[level - 1]!;
const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

describe("exceptional upgrade by purchases", () => {
  it("upgrades only once purchases exceed the tier threshold", () => {
    expect(levelForSpend(tiers, 1, 1000)).toBe(1);
    expect(levelForSpend(tiers, 1, 1000.01)).toBe(2);
    expect(levelForSpend(tiers, 2, 1400)).toBe(2);
  });
  it("climbs several tiers at once and stops at 8+", () => {
    expect(levelForSpend(tiers, 1, 6000)).toBe(5);
    expect(levelForSpend(tiers, 7, 20001)).toBe(8);
    expect(levelForSpend(tiers, 1, 999999)).toBe(9);
  });
  it("reports the amount left to the next tier", () => {
    expect(spendProgress(at(2), 1400)).toEqual({ target: 2000, remaining: 600, percent: 70 });
    expect(spendProgress(at(9), 1400)).toBeNull();
  });
});

describe("Q-Points rate", () => {
  const since = day("2026-03-01");
  it("gives nothing before 1 January 2026", () => {
    expect(pointsRate(at(3), day("2025-01-01"), day("2025-12-31"), 900)).toBe(0);
  });
  it("gives tier 1 its 0.5% only above 500 dirhams", () => {
    expect(pointsRate(at(1), since, day("2026-04-01"), 500)).toBe(0);
    expect(pointsRate(at(1), since, day("2026-04-01"), 501)).toBe(0.5);
  });
  it("raises tier 2 from 1% to 1.5% after the first year", () => {
    expect(pointsRate(at(2), since, day("2026-06-01"), 100)).toBe(1);
    expect(pointsRate(at(2), since, day("2027-03-02"), 100)).toBe(1.5);
  });
  it("steps tier 8 through 4%, 4.5% and 5%", () => {
    expect(pointsRate(at(8), since, day("2026-09-01"), 100)).toBe(4);
    expect(pointsRate(at(8), since, day("2027-09-01"), 100)).toBe(4.5);
    expect(pointsRate(at(8), since, day("2028-09-01"), 100)).toBe(5);
  });
});

describe("time-based upgrade", () => {
  it("takes 3 years with purchases and 5 without on tier 1", () => {
    expect(timeUpgradeDate(at(1), day("2026-01-10"), true)).toEqual(day("2029-01-10"));
    expect(timeUpgradeDate(at(1), day("2026-01-10"), false)).toEqual(day("2031-01-10"));
  });
  it("takes 2 or 3 years on tier 2, 5 years on tier 8, none on 8+", () => {
    expect(timeUpgradeDate(at(2), day("2026-01-10"), true)).toEqual(day("2028-01-10"));
    expect(timeUpgradeDate(at(2), day("2026-01-10"), false)).toEqual(day("2029-01-10"));
    expect(timeUpgradeDate(at(8), day("2026-01-10"), true)).toEqual(day("2031-01-10"));
    expect(timeUpgradeDate(at(9), day("2026-01-10"), true)).toBeNull();
  });
});

describe("inactivity policy", () => {
  const from = day("2026-01-01");
  it("warns from day 335 and counts down to day 365", () => {
    expect(activityStatus(3, from, new Date(from.getTime() + 334 * 86400000)).state).toBe("active");
    expect(activityStatus(3, from, new Date(from.getTime() + 335 * 86400000))).toEqual({
      idleDays: 335,
      daysLeft: 30,
      state: "warning",
    });
  });
  it("never steps tier 1 down", () => {
    expect(activityStatus(1, from, new Date(from.getTime() + 400 * 86400000)).state).toBe("safe");
  });
});

describe("member benefits and requests", () => {
  it("describes the listing benefit of each kind of tier", () => {
    expect(listingBenefitText(at(1), "en")).toBe("10% listing fee");
    expect(listingBenefitText(at(5), "en")).toBe("First 20 items free, then 2%");
    expect(listingBenefitText(at(9), "en")).toBe("Free listing for up to 250 items a year");
  });
  it("adds the membership number and tier to the purchase request", () => {
    const member = { no: "9715001", code: "2", nameAr: "الزرقاء", nameEn: "Blue" };
    expect(memberRequestLine(member, "ar")).toBe("رقم العضوية: 9715001 (المستوى 2 · الزرقاء)");
    expect(memberRequestLine(member, "en")).toBe("Membership no.: 9715001 (Level 2 · Blue)");
  });
});

describe("member table sorting", () => {
  it("accepts coupon totals and other known columns, and falls back to newest members", () => {
    expect(adminMemberSort("coupon_total")).toBe("coupon_total");
    expect(adminMemberSort("total_spend")).toBe("total_spend");
    expect(adminMemberSort("unknown")).toBe("joined_at");
    expect(adminMemberSort(undefined)).toBe("joined_at");
  });
});

describe("member status in the admin table", () => {
  it("shows a disabled account as disabled even after it was seen", () => {
    expect(memberStatus({ archived_at: "2026-01-01T00:00:00Z", last_seen_at: "2025-01-01T00:00:00Z" })).toBe("disabled");
    expect(memberStatus({ archived_at: null, disabled_at: "2026-12-16T00:00:00Z", last_seen_at: "2026-12-16T00:00:00Z" })).toBe("disabled");
  });
  it("shows an account as active, and an unopened invitation as pending", () => {
    expect(memberStatus({ archived_at: null, last_seen_at: null })).toBe("active");
    expect(memberStatus({ archived_at: null, invited_at: "2026-12-16T00:00:00Z", last_seen_at: null })).toBe("invited");
    expect(memberStatus({ archived_at: null, invited_at: "2026-12-16T00:00:00Z", last_seen_at: "2026-12-17T00:00:00Z" })).toBe("active");
  });
  it("lets an administrator manage another account but never lock out or delete their own", () => {
    expect(canChangeAccountAccess("admin-1", "member-2")).toBe(true);
    expect(canChangeAccountAccess("admin-1", "admin-1")).toBe(false);
  });
});

describe("invitation link", () => {
  it("opens the live site when sent from a preview or local address", () => {
    expect(inviteRedirectUrl("https://id-preview--abc.lovable.app")).toBe("https://qurtas.lovable.app/reset-password");
    expect(inviteRedirectUrl("http://localhost:8080")).toBe("https://qurtas.lovable.app/reset-password");
    expect(inviteRedirectUrl("https://qurtas.net")).toBe("https://qurtas.net/reset-password");
  });
});

import { hasPhone, memberNoCandidates, memberNoFor, memberNoPrefix } from "@/lib/dial-codes";
import { endsWithBrowser } from "@/lib/remember";

describe("membership number from country code and phone", () => {
  it("joins the country code with the last four phone digits", () => {
    expect(memberNoFor("974", "056432879", new Set())).toBe("9742879");
  });
  it("adds a zero after a two-digit country code", () => {
    expect(memberNoPrefix("20")).toBe("200");
    expect(memberNoFor("20", "1001234567", new Set())).toBe("2004567");
  });
  it("on a taken number leaves the last digit and uses digits 3 to 6 of a seven-digit phone", () => {
    expect(memberNoCandidates("971", "1234567").slice(0, 2)).toEqual(["9714567", "9713456"]);
    expect(memberNoFor("971", "1234567", new Set(["9714567"]))).toBe("9713456");
    expect(memberNoFor("971", "1234567", new Set(["9714567", "9713456"]))).toBe("9712345");
  });
});

describe("account approval and remember me", () => {
  it("keeps a self-registered account pending until an administrator approves it", () => {
    expect(memberStatus({ archived_at: null, approved_at: null, last_seen_at: "2026-12-16T00:00:00Z" })).toBe("pending");
    expect(memberStatus({ archived_at: null, approved_at: "2026-12-16T00:00:00Z" })).toBe("active");
  });
  it("ends the session after the browser closed only when remember me was off", () => {
    expect(endsWithBrowser("0", false)).toBe(true);
    expect(endsWithBrowser("0", true)).toBe(false);
    expect(endsWithBrowser("1", false)).toBe(false);
    expect(endsWithBrowser(null, false)).toBe(false);
  });
});

describe("mandatory phone number", () => {
  it("rejects a missing phone and accepts a real one", () => {
    expect(hasPhone("")).toBe(false);
    expect(hasPhone("  -  ")).toBe(false);
    expect(hasPhone("+974 5643 2879")).toBe(true);
  });
});

import { checkoutTotals, couponDiscount, couponForfeit, couponShortfall, deductionLines, sortCouponsByExpiry } from "@/lib/checkout";

describe("cart deductions: coupon, Q-Points and Q-Account", () => {
  const none = { coupon: null, points: 0, wallet: 0, pointsBalance: 0, walletBalance: 0 };
  it("keeps the remainder in the Q-Account: a 35 dirham purchase from an 80 dirham balance leaves 45", () => {
    const r = checkoutTotals({ ...none, subtotal: 35, wallet: 80, walletBalance: 80 });
    expect(r.walletUsed).toBe(35);
    expect(r.walletLeft).toBe(45);
    expect(r.net).toBe(0);
  });
  it("lets the member use part or all of the Q-Points, one point for one dirham", () => {
    expect(checkoutTotals({ ...none, subtotal: 100, points: 30, pointsBalance: 50 })).toMatchObject({ pointsUsed: 30, pointsLeft: 20, net: 70 });
    expect(checkoutTotals({ ...none, subtotal: 100, points: 999, pointsBalance: 50 })).toMatchObject({ pointsUsed: 50, pointsLeft: 0, net: 50 });
  });
  it("applies the coupon first and never deducts more than the order", () => {
    expect(couponDiscount({ discount_type: "percent", value: 10 }, 200)).toBe(20);
    expect(couponDiscount({ discount_type: "amount", value: 500 }, 200)).toBe(200);
    const r = checkoutTotals({ subtotal: 200, coupon: { discount_type: "percent", value: 10 }, points: 100, wallet: 500, pointsBalance: 100, walletBalance: 500 });
    expect(r).toMatchObject({ discount: 20, pointsUsed: 100, walletUsed: 80, net: 0, walletLeft: 420 });
  });
  it("single-use amount coupon above the cart deducts only the cart and loses the remainder", () => {
    const once = { discount_type: "amount", value: 55, usage_rule: "once" } as const;
    expect(couponDiscount(once, 22.75)).toBe(22.75);
    expect(couponForfeit(once, 22.75)).toBe(32.25);
    expect(couponShortfall(once, 22.75)).toBe(0);
    expect(couponForfeit(once, 60)).toBe(0);
  });
  it("blocks a no-excess amount coupon until the cart is worth at least the coupon", () => {
    const strict = { discount_type: "amount", value: 55, usage_rule: "no_excess" } as const;
    expect(couponShortfall(strict, 22.75)).toBe(32.25);
    expect(couponDiscount(strict, 22.75)).toBe(0);
    expect(couponForfeit(strict, 22.75)).toBe(0);
    expect(couponShortfall(strict, 55)).toBe(0);
    expect(couponDiscount(strict, 55)).toBe(55);
    expect(couponDiscount(strict, 80)).toBe(55);
    expect(couponShortfall({ discount_type: "percent", value: 50, usage_rule: "no_excess" }, 10)).toBe(0);
  });
  it("puts the soonest-expiring coupon first and leaves coupons without an expiry last", () => {
    const coupons = [
      { code: "NO-EXPIRY", expires_on: null },
      { code: "LATER", expires_on: "2027-02-01" },
      { code: "SOON", expires_on: "2027-01-01" },
      { code: "SAME-DAY", expires_on: "2027-01-01" },
    ];
    expect(sortCouponsByExpiry(coupons).map((coupon) => coupon.code)).toEqual(["SOON", "SAME-DAY", "LATER", "NO-EXPIRY"]);
    expect(coupons.map((coupon) => coupon.code)).toEqual(["NO-EXPIRY", "LATER", "SOON", "SAME-DAY"]);
  });
  it("lists each deduction and the net amount in the WhatsApp request", () => {
    const lines = deductionLines(
      { ref: "QO-000007", coupon_code: "EID10", coupon_discount: 20, points_used: 100, wallet_used: 0, net_due: 80 },
      (n) => `${n} AED`,
      "ar",
    );
    expect(lines).toEqual(["رقم الطلب: QO-000007", "كوبون EID10: -20 AED", "مكافآت Q-Points: -100 AED", "الصافي المطلوب: 80 AED"]);
  });
});

import { ORDER_HOLD_HOURS, orderExpiresAt, orderIsStale, orderState } from "@/lib/checkout";

describe("purchase request hold", () => {
  const created_at = "2026-12-29T09:00:00.000Z";
  it("cancels an unconfirmed request automatically after 14 hours", () => {
    expect(ORDER_HOLD_HOURS).toBe(14);
    expect(orderExpiresAt(created_at).toISOString()).toBe("2026-12-29T23:00:00.000Z");
    const pending = { status: "requested", confirmed_at: null, created_at };
    expect(orderIsStale(pending, new Date("2026-12-29T22:59:59.000Z"))).toBe(false);
    expect(orderIsStale(pending, new Date("2026-12-29T23:00:00.000Z"))).toBe(true);
  });
  it("keeps a confirmed sale and never revives a cancelled one", () => {
    const later = new Date("2026-12-31T00:00:00.000Z");
    const confirmed = { status: "requested", confirmed_at: "2026-12-29T10:00:00.000Z", created_at };
    expect(orderState(confirmed)).toBe("completed");
    expect(orderIsStale(confirmed, later)).toBe(false);
    const cancelled = { status: "cancelled", confirmed_at: "2026-12-29T10:00:00.000Z", created_at };
    expect(orderState(cancelled)).toBe("cancelled");
    expect(orderIsStale(cancelled, later)).toBe(false);
  });
});
