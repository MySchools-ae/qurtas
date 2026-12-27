import { describe, expect, it } from "vitest";
import {
  LOGIN_MESSAGES,
  escapeLike,
  loginOutcome,
  publicOutcome,
  resolveFailureReason,
} from "@/lib/login-attempts";

describe("sign-in failure messages", () => {
  it("tells an unconfirmed member to confirm the registered email, in both languages", () => {
    expect(loginOutcome({ code: "email_not_confirmed", message: "Email not confirmed" })).toBe(
      "unconfirmed",
    );
    expect(LOGIN_MESSAGES.unconfirmed.ar).toBe(
      "يجب تأكيد البريد الإلكتروني المسجل للتمكن من الدخول إلى حسابك",
    );
    expect(LOGIN_MESSAGES.unconfirmed.en).toMatch(/confirm your registered email/i);
  });
  it("gives one generic message for an unregistered identifier and a wrong password", () => {
    expect(
      loginOutcome({ code: "invalid_credentials", message: "Invalid login credentials" }),
    ).toBe("invalid");
    expect(loginOutcome(null)).toBe("invalid");
    expect(publicOutcome("unregistered_email")).toBe("invalid");
    expect(publicOutcome("unregistered_member_no")).toBe("invalid");
    expect(publicOutcome("wrong_password")).toBe("invalid");
    expect(LOGIN_MESSAGES.invalid.ar).toBe("تعذر إتمام الطلب، تحقق من البيانات المدخلة");
  });
  it("separates a disabled account from wrong details", () => {
    expect(loginOutcome({ code: "user_banned", message: "User is banned" })).toBe("disabled");
    expect(publicOutcome("disabled")).toBe("disabled");
  });
});

describe("reason stored for the administrator", () => {
  it("names the unregistered identifier by sign-in method", () => {
    expect(resolveFailureReason("email", "invalid", null)).toBe("unregistered_email");
    expect(resolveFailureReason("member_no", "invalid", null)).toBe("unregistered_member_no");
    expect(resolveFailureReason("email", "unconfirmed", null)).toBe("unregistered_email");
  });
  it("records a wrong password for a registered account", () => {
    expect(resolveFailureReason("email", "invalid", { confirmed: true, disabled: false })).toBe(
      "wrong_password",
    );
  });
  it("keeps unconfirmed and disabled only when the account really is in that state", () => {
    expect(
      resolveFailureReason("email", "unconfirmed", { confirmed: false, disabled: false }),
    ).toBe("unconfirmed");
    expect(resolveFailureReason("email", "unconfirmed", { confirmed: true, disabled: false })).toBe(
      "wrong_password",
    );
    expect(resolveFailureReason("member_no", "disabled", { confirmed: true, disabled: true })).toBe(
      "disabled",
    );
    expect(
      resolveFailureReason("member_no", "disabled", { confirmed: true, disabled: false }),
    ).toBe("wrong_password");
  });
  it("matches a typed identifier literally", () => {
    expect(escapeLike("a_b%c\\d")).toBe("a\\_b\\%c\\\\d");
  });
});
