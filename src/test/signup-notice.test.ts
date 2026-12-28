import { describe, expect, it } from "vitest";
import { shouldNotifyExistingAccount, signupNoticeKey } from "@/lib/signup-notice";

describe("notice for a sign-up attempt on an existing account", () => {
  it("goes only to a confirmed, working account", () => {
    expect(shouldNotifyExistingAccount({ confirmed: true, disabled: false })).toBe(true);
    expect(shouldNotifyExistingAccount({ confirmed: false, disabled: false })).toBe(false);
    expect(shouldNotifyExistingAccount({ confirmed: true, disabled: true })).toBe(false);
    expect(shouldNotifyExistingAccount(null)).toBe(false);
  });

  it("is sent at most once per account per day", () => {
    const morning = signupNoticeKey("u1", new Date("2026-12-28T06:00:00Z"));
    expect(signupNoticeKey("u1", new Date("2026-12-28T23:59:00Z"))).toBe(morning);
    expect(signupNoticeKey("u1", new Date("2026-12-29T00:01:00Z"))).not.toBe(morning);
    expect(signupNoticeKey("u2", new Date("2026-12-28T06:00:00Z"))).not.toBe(morning);
  });
});
