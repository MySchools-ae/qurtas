import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { useLang } from "@/lib/i18n";
import { formatIsoToDmy } from "@/lib/date";
import { couponLabel, couponShortfall, sortCouponsByExpiry, type Coupon } from "@/lib/checkout";

const NO_COUPON = "__qurtas_no_coupon__";

function CouponLine({ coupon, money, blocked }: { coupon: Coupon; money: (aed: number) => string; blocked: boolean }) {
  const { t, lang } = useLang();
  const expiry = coupon.expires_on ? formatIsoToDmy(coupon.expires_on) : "";
  return (
    <span className="flex w-full min-w-0 items-center justify-between gap-3">
      <span className="min-w-0 truncate">
        <bdi dir="ltr" className="font-medium">{coupon.code}</bdi>
        {" — "}{couponLabel(coupon, money)}
        {blocked ? ` (${t("غير متاح لهذه السلة", "not available for this cart")})` : ""}
      </span>
      {expiry && (
        <time
          dateTime={coupon.expires_on ?? undefined}
          dir="ltr"
          className="shrink-0 text-xs font-bold text-destructive"
          aria-label={lang === "ar" ? `تاريخ انتهاء الكوبون ${expiry}` : `Coupon expiry date ${expiry}`}
        >
          {expiry}
        </time>
      )}
    </span>
  );
}

/** Coupon picker with the nearest expiry first and the date in red at the opposite end of each row. */
export function CouponSelect({
  coupons,
  value,
  subtotal,
  money,
  onChange,
}: {
  coupons: readonly Coupon[];
  value: string;
  subtotal: number;
  money: (aed: number) => string;
  onChange: (code: string) => void;
}) {
  const { t, dir } = useLang();
  const sorted = sortCouponsByExpiry(coupons);
  const selected = sorted.find((coupon) => coupon.code === value) ?? null;
  return (
    <Select
      dir={dir}
      value={selected ? selected.code : NO_COUPON}
      onValueChange={(next) => onChange(next === NO_COUPON ? "" : next)}
    >
      <SelectTrigger
        aria-label={t("الكوبون", "Coupon")}
        className="h-auto min-h-9 py-2 [&>span]:line-clamp-none"
        data-testid="cart-coupon"
      >
        <span className="min-w-0 flex-1 text-start">
          {selected ? <CouponLine coupon={selected} money={money} blocked={false} /> : t("دون كوبون", "No coupon")}
        </span>
      </SelectTrigger>
      <SelectContent className="max-w-[calc(100vw-2rem)]">
        <SelectItem value={NO_COUPON}>{t("دون كوبون", "No coupon")}</SelectItem>
        {sorted.map((coupon) => {
          const blocked = couponShortfall(coupon, subtotal) > 0;
          return (
            <SelectItem
              key={coupon.code}
              value={coupon.code}
              disabled={blocked}
              className="[&>span:last-child]:min-w-0 [&>span:last-child]:flex-1"
            >
              <CouponLine coupon={coupon} money={money} blocked={blocked} />
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}
