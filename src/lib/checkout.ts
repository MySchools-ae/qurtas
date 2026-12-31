import type { Lang } from "./i18n";

export type Coupon = {
  code: string;
  discount_type: "percent" | "amount";
  value: number;
  expires_on: string | null;
  /** "once": spent in one order, any unused amount is lost. "no_excess": refused while worth more than the cart. */
  usage_rule: CouponRule;
};
export type CouponRule = "once" | "no_excess";
type CouponTerms = Pick<Coupon, "discount_type" | "value"> & { usage_rule?: CouponRule };
export type CheckoutInfo = { approved: boolean; points: number; wallet: number; coupons: Coupon[] };

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * AED still missing from the cart before a "no_excess" amount coupon may be used; 0 when it is usable.
 * A cart equal to the coupon is accepted. Percentage coupons never exceed the cart.
 */
export function couponShortfall(coupon: CouponTerms, subtotal: number) {
  if (coupon.discount_type !== "amount" || coupon.usage_rule !== "no_excess") return 0;
  return Math.max(0, round2(coupon.value - round2(Math.max(0, subtotal))));
}

/** AED of a single-use amount coupon that is lost because the cart is worth less than the coupon. */
export function couponForfeit(coupon: CouponTerms, subtotal: number) {
  if (coupon.discount_type !== "amount" || couponShortfall(coupon, subtotal) > 0) return 0;
  return Math.max(0, round2(coupon.value - round2(Math.max(0, subtotal))));
}

/** A coupon never takes more than the order is worth, and a blocked coupon takes nothing; mirrors member_coupon in the database. */
export function couponDiscount(coupon: CouponTerms, subtotal: number) {
  if (couponShortfall(coupon, subtotal) > 0) return 0;
  const raw = coupon.discount_type === "percent" ? (subtotal * coupon.value) / 100 : coupon.value;
  return Math.min(round2(subtotal), round2(Math.max(0, raw)));
}

export type CheckoutTotals = {
  discount: number;
  pointsUsed: number;
  walletUsed: number;
  net: number;
  pointsLeft: number;
  walletLeft: number;
};
/**
 * Order of deductions: coupon first, then Q-Points (1 point = 1 AED), then the Q-Account balance.
 * Requested amounts are capped by the balance and by what is still due; mirrors member_checkout.
 */
export function checkoutTotals(input: {
  subtotal: number;
  coupon: CouponTerms | null;
  points: number;
  wallet: number;
  pointsBalance: number;
  walletBalance: number;
}): CheckoutTotals {
  const subtotal = round2(Math.max(0, input.subtotal));
  const discount = input.coupon ? couponDiscount(input.coupon, subtotal) : 0;
  const afterCoupon = round2(subtotal - discount);
  const ask = (n: number) => (Number.isFinite(n) ? Math.max(0, n) : 0);
  const pointsUsed = round2(Math.min(ask(input.points), Math.max(0, input.pointsBalance), afterCoupon));
  const afterPoints = round2(afterCoupon - pointsUsed);
  const walletUsed = round2(Math.min(ask(input.wallet), Math.max(0, input.walletBalance), afterPoints));
  return {
    discount,
    pointsUsed,
    walletUsed,
    net: round2(afterPoints - walletUsed),
    pointsLeft: round2(input.pointsBalance - pointsUsed),
    walletLeft: round2(input.walletBalance - walletUsed),
  };
}

export const hasDeductions = (t: Pick<CheckoutTotals, "discount" | "pointsUsed" | "walletUsed">) =>
  t.discount + t.pointsUsed + t.walletUsed > 0;

/** Earliest expiry first; coupons without an expiry stay at the end without changing their relative order. */
export function sortCouponsByExpiry<T extends Pick<Coupon, "expires_on">>(coupons: readonly T[]): T[] {
  const expiryTime = (value: string | null) => {
    if (!value) return null;
    const time = Date.parse(value);
    return Number.isFinite(time) ? time : null;
  };
  return coupons
    .map((coupon, index) => ({ coupon, index }))
    .sort((a, b) => {
      const aTime = expiryTime(a.coupon.expires_on);
      const bTime = expiryTime(b.coupon.expires_on);
      if (aTime === null && bTime === null) return a.index - b.index;
      if (aTime === null) return 1;
      if (bTime === null) return -1;
      return aTime - bTime || a.index - b.index;
    })
    .map(({ coupon }) => coupon);
}

