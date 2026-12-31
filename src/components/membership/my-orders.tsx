import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ClipboardList, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useLang } from "@/lib/i18n";
import { ORDER_HOLD_HOURS, orderRef, orderState } from "@/lib/checkout";
import { formatDay } from "@/lib/membership";
import { Money } from "@/components/storefront/money";
import { withdrawMyOrder } from "@/lib/rewards.functions";
import { OrderStateBadge } from "./order-state";

export type MemberOrder = {
  id: number;
  subtotal: number;
  coupon_code: string;
  coupon_discount: number;
  points_used: number;
  wallet_used: number;
  net_due: number;
  status: string;
  created_at: string;
  confirmed_at: string | null;
  cancel_reason: string;
};

/** The member's purchase requests that used a coupon or a balance; an unconfirmed one can be withdrawn. */
export function MyOrders({ orders, readOnly }: { orders: MemberOrder[]; readOnly: boolean }) {
  const { t } = useLang();
  const queryClient = useQueryClient();
  const [withdrawing, setWithdrawing] = useState<MemberOrder | null>(null);
  const withdraw = useServerFn(withdrawMyOrder);
  const mutation = useMutation({
    mutationFn: withdraw,
    onSuccess: async (r) => {
      await queryClient.invalidateQueries({ queryKey: ["membership"] });
      setWithdrawing(null);
      if (r.ok) toast.success(t("أُلغي الطلب وعاد إليك الكوبون والرصيد", "Request cancelled; your coupon and balance are back"));
      else
        toast.error(
          r.reason === "confirmed"
            ? t("تم تأكيد البيع، راسل إدارة قرطاس لإلغائه.", "The sale is confirmed; contact Qurtas administration to cancel it.")
            : t("تعذر إلغاء الطلب.", "Could not cancel the request."),
        );
    },
    onError: () => toast.error(t("تعذر إلغاء الطلب.", "Could not cancel the request.")),
  });
  if (!orders.length) return null;
  return (
    <section className="rounded-xl border bg-card p-5" data-testid="my-orders">
      <h2 className="flex items-center gap-2 font-bold">
        <ClipboardList className="size-5 text-gold" />
        {t("طلباتي", "My requests")}
      </h2>
      <p className="mt-1 text-xs text-muted-foreground">
        {t(
          `الطلب الذي لا يُؤكَّد بيعه خلال ${ORDER_HOLD_HOURS} ساعة يُلغى تلقائياً، ويعود إليك الكوبون ما دام تاريخه سارياً وأي رصيد مخصوم.`,
          `A request whose sale is not confirmed within ${ORDER_HOLD_HOURS} hours is cancelled automatically; your coupon returns while it is still valid, along with any deducted balance.`,
        )}
      </p>
      <ul className="mt-4 divide-y text-sm">
        {orders.map((o) => (
          <li key={o.id} className="grid gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="min-w-0 space-y-1">
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <bdi dir="ltr" className="font-bold">{orderRef(o.id)}</bdi>
                <span className="text-xs text-muted-foreground">{formatDay(o.created_at)}</span>
              </p>
              <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span>{t("الإجمالي", "Total")} <Money value={o.subtotal} /></span>
                {o.coupon_discount > 0 && (
                  <span>
                    {t("كوبون", "Coupon")} <bdi dir="ltr" className="font-semibold text-foreground">{o.coupon_code}</bdi>{" "}
                    <Money value={-o.coupon_discount} />
                  </span>
                )}
                {o.points_used > 0 && <span>Q-Points <Money value={-o.points_used} /></span>}
                {o.wallet_used > 0 && <span>Q-Account <Money value={-o.wallet_used} /></span>}
                <span className="font-semibold text-foreground">{t("الصافي", "Net due")} <Money value={o.net_due} /></span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 sm:justify-end">
              <OrderStateBadge order={o} />
              {!readOnly && orderState(o) === "pending" && (
                <Button size="sm" variant="outline" onClick={() => setWithdrawing(o)}>
                  <Undo2 />
                  {t("تراجعت عن الطلب", "I withdraw this request")}
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {withdrawing && (
        <AlertDialog open onOpenChange={(open) => !open && !mutation.isPending && setWithdrawing(null)}>
          <AlertDialogContent className="text-start">
            <AlertDialogHeader className="text-start sm:text-start">
              <AlertDialogTitle>{t(`التراجع عن الطلب ${orderRef(withdrawing.id)}؟`, `Withdraw request ${orderRef(withdrawing.id)}?`)}</AlertDialogTitle>
              <AlertDialogDescription>
                {t(
                  "يُلغى الطلب ويعود إليك ما خُصم من Q-Points و Q-Account، ويعود الكوبون متاحاً إذا لم ينتهِ تاريخ صلاحيته.",
                  "The request is cancelled, your Q-Points and Q-Account amounts return, and the coupon is available again if it has not expired.",
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="gap-2 sm:space-x-0">
              <AlertDialogCancel disabled={mutation.isPending}>{t("رجوع", "Back")}</AlertDialogCancel>
              <AlertDialogAction
                disabled={mutation.isPending}
                onClick={(e) => {
                  e.preventDefault();
                  mutation.mutate({ data: { id: withdrawing.id } });
                }}
              >
                {t("إلغاء الطلب", "Cancel request")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </section>
  );
}
