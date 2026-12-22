import type { Lang } from "./i18n";

export type Tier = {
  level: number;
  code: string;
  color: string;
  name_ar: string;
  name_en: string;
  spend_threshold: number | null;
  years_with_purchases: number | null;
  years_without_purchases: number | null;
  listing_fee_percent: number;
  free_listings: number;
  points_rate_year1: number;
  points_rate_year2: number;
  points_rate_later: number;
  points_min_order: number;
};
export type RewardSection = { key: string; name_ar: string; name_en: string; enabled: boolean };

const DAY = 86_400_000;
/** Q-Points apply to purchases from 1 January 2026 only. */
export const POINTS_START = new Date("2026-01-01T00:00:00Z");
export const WARNING_DAYS = [335, 358] as const;
export const DOWNGRADE_DAYS = 365;
export const ARCHIVE_DAYS = 730;

export function wholeDays(from: Date, to: Date) {
  return Math.floor((to.getTime() - from.getTime()) / DAY);
}

/** Percentage of Q-Points one purchase earns; mirrors the database rule. */
export function pointsRate(tier: Tier, tierSince: Date, at: Date, amount: number): number {
  if (at < POINTS_START || amount <= 0) return 0;
  if (tier.points_min_order > 0 && amount <= tier.points_min_order) return 0;
  const elapsed = at.getTime() - tierSince.getTime();
  if (elapsed < 365 * DAY) return tier.points_rate_year1;
  if (elapsed <= 730 * DAY) return tier.points_rate_year2;
  return tier.points_rate_later;
}

/** Level reached once cumulative purchases exceed each tier's threshold. */
export function levelForSpend(tiers: readonly Tier[], level: number, total: number): number {
  let current = level;
  for (;;) {
    const tier = tiers.find((t) => t.level === current);
    if (!tier || current >= 9 || tier.spend_threshold === null || total <= tier.spend_threshold)
      return current;
    current += 1;
  }
}

/** Date of the automatic time-based upgrade, or null on the top tier. */
export function timeUpgradeDate(tier: Tier, tierSince: Date, hasPurchases: boolean): Date | null {
  const years = hasPurchases ? tier.years_with_purchases : tier.years_without_purchases;
  if (years === null) return null;
  const date = new Date(tierSince);
  date.setUTCMonth(date.getUTCMonth() + Math.round(years * 12));
  return date;
}

export type ActivityStatus = { idleDays: number; daysLeft: number; state: "safe" | "active" | "warning" };
/** Tier 1 cannot step down; other tiers step down after 365 idle days. */
export function activityStatus(level: number, checkedFrom: Date, now: Date): ActivityStatus {
  const idleDays = Math.max(0, wholeDays(checkedFrom, now));
  const daysLeft = Math.max(0, DOWNGRADE_DAYS - idleDays);
  if (level <= 1) return { idleDays, daysLeft, state: "safe" };
  return { idleDays, daysLeft, state: idleDays >= WARNING_DAYS[0] ? "warning" : "active" };
}

export function spendProgress(tier: Tier, total: number) {
  if (tier.spend_threshold === null) return null;
  return {
    target: tier.spend_threshold,
    remaining: Math.max(0, tier.spend_threshold - total),
    percent: Math.min(100, Math.max(0, (total / tier.spend_threshold) * 100)),
  };
}

export const percentText = (value: number) => `${Number(value.toFixed(2))}%`;

export function tierName(tier: Pick<Tier, "name_ar" | "name_en">, lang: Lang) {
  return lang === "ar" ? tier.name_ar : tier.name_en;
}

export function pointsRateText(tier: Tier, lang: Lang) {
  const rates = [tier.points_rate_year1, tier.points_rate_year2, tier.points_rate_later].filter(
    (rate, index, all) => all.indexOf(rate) === index,
  );
  const text = rates.map(percentText).join(lang === "ar" ? " ثم " : " → ");
  if (tier.points_min_order <= 0) return text;
  return lang === "ar"
    ? `${text} للطلب فوق ${tier.points_min_order} درهم`
    : `${text} on orders above AED ${tier.points_min_order}`;
}

export function listingBenefitText(tier: Tier, lang: Lang) {
  if (tier.free_listings > 0) {
    if (tier.listing_fee_percent <= 0)
      return lang === "ar"
        ? `عرض مجاني حتى ${tier.free_listings} قطعة سنوياً`
        : `Free listing for up to ${tier.free_listings} items a year`;
    return lang === "ar"
      ? `عرض مجاني لأول ${tier.free_listings} قطعة ثم ${percentText(tier.listing_fee_percent)}`
      : `First ${tier.free_listings} items free, then ${percentText(tier.listing_fee_percent)}`;
  }
  return lang === "ar"
    ? `عمولة عرض ${percentText(tier.listing_fee_percent)}`
    : `${percentText(tier.listing_fee_percent)} listing fee`;
}

export function yearsText(n: number, lang: Lang) {
  if (lang === "en") return n === 1 ? "1 year" : `${n} years`;
  if (n === 1) return "سنة";
  if (n === 2) return "سنتان";
  return n >= 3 && n <= 10 ? `${n} سنوات` : `${n} سنة`;
}

