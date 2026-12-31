import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Pencil, Plus, Trash2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { DateInput } from "@/components/ui/date-input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
import { formatMoney } from "@/lib/currency";
import { formatIsoToDmy, parseDmyToIso } from "@/lib/date";
import { LEDGER_LABELS, ORDER_HOLD_HOURS, orderRef, orderState } from "@/lib/checkout";
import { OrderStateBadge } from "./order-state";
import { formatDay } from "@/lib/membership";
import { Money } from "@/components/storefront/money";
import { cancelOrder, confirmOrder, creditMember, deleteCoupon, getAdminRewards, saveCoupon } from "@/lib/rewards.functions";

const KEY = ["membership", "rewards"];
function useRewards() {
  const fetchRewards = useServerFn(getAdminRewards);
  return useQuery({ queryKey: KEY, queryFn: () => fetchRewards() });
}
type Rewards = NonNullable<ReturnType<typeof useRewards>["data"]>;
type CouponRow = Rewards["coupons"][number];
const RULES = {
  once: {
    ar: "استخدام لمرة واحدة",
    en: "Single use",
    hintAr: "يُقبل الكوبون ويُخصم بقدر قيمة السلة، وينبَّه العضو في السلة بأن المبلغ المتبقي لن يُرحَّل.",
    hintEn: "The coupon is accepted up to the cart value, and the cart warns the member that the remainder is not carried over.",
  },
  no_excess: {
    ar: "منع استخدام كوبون أكبر من قيمة السلة",
    en: "Block a coupon worth more than the cart",
    hintAr: "لا يُقبل الكوبون إلا إذا كانت قيمة السلة مساوية لقيمته أو أكبر، ويرى العضو المبلغ الناقص.",
    hintEn: "The coupon is accepted only when the cart is worth at least as much, and the member sees the missing amount.",
  },
} as const;
const RULE_EXAMPLES = {
  once: {
    ar: "مثال: كوبون 55 على سلة 22.75 ← يُخصم 22.75 وينتهي الكوبون دون ترحيل 32.25.",
    en: "Example: a 55 coupon on a 22.75 cart → 22.75 is deducted and the coupon ends without carrying over 32.25.",
  },
  no_excess: {
    ar: "مثال: كوبون 55 لا يعمل إلا إذا كانت السلة 55 أو أكثر.",
    en: "Example: a 55 coupon works only when the cart is 55 or more.",
  },
} as const;
type CouponRule = keyof typeof RULES;
const selectClass = "h-9 rounded-md border bg-background px-2 text-sm";

