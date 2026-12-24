import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLang } from "@/lib/i18n";
import { formatMoney, useCurrency } from "@/lib/currency";
import { Money } from "@/components/storefront/money";
import {
  checkoutTotals,
  couponLabel,
  deductionLines,
  hasDeductions,
  whatsappUrl,
  type CheckoutInfo,
} from "@/lib/checkout";
import { checkoutCart } from "@/lib/rewards.functions";
import { verifyCart } from "@/lib/qurta-lots.functions";
import { round2 } from "@/lib/checkout";

const FAILURES: Record<string, { ar: string; en: string }> = {
  coupon: { ar: "الكوبون غير صالح أو استُخدم من قبل.", en: "The coupon is not valid or was already used." },
  points: { ar: "رصيد مكافآت Q-Points لا يكفي.", en: "Not enough Q-Points rewards." },
  wallet: { ar: "رصيد Q-Account لا يكفي.", en: "Not enough Q-Account balance." },
  empty: { ar: "القطع لم تعد متاحة.", en: "The items are no longer available." },
  not_allowed: { ar: "الحساب غير معتمد بعد.", en: "The account is not approved yet." },
};

function parseAmount(text: string) {
  const n = Number(text.replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** Member checkout: coupon, Q-Points and Q-Account balance applied to the cart before the request is sent. */
export function CartRedeem({
  info,
  subtotal,
  entries,
  headLines,
  tailLines,
  onDone,
}: {
  info: CheckoutInfo;
  subtotal: number;
  entries: { id: number; quantity: number }[];
  headLines: string[];
  tailLines: string[];
  onDone: () => void;
}) {
  const { t, lang } = useLang();
  const { currency } = useCurrency();
  const money = (aed: number) => formatMoney(aed, currency, lang);
  const [code, setCode] = useState("");
  const [points, setPoints] = useState("");
  const [wallet, setWallet] = useState("");
  const [busy, setBusy] = useState(false);
  const queryClient = useQueryClient();
  const checkout = useServerFn(checkoutCart);
  const verify = useServerFn(verifyCart);
  const coupon = info.coupons.find((c) => c.code === code) ?? null;
  const totals = checkoutTotals({
    subtotal,
    coupon,
    points: parseAmount(points),
    wallet: parseAmount(wallet),
    pointsBalance: info.points,
    walletBalance: info.wallet,
  });
  const applied = hasDeductions(totals);

  async function send() {
    if (!applied) {
      const tab = window.open("", "_blank");
      setBusy(true);
      try {
        const result = await verify({ data: entries });
        if (!result.ok || result.total !== round2(subtotal)) {
          tab?.close();
          toast.error(t("تغير السعر أو المخزون، راجع العربة.", "Price or stock changed, review your cart."));
          await Promise.all([queryClient.invalidateQueries({ queryKey: ["souq"] }), queryClient.invalidateQueries({ queryKey: ["qurta-lots"] })]);
          return;
        }
        const url = whatsappUrl([...headLines, ...tailLines].join("\n"));
        if (tab) tab.location.href = url;
        else window.location.href = url;
      } catch {
        tab?.close();
        toast.error(t("تعذر تأكيد توفر العربة.", "Could not confirm cart availability."));
      } finally { setBusy(false); }
      return;
    }
    // Opened before the request so the browser treats it as the visitor's own click.
    const tab = window.open("", "_blank");
    setBusy(true);
    try {
      const result = await checkout({
        data: { entries, points: totals.pointsUsed, wallet: totals.walletUsed, coupon: coupon?.code ?? "" },
      });
      if (!result.ok) {
        tab?.close();
        const why = FAILURES[result.reason];
        toast.error(why ? t(why.ar, why.en) : t("تعذر تطبيق الخصم، حاول مجدداً.", "Could not apply the deduction, try again."));
        await queryClient.invalidateQueries({ queryKey: ["membership"] });
        return;
      }
      const url = whatsappUrl([...headLines, ...deductionLines(result, money, lang), ...tailLines].join("\n"));
      if (tab) tab.location.href = url;
      else window.location.href = url;
      toast.success(t(`خُصم الرصيد وسُجّل الطلب ${result.ref}`, `Balance deducted and order ${result.ref} recorded`));
      onDone();
      await queryClient.invalidateQueries({ queryKey: ["membership"] });
    } catch {
      tab?.close();
      toast.error(t("تعذر تطبيق الخصم، حاول مجدداً.", "Could not apply the deduction, try again."));
    } finally {
      setBusy(false);
    }
  }

  const row = "flex items-center justify-between gap-3 text-sm";
  return (
    <div className="space-y-3" data-testid="cart-redeem">
      <p className="text-sm font-bold">{t("خصومات عضويتك", "Your member deductions")}</p>
      {info.coupons.length > 0 && (
        <label className="grid gap-1.5 text-xs">
          {t("الكوبون", "Coupon")}
          <select
            className="h-9 rounded-md border bg-background px-2 text-sm"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            data-testid="cart-coupon"
          >
            <option value="">{t("دون كوبون", "No coupon")}</option>
            {info.coupons.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} — {couponLabel(c, money)}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="grid grid-cols-2 gap-3">
        <label className="grid gap-1.5 text-xs">
          <span>
            {t("مكافآت Q-Points", "Q-Points rewards")} ({t("المتاح", "available")} {Number(info.points.toFixed(2))})
          </span>
          <span className="flex gap-1">
            <Input
              dir="ltr"
              inputMode="decimal"
              className="h-9 min-w-0"
              placeholder="0"
              disabled={info.points <= 0}
              value={points}
              onChange={(e) => setPoints(e.target.value)}
              data-testid="cart-points"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={info.points <= 0}
              onClick={() => setPoints(String(info.points))}
            >
              {t("الكل", "All")}
            </Button>
          </span>
        </label>
        <label className="grid gap-1.5 text-xs">
          <span>
            {t("رصيد Q-Account", "Q-Account balance")} ({t("المتاح", "available")} {Number(info.wallet.toFixed(2))})
          </span>
          <span className="flex gap-1">
            <Input
              dir="ltr"
              inputMode="decimal"
              className="h-9 min-w-0"
              placeholder="0"
              disabled={info.wallet <= 0}
              value={wallet}
              onChange={(e) => setWallet(e.target.value)}
              data-testid="cart-wallet"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={info.wallet <= 0}
              onClick={() => setWallet(String(info.wallet))}
            >
              {t("الكل", "All")}
            </Button>
          </span>
        </label>
      </div>
      <p className="text-xs text-muted-foreground">
        {t("تُكتب المبالغ بالدرهم الإماراتي؛ النقطة تساوي درهماً.", "Amounts are entered in AED; one point equals one dirham.")}
      </p>
      {applied && (
        <div className="space-y-1.5 rounded-md border bg-muted/50 p-3">
          {totals.discount > 0 && (
            <p className={row}>
              <span>{t("خصم الكوبون", "Coupon discount")}</span>
              <bdi dir="ltr" className="text-destructive">-<Money value={totals.discount} /></bdi>
            </p>
          )}
          {totals.pointsUsed > 0 && (
            <p className={row}>
              <span>{t("مكافآت Q-Points", "Q-Points rewards")}</span>
              <bdi dir="ltr" className="text-destructive">-<Money value={totals.pointsUsed} /></bdi>
            </p>
          )}
          {totals.walletUsed > 0 && (
            <p className={row}>
              <span>{t("رصيد Q-Account", "Q-Account balance")}</span>
              <bdi dir="ltr" className="text-destructive">-<Money value={totals.walletUsed} /></bdi>
            </p>
          )}
          <p className={`${row} border-t pt-1.5 font-bold`} data-testid="cart-net">
            <span>{t("الصافي المطلوب", "Net due")}</span>
            <Money value={totals.net} />
          </p>
        </div>
      )}
      <Button className="w-full" disabled={busy} onClick={() => void send()}>
        <MessageCircle />
        {busy
          ? t("جارٍ التسجيل…", "Recording…")
          : applied
            ? t("إرسال الطلب وخصم الرصيد", "Send request and deduct balance")
            : t("إرسال طلب الشراء", "Send purchase request")}
      </Button>
      {applied && (
        <p className="text-xs text-muted-foreground">
          {t(
            "يُخصم المبلغ من رصيدك فور الإرسال، ويُعاد إليك إن لم يكتمل الطلب.",
            "The amount is deducted from your balance on sending and returned if the order is not completed.",
          )}
        </p>
      )}
    </div>
  );
}
