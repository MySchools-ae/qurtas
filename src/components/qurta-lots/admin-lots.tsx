import { useState } from "react";
import { Link, getRouteApi } from "@tanstack/react-router";
import { useMutation, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Pencil, Archive } from "lucide-react";
import { toast } from "sonner";
import { Shell } from "@/components/geography/shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Money } from "@/components/storefront/money";
import { useLang } from "@/lib/i18n";
import { adminLotsOptions } from "@/lib/qurta-lots.queries";
import { adminSouqOptions } from "@/lib/souq.queries";
import { lotSummary, type QurtaLot } from "@/lib/qurta-lots";
import { archiveLot, sellLot, cancelLotSale } from "@/lib/qurta-lots.functions";
import { LotForm } from "./lot-form";
const route = getRouteApi("/_authenticated/qurtalots-admin");
export function AdminLots() {
  const { page = 1 } = route.useSearch();
  const navigate = route.useNavigate();
  const { data } = useSuspenseQuery(adminLotsOptions(page));
  const { data: market } = useSuspenseQuery(adminSouqOptions);
  const { t, pick } = useLang();
  const cache = useQueryClient();
  const [editing, setEditing] = useState<QurtaLot | null | undefined>(),
    [selling, setSelling] = useState<QurtaLot | null>(null),
    [deleting, setDeleting] = useState<QurtaLot | null>(null),
    [cancelId, setCancelId] = useState<number | null>(null),
    [buyer, setBuyer] = useState(""),
    [quantity, setQuantity] = useState(1);
  const archive = useServerFn(archiveLot),
    sell = useServerFn(sellLot),
    cancel = useServerFn(cancelLotSale);
  async function refresh() {
    await Promise.all([
      cache.invalidateQueries({ queryKey: ["qurta-lots"] }),
      cache.invalidateQueries({ queryKey: ["souq"] }),
      cache.invalidateQueries({ queryKey: ["membership"] }),
    ]);
  }
  const archiveMutation = useMutation({
    mutationFn: archive,
    onSuccess: async () => {
      setDeleting(null);
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });
  const sellMutation = useMutation({
    mutationFn: sell,
    onSuccess: async () => {
      setSelling(null);
      await refresh();
      toast.success(
        t(
          "سُجّل البيع وحُدث المخزون ومكافآت العضو",
          "Sale recorded; stock and member rewards updated",
        ),
      );
    },
    onError: (e) => toast.error(e.message),
  });
  const cancelMutation = useMutation({
    mutationFn: cancel,
    onSuccess: async () => {
      setCancelId(null);
      await refresh();
      toast.success(
        t(
          "أُلغي البيع وأُعيد المخزون وخُصمت نقاطه",
          "Sale cancelled; stock restored and its points removed",
        ),
      );
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <Shell active="lots">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-gold">{t("لوحة الإدارة", "ADMINISTRATION")}</p>
          <h1 className="text-3xl font-bold">{t("مجموعة قرطاس", "QurtaLots")}</h1>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link to="/qurtalots">{t("عرض المجموعات", "View lots")}</Link>
          </Button>
          <Button onClick={() => setEditing(null)}>
            <Plus />
            {t("إضافة مجموعة", "Add lot")}
          </Button>
        </div>
      </div>
      {editing !== undefined ? (
        <LotForm
          lot={editing}
          links={data.links}
          items={market.items}
          onDone={() => setEditing(undefined)}
        />
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              [t("المجموعات", "Lots"), data.stats.total],
              [t("العملات المرتبطة", "Linked banknotes"), data.stats.coins],
              [t("المجموعات المعروضة", "Visible lots"), data.stats.visible],
              [t("المجموعات المحجوبة", "Hidden lots"), data.stats.total - data.stats.visible],
            ].map(([name, n]) => (
              <div key={name} className="rounded-lg border bg-card p-5">
                <p className="text-xs text-muted-foreground">{name}</p>
                <p className="mt-2 text-2xl font-bold text-gold">{n}</p>
              </div>
            ))}
          </div>
          <p className="mb-3 text-sm text-muted-foreground">
            {t(
              "ترتيب تصاعدي حسب الرمز: A2، A10، B1. المجموعة ذات أقل من عملتين متاحتين تُخفى تلقائياً.",
              "Ascending code order: A2, A10, B1. Lots with fewer than two available banknotes are hidden automatically.",
            )}
          </p>
          <div className="overflow-x-auto rounded-lg border bg-card">
            <table className="w-full text-start text-sm">
              <thead className="bg-muted/50">
                <tr>
                  {[
                    t("رمز الترتيب ↑", "Sort code ↑"),
                    t("اسم المجموعة", "Lot name"),
                    t("العملات", "Banknotes"),
                    t("السعر الأصلي", "Normal price"),
                    t("الخصم", "Discount"),
                    t("سعر المجموعة", "Lot price"),
                    t("المتبقي", "Remaining"),
                    t("الحالة", "Status"),
                    t("الإجراءات", "Actions"),
                  ].map((h) => (
                    <th key={h} className="whitespace-nowrap p-3 text-start">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.lots.map((l) => {
                  const s = lotSummary(l, data.links, market.items);
                  return (
                    <tr key={l.id} className="border-t">
                      <td className="p-3">
                        <bdi>{l.sort_code}</bdi>
                      </td>
                      <td className="p-3">
                        <div lang="ar">
                          <bdi dir="rtl">{l.name_ar}</bdi>
                        </div>
                        <div lang="en" className="mt-1 text-xs text-muted-foreground">
                          <bdi dir="ltr">{l.name_en}</bdi>
                        </div>
                      </td>
                      <td className="p-3">{s.rows.length}</td>
                      <td className="p-3">
                        <Money value={s.normal} />
                      </td>
                      <td className="p-3">{l.discount_percent}%</td>
                      <td className="p-3">
                        <Money value={s.price} />
                      </td>
                      <td className="p-3">{s.stock}</td>
                      <td className={`p-3 ${l.published && !s.visible ? "text-destructive" : ""}`}>
                        {s.visible
                          ? t("معروضة", "Visible")
                          : l.published
                            ? t("مخزون غير كافٍ", "Insufficient stock")
                            : t("محجوبة", "Hidden")}
                      </td>
                      <td className="p-3">
                        <TooltipProvider delayDuration={200}>
                          <div className="flex gap-1">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  aria-label={t("تعديل المجموعة", "Edit lot")}
                                  onClick={() => setEditing(l)}
                                >
                                  <Pencil />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>{t("تعديل المجموعة", "Edit lot")}</TooltipContent>
                            </Tooltip>
                            <Button
                              variant="outline"
                              disabled={!s.visible}
                              onClick={() => {
                                setSelling(l);
                                setBuyer("");
                                setQuantity(1);
                              }}
                            >
                              {t("تسجيل بيع", "Record sale")}
                            </Button>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  aria-label={t("أرشفة المجموعة", "Archive lot")}
                                  onClick={() => setDeleting(l)}
                                >
                                  <Archive />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>{t("أرشفة المجموعة", "Archive lot")}</TooltipContent>
                            </Tooltip>
                          </div>
                        </TooltipProvider>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!data.lots.length && (
              <p className="p-12 text-center text-muted-foreground">
                {t(
                  "لم تُضف مجموعات بعد. ابدأ بإنشاء مجموعتك الأولى.",
                  "No lots yet. Create your first collection.",
                )}
              </p>
            )}
          </div>
          <div className="mt-4 flex items-center justify-between gap-3">
            <Button
              variant="outline"
              disabled={page === 1}
              onClick={() => void navigate({ to: ".", search: { page: page - 1 } })}
            >
              {t("السابق", "Previous")}
            </Button>
            <span className="text-sm">
              {t(`صفحة ${page} · ${data.total} مجموعة`, `Page ${page} · ${data.total} lots`)}
            </span>
            <Button
              variant="outline"
              disabled={page * 24 >= data.total}
              onClick={() => void navigate({ to: ".", search: { page: page + 1 } })}
            >
              {t("التالي", "Next")}
            </Button>
          </div>
          {data.sales.length > 0 && (
            <section className="mt-8">
              <h2 className="mb-4 text-xl font-bold">
                {t("آخر مبيعات المجموعات", "Recent lot sales")}
              </h2>
              <div className="overflow-x-auto rounded-lg border bg-card">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      {[
                        t("رقم البيع", "Sale no."),
                        t("المجموعة", "Lot"),
                        t("رقم عضوية المشتري", "Buyer member no."),
                        t("الكمية", "Quantity"),
                        t("الصافي", "Net"),
                        t("الحالة", "Status"),
                      ].map((h) => (
                        <th key={h} className="p-3 text-start">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.sales.map((s) => (
                      <tr key={s.id} className="border-t">
                        <td className="p-3">{s.id}</td>
                        <td className="p-3">{s.lot_id}</td>
                        <td className="p-3">
                          <bdi>{s.buyer_member_no}</bdi>
                        </td>
                        <td className="p-3">{s.quantity}</td>
                        <td className="p-3">
                          <Money value={s.total} />
                        </td>
                        <td className="p-3">
                          {s.cancelled_at ? (
                            t("ملغى", "Cancelled")
                          ) : (
                            <Button variant="outline" size="sm" onClick={() => setCancelId(s.id)}>
                              {t("إلغاء البيع", "Cancel sale")}
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
      <Dialog
        open={Boolean(selling)}
        onOpenChange={(v) => {
          if (!v) setSelling(null);
        }}
      >
        <DialogContent>
          <DialogTitle>{t("تأكيد بيع المجموعة", "Confirm lot sale")}</DialogTitle>
          <DialogDescription>
            {selling ? pick(selling.name_ar, selling.name_en) : ""} ·{" "}
            {t(
              "سيُنقص مخزون كل قطعة مرة واحدة، وتُحتسب المكافآت على صافي المجموعة بعد الخصم.",
              "Stock is deducted once per item; rewards use the discounted lot total.",
            )}
          </DialogDescription>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (selling) sellMutation.mutate({ data: { id: selling.id, quantity, buyer } });
            }}
          >
            <label className="grid gap-2 text-sm">
              {t("عدد المجموعات المباعة", "Lots sold")}
              <Input
                type="number"
                min={1}
                max={selling ? lotSummary(selling, data.links, market.items).stock : 1}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
              />
            </label>
            <label className="grid gap-2 text-sm">
              {t("رقم عضوية المشتري", "Buyer member no.")}
              <Input
                dir="ltr"
                value={buyer}
                maxLength={50}
                onChange={(e) => setBuyer(e.target.value)}
              />
            </label>
            <p className="text-xs text-muted-foreground">
              {t(
                "اترك الرقم فارغاً لبيع لغير عضو؛ لا تُضاف نقاط حينها.",
                "Leave blank for a non-member sale; no points are awarded.",
              )}
            </p>
            {selling && (
              <Money
                value={lotSummary(selling, data.links, market.items).price * quantity}
                className="text-xl font-bold text-gold"
              />
            )}
            <Button type="submit" disabled={sellMutation.isPending}>
              {t("تأكيد البيع", "Confirm sale")}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={Boolean(deleting)}
        onOpenChange={(v) => {
          if (!v) setDeleting(null);
        }}
      >
        <DialogContent>
          <DialogTitle>{t("أرشفة المجموعة؟", "Archive lot?")}</DialogTitle>
          <DialogDescription>
            {t(
              "ستُخفى المجموعة دون حذف العملات أو سجل المبيعات.",
              "The lot is hidden without deleting banknotes or sale history.",
            )}
          </DialogDescription>
          <Button
            disabled={archiveMutation.isPending}
            onClick={() => {
              if (deleting) archiveMutation.mutate({ data: deleting.id });
            }}
          >
            {t("تأكيد الأرشفة", "Confirm archive")}
          </Button>
        </DialogContent>
      </Dialog>
      <Dialog
        open={cancelId !== null}
        onOpenChange={(v) => {
          if (!v) setCancelId(null);
        }}
      >
        <DialogContent>
          <DialogTitle>{t("إلغاء بيع المجموعة؟", "Cancel lot sale?")}</DialogTitle>
          <DialogDescription>
            {t(
              "سيُعاد المخزون وتُسحب نقاط هذا البيع. إلغاء طلب السلة وخصوماته منفصل في الأرصدة والمكافآت.",
              "Stock is restored and this sale's points removed. Cancel any cart order deductions separately in balances and rewards.",
            )}
          </DialogDescription>
          <Button
            disabled={cancelMutation.isPending}
            onClick={() => {
              if (cancelId !== null) cancelMutation.mutate({ data: cancelId });
            }}
          >
            {t("تأكيد الإلغاء", "Confirm cancellation")}
          </Button>
        </DialogContent>
      </Dialog>
    </Shell>
  );
}
