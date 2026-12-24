import { Minus, Plus, Trash2, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { useLang } from "@/lib/i18n";
import { formatAmount, formatMoney, useCurrency } from "@/lib/currency";
import { CurrencyMark } from "@/components/storefront/currency-mark";
import { salePrice, cartQuantity, type SouqItem } from "@/lib/souq";
import { whatsappUrl, type CheckoutInfo } from "@/lib/checkout";
import { CartRedeem } from "./cart-redeem";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { verifyCart } from "@/lib/qurta-lots.functions";
import { round2 } from "@/lib/checkout";
export type CartMember = { no: string; code: string; nameAr: string; nameEn: string };
/** Line that tells the owner which member is asking, so the sale can be credited. */
export function memberRequestLine(member: CartMember, lang: "ar" | "en") {
  return lang === "ar"
    ? `رقم العضوية: ${member.no} (المستوى ${member.code} · ${member.nameAr})`
    : `Membership no.: ${member.no} (Level ${member.code} · ${member.nameEn})`;
}
export type CartEntry = { id: number; quantity: number };
export function MarketCart({
  open,
  onClose,
  entries,
  items,
  onChange,
  admin = false,
  member = null,
  checkout = null,
}: {
  open: boolean;
  onClose: () => void;
  entries: CartEntry[];
  items: SouqItem[];
  onChange: (entries: CartEntry[]) => void;
  admin?: boolean;
  member?: CartMember | null;
  /** Balances and coupons of an approved member; null for visitors. */
  checkout?: CheckoutInfo | null;
}) {
  const { t, lang, dir, isAr } = useLang();
  const { currency } = useCurrency();
  const rows = entries
    .flatMap((e) => {
      const i = items.find((i) => i.id === e.id);
      return i ? [{ item: i, quantity: cartQuantity(i, e.quantity) }] : [];
    })
    .filter((r) => r.quantity > 0);
  const total = rows.reduce((sum, r) => sum + salePrice(r.item) * r.quantity, 0);
  function update(id: number, q: number) {
    onChange(
      entries.map((e) => (e.id === id ? { ...e, quantity: q } : e)).filter((e) => e.quantity > 0),
    );
  }
  const headLines = [
    t("طلب شراء من سوق قرطاس", "Souq Qurtas purchase request"),
    ...rows.map(
      (r) =>
        `${r.item.order_code} × ${r.quantity} — ${formatMoney(salePrice(r.item) * r.quantity, currency, lang)}`,
    ),
    `${t("الإجمالي", "Total")}: ${formatMoney(total, currency, lang)}`,
  ];
  const tailLines = [
    ...(member ? [memberRequestLine(member, lang)] : []),
    t(
      "يرجى تأكيد التوفر والشحن قبل الدفع.",
      "Please confirm availability and shipping before payment.",
    ),
  ];
  const text = [...headLines, ...tailLines].join("\n");
  const verify = useServerFn(verifyCart);
  const cache = useQueryClient();
  const request = useMutation({ mutationFn: verify });
  async function sendRequest() {
    const tab = window.open("", "_blank");
    try {
      const result = await request.mutateAsync({ data: rows.map(r => ({ id: r.item.id, quantity: r.quantity })) });
      if (!result.ok || result.total !== round2(total)) {
        tab?.close();
        toast.error(t("تغير السعر أو المخزون، أو تتشارك القطع والمجموعات المخزون نفسه. راجع العربة.", "Price or stock changed, or items and lots share the same stock. Review your cart."));
        await Promise.all([cache.invalidateQueries({ queryKey: ["souq"] }), cache.invalidateQueries({ queryKey: ["qurta-lots"] })]);
        return;
      }
      if (tab) tab.location.href = whatsappUrl(text);
      else window.location.href = whatsappUrl(text);
    } catch {
      tab?.close();
      toast.error(t("تعذر تأكيد توفر العربة، حاول مجدداً.", "Could not confirm cart availability, try again."));
    }
  }
  return (
    <Sheet
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <SheetContent
        side={isAr ? "left" : "right"}
        dir={dir}
        className="flex w-[94vw] flex-col sm:max-w-md"
      >
        <SheetTitle className="text-start">{t("عربة قرطاس", "Qurtas cart")}</SheetTitle>
        <SheetDescription className="text-start">
          {t(
            "طلب شراء؛ يُؤكد التوفر والشحن قبل الدفع. لا تُحجز القطعة بإضافتها للعربة.",
            "Purchase request; availability and shipping are confirmed before payment. Adding an item does not reserve it.",
          )}
        </SheetDescription>
        <div className="flex-1 overflow-y-auto">
          {rows.map(({ item, quantity }) => (
            <div key={item.id} className="space-y-3 border-b py-5">
              <div className="flex gap-3">
                <div
                  className="relative h-16 w-24 shrink-0 overflow-hidden"
                  onContextMenu={(e) => {
                    if (!admin) e.preventDefault();
                  }}
                >
                  <img
                    src={item.front_face}
                    alt={item.order_code}
                    className="h-16 w-24 bg-muted object-contain"
                    draggable={admin}
                  />
                  {!admin && (
                    <div aria-hidden className="souq-watermark">
                      <span>قرطاس Qurtas</span>
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p dir="ltr" className="break-all text-sm font-semibold">
                    {item.order_code}
                  </p>
                  <p className="text-primary">
                    {formatAmount(salePrice(item) * quantity, currency, lang)}{" "}
                    <CurrencyMark />
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {item.id < 0 && <p className="text-xs text-muted-foreground">{t("محتويات المجموعة", "Lot contents")}: {item.description_ar}</p>}
                <Button
                  size="icon"
                  variant="outline"
                  aria-label={t("تقليل الكمية", "Decrease quantity")}
                  onClick={() => update(item.id, quantity - 1)}
                >
                  <Minus />
                </Button>
                <span className="w-8 text-center">{quantity}</span>
                <Button
                  size="icon"
                  variant="outline"
                  disabled={quantity >= item.stock}
                  aria-label={t("زيادة الكمية", "Increase quantity")}
                  onClick={() => update(item.id, quantity + 1)}
                >
                  <Plus />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={t("إزالة من العربة", "Remove from cart")}
                  onClick={() => update(item.id, 0)}
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
          ))}
          {!rows.length && (
            <p className="py-16 text-center text-muted-foreground">
              {t("العربة فارغة", "Your cart is empty")}
            </p>
          )}
        </div>
        <div className="space-y-4 border-t pt-4">
          <div className="flex justify-between gap-3 font-bold">
            <span>{t("الإجمالي", "Total")}</span>
            <span className="flex items-center gap-1.5">
              {formatAmount(total, currency, lang)}
              <CurrencyMark />
            </span>
          </div>
          {rows.length > 0 &&
            (checkout?.approved ? (
              <CartRedeem
                info={checkout}
                subtotal={total}
                entries={rows.map((r) => ({ id: r.item.id, quantity: r.quantity }))}
                headLines={headLines}
                tailLines={tailLines}
                onDone={() => onChange([])}
              />
            ) : (
              <Button className="w-full" disabled={request.isPending} onClick={() => void sendRequest()}>
                  <MessageCircle />
                  {t("إرسال طلب الشراء", "Send purchase request")}
              </Button>
            ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
