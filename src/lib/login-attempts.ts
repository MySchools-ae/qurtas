/** Sign-in outcomes and the admin-only reasons behind them. Passwords are never part of this module. */
export const LOGIN_FAILURE_REASONS = [
  "unregistered_email",
  "unregistered_member_no",
  "wrong_password",
  "unconfirmed",
  "disabled",
] as const;
export type LoginFailureReason = (typeof LOGIN_FAILURE_REASONS)[number];
/** What the visitor is told: never whether the account exists or which field was wrong. */
export type LoginOutcome = "invalid" | "unconfirmed" | "disabled";
export type LoginMethod = "email" | "member_no";

export const RESEND_WAIT_SECONDS = 60;

/** Maps an Auth error to the visitor-facing outcome; anything unknown stays the generic answer. */
export function loginOutcome(
  error: { code?: string | undefined; message?: string | undefined } | null | undefined,
): LoginOutcome {
  const text = `${error?.code ?? ""} ${error?.message ?? ""}`.toLowerCase();
  if (/email_not_confirmed|email not confirmed/.test(text)) return "unconfirmed";
  if (/user_banned|user is banned/.test(text)) return "disabled";
  return "invalid";
}

export function publicOutcome(reason: LoginFailureReason): LoginOutcome {
  return reason === "unconfirmed" || reason === "disabled" ? reason : "invalid";
}

export const LOGIN_MESSAGES: Record<LoginOutcome, { ar: string; en: string }> = {
  unconfirmed: {
    ar: "يجب تأكيد البريد الإلكتروني المسجل للتمكن من الدخول إلى حسابك",
    en: "You must confirm your registered email address to sign in to your account",
  },
  invalid: {
    ar: "تعذر إتمام الطلب، تحقق من البيانات المدخلة",
    en: "The request could not be completed. Please check the details you entered",
  },
  disabled: {
    ar: "هذا الحساب معطّل حالياً. يرجى مراسلة إدارة قرطاس لإعادة تفعيله",
    en: "This account is currently disabled. Please contact Qurtas administration to reactivate it",
  },
};

export const LOGIN_REASON_LABELS: Record<LoginFailureReason, { ar: string; en: string }> = {
  unregistered_email: { ar: "بريد إلكتروني غير مسجل", en: "Unregistered email" },
  unregistered_member_no: { ar: "رقم عضوية غير مسجل", en: "Unregistered membership no." },
  wrong_password: { ar: "خطأ في رمز المرور", en: "Wrong password" },
  unconfirmed: { ar: "البريد غير مؤكد", en: "Email not confirmed" },
  disabled: { ar: "حساب معطّل", en: "Disabled account" },
};

export function isLoginFailureReason(value: string): value is LoginFailureReason {
  return (LOGIN_FAILURE_REASONS as readonly string[]).includes(value);
}

/** Escapes LIKE wildcards so a typed identifier only ever matches itself. */
export function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/**
 * The stored reason is decided on the server: a claim of "unconfirmed" or "disabled" is kept only
 * when the account really is in that state, so the log cannot be filled with invented states.
 */
export function resolveFailureReason(
  method: LoginMethod,
  claimed: LoginOutcome,
  account: { confirmed: boolean; disabled: boolean } | null,
): LoginFailureReason {
  if (!account) return method === "email" ? "unregistered_email" : "unregistered_member_no";
  if (claimed === "disabled" && account.disabled) return "disabled";
  if (claimed === "unconfirmed" && !account.confirmed) return "unconfirmed";
  return "wrong_password";
}