/** Deposits and rewards by membership number, plus the orders that used a balance or a coupon. */
export function Balances() {
  const { t } = useLang();
  const { data, isPending } = useRewards();
  const queryClient = useQueryClient();
  const [memberNo, setMemberNo] = useState("");
  const [account, setAccount] = useState<"points" | "wallet">("points");
  const [direction, setDirection] = useState<"add" | "deduct">("add");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [cancelling, setCancelling] = useState<Rewards["orders"][number] | null>(null);
  const credit = useServerFn(creditMember);
  const mutation = useMutation({
    mutationFn: credit,
    onSuccess: async (r) => {
      if (!r.ok) {
        toast.error(
          r.reason === "member"
            ? t("لا يوجد عضو بهذا الرقم.", "No member has this number.")
            : t("الرصيد الحالي أقل من مبلغ الخصم.", "The current balance is lower than the deduction."),
        );
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["membership"] });
      toast.success(
        t(
          `سُجّلت الحركة للعضو ${r.member_no}. الرصيد الآن ${r.balance}`,
          `Recorded for member ${r.member_no}. Balance is now ${r.balance}`,
        ),
      );
      setAmount("");
      setNote("");
    },
    onError: () => toast.error(t("تعذر تسجيل الحركة.", "Could not record the movement.")),
  });
  const cancel = useServerFn(cancelOrder);
  const cancelMutation = useMutation({
    mutationFn: cancel,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["membership"] });
      toast.success(t("أُلغي الطلب وأُعيد الرصيد للعضو", "Order cancelled and balance returned"));
      setCancelling(null);
    },
    onError: () => toast.error(t("تعذر إلغاء الطلب", "Could not cancel the order")),
  });
  const confirm = useServerFn(confirmOrder);
  const confirmMutation = useMutation({
    mutationFn: confirm,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["membership"] });
      toast.success(t("تم تأكيد البيع", "Sale confirmed"));
    },
    onError: () => toast.error(t("تعذر تأكيد البيع، قد يكون الطلب أُلغي.", "Could not confirm the sale; the order may have been cancelled.")),
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    const value = Number(amount.replace(",", "."));
    if (!Number.isFinite(value) || value <= 0) {
      toast.error(t("اكتب مبلغاً أكبر من صفر.", "Enter an amount above zero."));
      return;
    }
    mutation.mutate({
      data: { member_no: memberNo.trim(), account, amount: direction === "add" ? value : -value, note: note.trim() },
    });
  }
  return (
    <div className="mt-4 space-y-6">
      <form onSubmit={submit} className="grid gap-4 rounded-xl border bg-card p-5 md:grid-cols-5" data-testid="credit-form">
        <label className="grid gap-2 text-sm">
          {t("رقم العضوية", "Membership no.")}
          <Input dir="ltr" required pattern="[A-Za-z0-9\-]{3,20}" value={memberNo} onChange={(e) => setMemberNo(e.target.value)} />
        </label>
        <label className="grid gap-2 text-sm">
          {t("الرصيد", "Balance")}
          <select className={selectClass} value={account} onChange={(e) => setAccount(e.target.value === "wallet" ? "wallet" : "points")}>
            <option value="points">{t("مكافآت قرطاس Q-Points", "Qurtas rewards Q-Points")}</option>
            <option value="wallet">{t("رصيد الحساب Q-Account", "Account balance Q-Account")}</option>
          </select>
        </label>
        <label className="grid gap-2 text-sm">
          {t("العملية", "Operation")}
          <select className={selectClass} value={direction} onChange={(e) => setDirection(e.target.value === "deduct" ? "deduct" : "add")}>
            <option value="add">{t("إضافة", "Add")}</option>
            <option value="deduct">{t("خصم (تصحيح)", "Deduct (correction)")}</option>
          </select>
        </label>
        <label className="grid gap-2 text-sm">
          {t("المبلغ بالدرهم الإماراتي", "Amount in AED")}
          <Input dir="ltr" inputMode="decimal" required value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>
        <label className="grid gap-2 text-sm">
          {t("ملاحظة (اختياري)", "Note (optional)")}
          <Input maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <div className="md:col-span-5">
          <Button disabled={mutation.isPending}>
            {mutation.isPending ? t("جارٍ الحفظ…", "Saving…") : t("تسجيل الحركة", "Record movement")}
          </Button>
        </div>
      </form>

      <section>
        <h2 className="font-bold">{t("طلبات استُخدم فيها رصيد أو كوبون", "Orders that used a balance or coupon")}</h2>
        <p className="mb-3 mt-1 text-xs text-muted-foreground">
          {t(
            `أكّد البيع عند إتمامه، أو ارفض الطلب ليعود الكوبون والرصيد للعضو. الطلب الذي لا يُؤكَّد خلال ${ORDER_HOLD_HOURS} ساعة يُلغى تلقائياً.`,
            `Confirm the sale once it is done, or reject the request to return the coupon and balance. A request not confirmed within ${ORDER_HOLD_HOURS} hours is cancelled automatically.`,
          )}
        </p>
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full min-w-[940px] text-sm" data-testid="orders-table">
            <thead className="bg-muted text-xs text-muted-foreground">
              <tr>
                <th className="p-3 text-start">{t("رقم الطلب", "Order ref")}</th>
                <th className="p-3 text-start">{t("العضو", "Member")}</th>
                <th className="p-3 text-start">{t("الإجمالي", "Total")}</th>
                <th className="p-3 text-start">{t("الكوبون", "Coupon")}</th>
                <th className="p-3 text-start">Q-Points</th>
                <th className="p-3 text-start">Q-Account</th>
                <th className="p-3 text-start">{t("الصافي", "Net due")}</th>
                <th className="p-3 text-start">{t("التاريخ", "Date")}</th>
                <th className="p-3 text-start">{t("حالة الطلب", "Order status")}</th>
                <th className="p-3 text-start">{t("الإجراء", "Action")}</th>
              </tr>
            </thead>
            <tbody>
              {data?.orders.map((o) => (
                <tr key={o.id} className="border-t">
                  <td className="whitespace-nowrap p-3 font-bold" dir="ltr">{orderRef(o.id)}</td>
                  <td className="p-3">
                    <bdi dir="ltr" className="font-semibold">{o.profiles.member_no}</bdi>
                    <span className="block text-xs text-muted-foreground">{o.profiles.full_name}</span>
                  </td>
                  <td className="p-3"><Money value={o.subtotal} /></td>
                  <td className="p-3">
                    {o.coupon_discount > 0 ? (
                      <>
                        <bdi dir="ltr">{o.coupon_code}</bdi> · <Money value={o.coupon_discount} />
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="p-3">{o.points_used > 0 ? Number(o.points_used.toFixed(2)) : "—"}</td>
                  <td className="p-3">{o.wallet_used > 0 ? <Money value={o.wallet_used} /> : "—"}</td>
                  <td className="p-3 font-bold"><Money value={o.net_due} /></td>
                  <td className="p-3">{formatDay(o.created_at)}</td>
                  <td className="p-3"><OrderStateBadge order={o} /></td>
                  <td className="p-3">
                    {orderState(o) === "cancelled" ? (
                      <span className="text-xs text-muted-foreground">—</span>
                    ) : (
                      <div className="flex flex-col items-start gap-1.5">
                        {orderState(o) === "pending" && (
                          <Button size="sm" disabled={confirmMutation.isPending} onClick={() => confirmMutation.mutate({ data: { id: o.id } })}>
                            <Check />
                            {t("تأكيد البيع", "Confirm sale")}
                          </Button>
                        )}
                        <Button size="sm" variant="outline" onClick={() => setCancelling(o)}>
                          <Undo2 />
                          {orderState(o) === "pending" ? t("رفض وإرجاع الرصيد", "Reject and refund") : t("إلغاء وإرجاع الرصيد", "Cancel and refund")}
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {data && !data.orders.length && (
                <tr>
                  <td colSpan={10} className="p-8 text-center text-muted-foreground">{t("لا طلبات بعد.", "No orders yet.")}</td>
                </tr>
              )}
              {isPending && (
                <tr>
                  <td colSpan={10} className="p-8 text-center text-muted-foreground">{t("جارٍ التحميل…", "Loading…")}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="mb-3 font-bold">{t("آخر حركات الأرصدة", "Latest balance movements")}</h2>
        <ul className="divide-y rounded-xl border bg-card px-5 text-sm" data-testid="ledger-list">
          {data?.ledger.map((l) => {
            const label = LEDGER_LABELS[l.kind];
            return (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span>
                  <bdi dir="ltr" className="font-semibold">{l.profiles.member_no}</bdi> · {label ? t(label.ar, label.en) : l.kind} ·{" "}
                  {l.account === "points" ? "Q-Points" : "Q-Account"}
                  <span className="block text-xs text-muted-foreground">
                    {formatDay(l.created_at)}
                    {l.note && ` · ${l.note}`}
                  </span>
                </span>
                <bdi dir="ltr" className={`font-bold ${l.amount < 0 ? "text-destructive" : "text-finance-ink"}`}>
                  {l.amount > 0 ? "+" : ""}
                  {Number(l.amount.toFixed(2))}
                </bdi>
              </li>
            );
          })}
          {data && !data.ledger.length && <li className="py-6 text-center text-muted-foreground">{t("لا حركات بعد.", "No movements yet.")}</li>}
        </ul>
      </section>

      {cancelling && (
        <AlertDialog open onOpenChange={(open) => !open && !cancelMutation.isPending && setCancelling(null)}>
          <AlertDialogContent className="text-start">
            <AlertDialogHeader className="text-start sm:text-start">
              <AlertDialogTitle>
                {orderState(cancelling) === "pending"
                  ? t(`رفض الطلب ${orderRef(cancelling.id)}؟`, `Reject order ${orderRef(cancelling.id)}?`)
                  : t(`إلغاء الطلب المكتمل ${orderRef(cancelling.id)}؟`, `Cancel completed order ${orderRef(cancelling.id)}?`)}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {t(
                  "يُعاد للعضو ما خُصم من Q-Points و Q-Account.",
                  "The member gets back the Q-Points and Q-Account amounts.",
                )}
                {cancelling.coupon_code && (
                  <>
                    {" "}
                    {t("يعود الكوبون", "Coupon")} <bdi dir="ltr" className="font-bold">{cancelling.coupon_code}</bdi>{" "}
                    {t(
                      "متاحاً له فقط إذا كان مفعّلاً ولم ينتهِ تاريخ صلاحيته.",
                      "becomes available again only if it is still active and has not expired.",
                    )}
                  </>
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="gap-2 sm:space-x-0">
              <AlertDialogCancel disabled={cancelMutation.isPending}>{t("تراجع", "Back")}</AlertDialogCancel>
              <AlertDialogAction
                disabled={cancelMutation.isPending}
                onClick={(e) => {
                  e.preventDefault();
                  cancelMutation.mutate({ data: { id: cancelling.id } });
                }}
              >
                {orderState(cancelling) === "pending" ? t("رفض الطلب", "Reject order") : t("إلغاء الطلب", "Cancel order")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}

export function Coupons() {
  const { t, lang } = useLang();
  const { data, isPending } = useRewards();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<CouponRow | "new" | null>(null);
  const remove = useServerFn(deleteCoupon);
  const removeMutation = useMutation({
    mutationFn: remove,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["membership"] });
      toast.success(t("حُذف الكوبون", "Coupon deleted"));
    },
    onError: () => toast.error(t("تعذر حذف الكوبون", "Could not delete the coupon")),
  });
  return (
    <div className="mt-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {t("يُستخدم الكوبون مرة واحدة لكل عضو. تُدخل المبالغ وتُعرض هنا بالدرهم الإماراتي، ويراها العضو بالعملة التي يختارها.", "Each member can use a coupon once. Amounts are entered and shown here in AED; members see them in their chosen currency.")}
        </p>
        <Button onClick={() => setEditing("new")}>
          <Plus />
          {t("إضافة كوبون", "Add coupon")}
        </Button>
      </div>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full min-w-[980px] text-sm" data-testid="coupons-table">
          <thead className="bg-muted text-xs text-muted-foreground">
            <tr>
              <th className="p-3 text-start">{t("الرمز", "Code")}</th>
              <th className="p-3 text-start">{t("الخصم", "Discount")}</th>
              <th className="p-3 text-start">{t("قاعدة الاستخدام", "Usage rule")}</th>
              <th className="p-3 text-start">{t("لمن", "For")}</th>
              <th className="p-3 text-start">{t("المدة", "Validity")}</th>
              <th className="p-3 text-start">{t("الحالة", "Status")}</th>
              <th className="p-3 text-start">{t("الإجراءات", "Actions")}</th>
            </tr>
          </thead>
          <tbody>
            {data?.coupons.map((c) => (
              <tr key={c.id} className="border-t">
                <td className="p-3 font-bold tracking-wider" dir="ltr">{c.code}</td>
                <td className="p-3 whitespace-nowrap">
                  {c.discount_type === "percent" ? `${Number(c.value.toFixed(2))}%` : <bdi dir="ltr">{formatMoney(c.value, "AED", lang)}</bdi>}
                </td>
                <td className="p-3">
                  {c.discount_type === "percent" ? (
                    <span className="text-muted-foreground">—</span>
                  ) : (
                    <span className="inline-block rounded-full border px-2 py-0.5 text-xs">
                      {c.usage_rule === "no_excess" ? t(RULES.no_excess.ar, RULES.no_excess.en) : t(RULES.once.ar, RULES.once.en)}
                    </span>
                  )}
                </td>
                <td className="p-3">
                  {c.for_all ? t("جميع الأعضاء", "All members") : <bdi dir="ltr" className="break-all">{c.member_nos.join(", ")}</bdi>}
                </td>
                <td className="p-3 whitespace-nowrap">
                  {c.starts_on || c.expires_on
                    ? `${c.starts_on ? formatIsoToDmy(c.starts_on) : "…"} — ${c.expires_on ? formatIsoToDmy(c.expires_on) : "…"}`
                    : t("مفتوحة", "Open")}
                </td>
                <td className="p-3">{c.active ? t("مفعّل", "Active") : t("موقوف", "Paused")}</td>
                <td className="p-3">
                  <span className="flex gap-1">
                    <Button size="icon" variant="ghost" aria-label={t(`تعديل الكوبون ${c.code}`, `Edit coupon ${c.code}`)} onClick={() => setEditing(c)}>
                      <Pencil />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      disabled={removeMutation.isPending}
                      aria-label={t(`حذف الكوبون ${c.code}`, `Delete coupon ${c.code}`)}
                      onClick={() => {
                        if (window.confirm(t(`حذف الكوبون ${c.code} نهائياً؟`, `Permanently delete coupon ${c.code}?`)))
                          removeMutation.mutate({ data: { id: c.id } });
                      }}
                    >
                      <Trash2 />
                    </Button>
                  </span>
                </td>
              </tr>
            ))}
            {data && !data.coupons.length && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-muted-foreground">{t("لا كوبونات بعد.", "No coupons yet.")}</td>
              </tr>
            )}
            {isPending && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-muted-foreground">{t("جارٍ التحميل…", "Loading…")}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {editing && <CouponDialog coupon={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function CouponDialog({ coupon, onClose }: { coupon: CouponRow | null; onClose: () => void }) {
  const { t, dir } = useLang();
  const queryClient = useQueryClient();
  const [code, setCode] = useState(coupon?.code ?? "");
  const [type, setType] = useState<"percent" | "amount">(coupon?.discount_type === "amount" ? "amount" : "percent");
  const [value, setValue] = useState(coupon ? String(coupon.value) : "");
  const [rule, setRule] = useState<CouponRule | "">(coupon ? (coupon.usage_rule === "no_excess" ? "no_excess" : "once") : "");
  const [forAll, setForAll] = useState(coupon?.for_all ?? false);
  const [members, setMembers] = useState(coupon?.member_nos.join(", ") ?? "");
  const [starts, setStarts] = useState(formatIsoToDmy(coupon?.starts_on));
  const [expires, setExpires] = useState(formatIsoToDmy(coupon?.expires_on));
  const [active, setActive] = useState(coupon?.active ?? true);
  const [note, setNote] = useState(coupon?.note ?? "");
  const save = useServerFn(saveCoupon);
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: async (r) => {
      if (!r.ok) {
        const reasons: Record<string, string> = {
          code: t("الرمز من 3 إلى 30 حرفاً إنجليزياً أو رقماً.", "The code is 3 to 30 English letters or digits."),
          value: t("قيمة الخصم غير صحيحة.", "The discount value is not valid."),
          dates: t("تاريخ الانتهاء قبل تاريخ البداية.", "The end date is before the start date."),
          exists: t("هذا الرمز مستخدم لكوبون آخر.", "This code is used by another coupon."),
          members: t("اكتب رقم عضوية واحداً على الأقل أو اختر «جميع الأعضاء».", "Enter at least one membership number or choose all members."),
          unknown: t(`أرقام عضوية غير موجودة: ${(r.unknown ?? []).join("، ")}`, `Unknown membership numbers: ${(r.unknown ?? []).join(", ")}`),
        };
        toast.error(reasons[r.reason] ?? t("تعذر حفظ الكوبون.", "Could not save the coupon."));
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["membership"] });
      toast.success(t("حُفظ الكوبون", "Coupon saved"));
      onClose();
    },
    onError: () => toast.error(t("تعذر حفظ الكوبون.", "Could not save the coupon.")),
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    const amount = Number(value.replace(",", "."));
    const startsIso = starts.trim() ? parseDmyToIso(starts) : null;
    const expiresIso = expires.trim() ? parseDmyToIso(expires) : null;
    if (!Number.isFinite(amount) || amount <= 0 || (starts.trim() && !startsIso) || (expires.trim() && !expiresIso)) {
      toast.error(t("تحقق من قيمة الخصم والتواريخ.", "Check the discount value and the dates."));
      return;
    }
    if (type === "amount" && !rule) {
      toast.error(t("اختر قاعدة استخدام الكوبون قبل الحفظ.", "Choose a coupon usage rule before saving."));
      return;
    }
    mutation.mutate({
      data: {
        id: coupon?.id ?? null,
        code: code.trim().toUpperCase(),
        discount_type: type,
        value: amount,
        for_all: forAll,
        member_nos: forAll ? "" : members,
        starts_on: startsIso,
        expires_on: expiresIso,
        active,
        note: note.trim(),
        usage_rule: type === "amount" && rule ? rule : "once",
      },
    });
  }
  return (
    <Dialog open onOpenChange={(open) => !open && !mutation.isPending && onClose()}>
      <DialogContent dir={dir} className="left-0 right-0 mx-auto max-h-[90vh] max-w-[calc(100vw-1rem)] translate-x-0 overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{coupon ? t("تعديل الكوبون", "Edit coupon") : t("إضافة كوبون", "Add coupon")}</DialogTitle>
          <DialogDescription>
            {t("لعضو واحد، لعدة أعضاء بفاصلة بين أرقام العضوية، أو للجميع.", "For one member, several members separated by commas, or everyone.")}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" data-testid="coupon-form">
          <label className="grid gap-2 text-sm sm:col-span-2">
            {t("رمز الكوبون", "Coupon code")}
            <Input dir="ltr" required minLength={3} maxLength={30} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
          </label>
          <label className="grid gap-2 text-sm">
            {t("نوع الخصم", "Discount type")}
            <select aria-label={t("نوع الخصم", "Discount type")} className={selectClass} value={type} onChange={(e) => setType(e.target.value === "amount" ? "amount" : "percent")}>
              <option value="percent">{t("نسبة مئوية %", "Percentage %")}</option>
              <option value="amount">{t("مبلغ بالدرهم", "Amount in AED")}</option>
            </select>
          </label>
          <label className="grid gap-2 text-sm">
            {t("قيمة الخصم", "Discount value")}
            <Input dir="ltr" inputMode="decimal" required value={value} onChange={(e) => setValue(e.target.value)} />
          </label>
          <fieldset
            disabled={type !== "amount"}
            className={`grid gap-3 rounded-md border p-3 text-sm sm:col-span-2 ${type === "amount" ? "" : "opacity-60"}`}
            data-testid="coupon-rule"
          >
            <legend className="px-1 text-sm font-medium">{t("عند زيادة قيمة الكوبون على قيمة السلة", "When the coupon is worth more than the cart")}</legend>
            {type === "percent" ? (
              <p className="text-xs text-muted-foreground">{t("ينطبق على كوبونات المبلغ بالدرهم فقط.", "Applies to amount-in-AED coupons only.")}</p>
            ) : (
              <p className="text-xs text-muted-foreground">{t("اختر أحد الخيارين؛ هذا الحقل إلزامي لكوبون المبلغ.", "Choose one option; this is required for an amount coupon.")}</p>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              {(["once", "no_excess"] as const).map((key) => (
                <label
                  key={key}
                  data-testid={`coupon-rule-${key}`}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${rule === key && type === "amount" ? "border-primary bg-primary/5" : "bg-background"}`}
                >
                  <input
                    type="radio"
                    name="coupon-rule"
                    className="mt-1 shrink-0"
                    checked={rule === key}
                    required={type === "amount"}
                    onChange={() => setRule(key)}
                  />
                  <span className="min-w-0">
                    <span className="font-bold">{t(RULES[key].ar, RULES[key].en)}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">{t(RULES[key].hintAr, RULES[key].hintEn)}</span>
                    <span className="mt-2 block text-xs leading-5 text-muted-foreground">{t(RULE_EXAMPLES[key].ar, RULE_EXAMPLES[key].en)}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex items-center gap-3 text-sm sm:col-span-2">
            <Switch checked={forAll} onCheckedChange={setForAll} />
            {t("لجميع الأعضاء", "For all members")}
          </label>
          {!forAll && (
            <label className="grid gap-2 text-sm sm:col-span-2">
              {t("أرقام العضوية (افصل بينها بفاصلة)", "Membership numbers (comma separated)")}
              <Textarea dir="ltr" rows={2} maxLength={5000} placeholder="9742879, 9710501" value={members} onChange={(e) => setMembers(e.target.value)} />
            </label>
          )}
          <div className="grid gap-2 text-sm">
            {t("يبدأ من (اختياري)", "Starts on (optional)")}
            <DateInput value={starts} onChange={setStarts} ariaLabel={t("تاريخ بداية الكوبون", "Coupon start date")} />
          </div>
          <div className="grid gap-2 text-sm">
            {t("ينتهي في (اختياري)", "Ends on (optional)")}
            <DateInput value={expires} onChange={setExpires} ariaLabel={t("تاريخ انتهاء الكوبون", "Coupon end date")} />
          </div>
          <label className="flex items-center gap-3 text-sm sm:col-span-2">
            <Switch checked={active} onCheckedChange={setActive} />
            {t("الكوبون مفعّل", "Coupon is active")}
          </label>
          <label className="grid gap-2 text-sm sm:col-span-2">
            {t("ملاحظة (اختياري)", "Note (optional)")}
            <Input maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <DialogFooter className="gap-2 sm:col-span-2 sm:space-x-0">
            <Button type="button" variant="outline" disabled={mutation.isPending} onClick={onClose}>
              {t("إلغاء", "Cancel")}
            </Button>
            <Button disabled={mutation.isPending}>{mutation.isPending ? t("جارٍ الحفظ…", "Saving…") : t("حفظ الكوبون", "Save coupon")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