export function timeUpgradeText(tier: Tier, lang: Lang) {
  const a = tier.years_with_purchases;
  const b = tier.years_without_purchases;
  if (a === null || b === null) return "—";
  const years = (n: number) => yearsText(n, lang);
  if (a === b) return years(a);
  return lang === "ar"
    ? `${years(a)} مع مشتريات، ${years(b)} بدونها`
    : `${years(a)} with purchases, ${years(b)} without`;
}

export function formatDay(iso: string | Date) {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}

export const EVENT_LABELS: Record<string, { ar: string; en: string }> = {
  joined: { ar: "الانضمام إلى قرطاس", en: "Joined Qurtas" },
  upgrade_spend: { ar: "ترقية استثنائية بالمشتريات", en: "Exceptional upgrade by purchases" },
  upgrade_time: { ar: "ترقية زمنية", en: "Time-based upgrade" },
  downgrade_inactive: { ar: "تخفيض بسبب الخمول", en: "Stepped down for inactivity" },
  warning_30: { ar: "تنبيه خمول: بقي 30 يوماً", en: "Inactivity notice: 30 days left" },
  warning_7: { ar: "تنبيه خمول: بقي 7 أيام", en: "Inactivity notice: 7 days left" },
  archived: { ar: "أرشفة الحساب للخمول", en: "Account archived for inactivity" },
  admin_change: { ar: "تعديل من إدارة قرطاس", en: "Changed by Qurtas administration" },
  account_disabled: { ar: "تعطيل الحساب من إدارة قرطاس", en: "Account disabled by Qurtas administration" },
  account_activated: { ar: "إعادة تنشيط الحساب", en: "Account reactivated" },
  approved: { ar: "اعتماد الحساب من إدارة قرطاس", en: "Account approved by Qurtas administration" },
};

export type MemberStatus = "active" | "disabled" | "invited" | "pending";
/** Disabling and archiving win over everything; an unapproved account stays pending until an administrator approves it. */
export function memberStatus(m: {
  archived_at: string | null;
  disabled_at?: string | null | undefined;
  last_seen_at?: string | null | undefined;
  invited_at?: string | null | undefined;
  approved_at?: string | null | undefined;
}): MemberStatus {
  if (m.archived_at || m.disabled_at) return "disabled";
  if (m.approved_at === null) return "pending";
  return m.invited_at && !m.last_seen_at ? "invited" : "active";
}

export const ADMIN_MEMBER_SORTS = [
  "member_no",
  "member",
  "email_verified",
  "phone",
  "tier_level",
  "total_spend",
  "points",
  "wallet",
  "coupon_total",
  "joined_at",
  "last_activity_at",
  "last_seen_at",
  "status",
] as const;
export type AdminMemberSort = (typeof ADMIN_MEMBER_SORTS)[number];
export function adminMemberSort(value: string | undefined): AdminMemberSort {
  return (ADMIN_MEMBER_SORTS as readonly string[]).includes(value ?? "")
    ? (value as AdminMemberSort)
    : "joined_at";
}

/** Administrators must never lock themselves out or delete the account performing the action. */
export function canChangeAccountAccess(actorId: string, targetId: string) {
  return actorId !== targetId;
}

const PUBLISHED_SITE = "https://qurtas.lovable.app";
/** Invitation links open the live site: a preview or local address would not open for the invited person. */
export function inviteRedirectUrl(origin: string) {
  let host = "";
  try {
    host = new URL(origin).hostname;
  } catch {
    host = "";
  }
  const live = host && host !== "localhost" && host !== "127.0.0.1" && !host.includes("preview--");
  return `${live ? origin : PUBLISHED_SITE}/reset-password`;
}

export type MemberDirectoryGroup = "members" | "pending" | "unconfirmed";
export function memberDirectoryGroup(member: { email_verified: boolean; approved_at: string | null }): MemberDirectoryGroup {
  if (!member.email_verified) return "unconfirmed";
  return member.approved_at === null ? "pending" : "members";
}
/** Convenience check; the Auth lifecycle trigger enforces the same known-domain list. */
export const DISPOSABLE_EMAIL_DOMAINS = ["tempmail.com", "10minutemail.com", "guerrillamail.com", "guerrillamail.net", "mailinator.com", "yopmail.com", "throwawaymail.com", "temp-mail.org"] as const;
export function isDisposableEmail(email: string) {
  const domain = email.trim().toLowerCase().split("@")[1] ?? "";
  return (DISPOSABLE_EMAIL_DOMAINS as readonly string[]).includes(domain);
}
export const MEMBER_REMINDER_AR = "أخبرنا كيف لنا أن نساعدك؟\nلقد قمت بالتسجيل ولكنك لم تقم بتأكيد بريدك الإلكتروني !!\nافتح بريدك الإلكتروني واضغط على رسالة التأكيد.\nنحن في إنتظارك.\nبعد هذه الرسالة يبقى الحساب معلقاً لمدة 30 يوماً وبعدها سيقوم النظام بحذف الحساب ما لم تقم بتأكيد بريدك الإلكتروني.";
export const MEMBER_REMINDER_EN = "Tell us how we can help you.\nYou registered but have not confirmed your email address!\nOpen your inbox and click the confirmation message.\nWe are waiting for you.\nAfter this reminder, your account remains pending for 30 days, then it will be deleted unless you confirm your email.";