/** Deduction lines of the WhatsApp purchase request, so the owner sees the net amount due. */
export function deductionLines(
  order: {
    ref: string;
    coupon_code: string;
    coupon_discount: number;
    points_used: number;
    wallet_used: number;
    net_due: number;
  },
  money: (aed: number) => string,
  lang: Lang,
): string[] {
  const ar = lang === "ar";
  return [
    `${ar ? "رقم الطلب" : "Order ref"}: ${order.ref}`,
    ...(order.coupon_discount > 0
      ? [`${ar ? "كوبون" : "Coupon"} ${order.coupon_code}: -${money(order.coupon_discount)}`]
      : []),
    ...(order.points_used > 0
      ? [`${ar ? "مكافآت Q-Points" : "Q-Points rewards"}: -${money(order.points_used)}`]
      : []),
    ...(order.wallet_used > 0
      ? [`${ar ? "رصيد Q-Account" : "Q-Account balance"}: -${money(order.wallet_used)}`]
      : []),
    `${ar ? "الصافي المطلوب" : "Net due"}: ${money(order.net_due)}`,
  ];
}

/** Hours a purchase request holds its coupon and balances while waiting for the sale to be confirmed; mirrors expire_stale_orders. */
export const ORDER_HOLD_HOURS = 24;
export type OrderState = "pending" | "completed" | "cancelled";
type OrderStatus = { status: string; confirmed_at: string | null };
/** Pending until an administrator confirms the sale; a cancelled order stays cancelled. */
export function orderState(order: OrderStatus): OrderState {
  if (order.status === "cancelled") return "cancelled";
  return order.confirmed_at ? "completed" : "pending";
}
/** When an unconfirmed request is cancelled automatically. */
export const orderExpiresAt = (createdAt: string) => new Date(Date.parse(createdAt) + ORDER_HOLD_HOURS * 3_600_000);
/** Only a pending request past its hold period is cancelled automatically; confirmed sales are kept. */
export const orderIsStale = (order: OrderStatus & { created_at: string }, now: Date) =>
  orderState(order) === "pending" && now.getTime() >= orderExpiresAt(order.created_at).getTime();

export const ORDER_STATE_LABELS: Record<OrderState, { ar: string; en: string }> = {
  pending: { ar: "بانتظار التأكيد", en: "Awaiting confirmation" },
  completed: { ar: "مكتمل", en: "Completed" },
  cancelled: { ar: "ملغى", en: "Cancelled" },
};
export const CANCEL_REASON_LABELS: Record<string, { ar: string; en: string }> = {
  admin: { ar: "من إدارة قرطاس", en: "by Qurtas administration" },
  member: { ar: "تراجع العضو", en: "withdrawn by the member" },
  expired: { ar: `تلقائياً بعد ${ORDER_HOLD_HOURS} ساعة`, en: `automatically after ${ORDER_HOLD_HOURS} hours` },
};
export const orderRef = (id: number) => `QO-${String(id).padStart(6, "0")}`;

export const QURTAS_WHATSAPP = "971555222050";
export const whatsappUrl = (text: string) =>
  `https://wa.me/${QURTAS_WHATSAPP}?text=${encodeURIComponent(text)}`;

export const LEDGER_LABELS: Record<string, { ar: string; en: string }> = {
  reward: { ar: "مكافأة من إدارة قرطاس", en: "Reward from Qurtas administration" },
  deposit: { ar: "تعبئة رصيد", en: "Balance top-up" },
  adjustment: { ar: "تعديل من إدارة قرطاس", en: "Adjustment by Qurtas administration" },
  redeem: { ar: "خصم على طلب شراء", en: "Used on a purchase request" },
  refund: { ar: "استرجاع بعد إلغاء الطلب", en: "Refund after order cancellation" },
};

export function couponLabel(coupon: Pick<Coupon, "discount_type" | "value">, money: (aed: number) => string) {
  return coupon.discount_type === "percent" ? `${Number(coupon.value.toFixed(2))}%` : money(coupon.value);
}
