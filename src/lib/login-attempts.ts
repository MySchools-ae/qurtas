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

/** Why a confirmation link opened from an email did not confirm the address. */
export type ConfirmationLinkProblem = "expired" | "failed";

/**
 * The sign-in service returns a refused confirmation link to the site with the error in the URL
 * fragment (or the query). A link is refused once it expires, is used, or a newer one is sent.
 */
export function confirmationLinkProblem(hash: string, search = ""): ConfirmationLinkProblem | null {
  const fragment = new URLSearchParams(hash.replace(/^#/, ""));
  const query = new URLSearchParams(search.replace(/^\?/, ""));
  const read = (key: string) => fragment.get(key) ?? query.get(key) ?? "";
  const code = read("error_code"),
    error = read("error"),
    description = read("error_description");
  if (!code && !error) return null;
  return code === "otp_expired" || /expired|invalid/i.test(description) ? "expired" : "failed";
}

export const CONFIRMATION_LINK_MESSAGES: Record<ConfirmationLinkProblem, { ar: string; en: string }> = {
  expired: {
    ar: "رابط التأكيد الذي فتحته انتهت صلاحيته أو استُبدل برابط أحدث، فلم يتم تأكيد البريد. إذا وصلتك أكثر من رسالة فاستخدم أحدث رسالة فقط، أو سجّل الدخول ببريدك ورمز المرور ثم اضغط «إعادة إرسال رابط التأكيد». وإذا كنت قد أكدت بريدك من قبل فسجّل الدخول مباشرة.",
    en: "The confirmation link you opened has expired or was replaced by a newer one, so the email was not confirmed. If you received more than one message, use only the latest, or sign in with your email and password and press “Resend confirmation link”. If you already confirmed your email, simply sign in.",
  },
  failed: {
    ar: "تعذر تأكيد البريد من هذا الرابط. سجّل الدخول ببريدك ورمز المرور ثم اضغط «إعادة إرسال رابط التأكيد» لتصلك رسالة جديدة.",
    en: "The email could not be confirmed from this link. Sign in with your email and password, then press “Resend confirmation link” to receive a new message.",
  },
};

const PUBLISHED_SITE = "https://qurtas.lovable.app";

/**
 * Where a confirmation link returns the member. It always names the sign-in page explicitly, on
 * the site the request came from, or on the published site when the request does not say.
 */
export function confirmationRedirect(source: string | null | undefined): string {
  let origin = PUBLISHED_SITE;
  try {
    const url = source ? new URL(source) : null;
    if (url && (url.protocol === "https:" || url.hostname === "localhost")) origin = url.origin;
  } catch {
    // An unreadable header falls back to the published site.
  }
  return `${origin}/auth?confirmed=1`;
}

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
