import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Money } from "@/components/storefront/money";
import { useLang } from "@/lib/i18n";
import { lotSummary, lotSchema, type QurtaLot, type LotLink } from "@/lib/qurta-lots";
import type { SouqItem } from "@/lib/souq";
import { salePrice } from "@/lib/souq";
import { saveLot } from "@/lib/qurta-lots.functions";
import { MarketItemSelect } from "./item-select";
export function LotForm({
  lot,
  links,
  items,
  onDone,
}: {
  lot: QurtaLot | null;
  links: LotLink[];
  items: SouqItem[];
  onDone: () => void;
}) {
  const { t } = useLang();
  const cache = useQueryClient();
  const save = useServerFn(saveLot);
  const [ar, setAr] = useState(lot?.name_ar ?? ""),
    [en, setEn] = useState(lot?.name_en ?? ""),
    [code, setCode] = useState(lot?.sort_code ?? ""),
    [discount, setDiscount] = useState(lot?.discount_percent ?? 0),
    [published, setPublished] = useState(lot?.published ?? false);
  const [rows, setRows] = useState(
    lot
      ? links
          .filter((l) => l.lot_id === lot.id)
          .sort((a, b) => a.position - b.position)
          .map((l) => ({ item_id: l.item_id, units: l.units }))
      : [
          { item_id: 0, units: 1 },
          { item_id: 0, units: 1 },
        ],
  );
  const s = lotSummary(
    { id: 0, discount_percent: discount, published, deleted_at: null },
    rows.map((r, i) => ({ lot_id: 0, item_id: r.item_id, units: r.units, position: i })),
    items,
  );
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ["qurta-lots"] });
      toast.success(t("حُفظت المجموعة", "Lot saved"));
      onDone();
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <form
      className="space-y-6 rounded-xl border bg-card p-5"
      onSubmit={(e) => {
        e.preventDefault();
        const parsed = lotSchema.safeParse({
          ...(lot && { id: lot.id }),
          name_ar: ar,
          name_en: en,
          sort_code: code,
          discount_percent: discount,
          published,
          items: rows,
        });
        if (!parsed.success) {
          toast.error(
            t(
              "أكمل الأسماء واختر قطعتين مختلفتين على الأقل وراجع الكمية والخصم.",
              "Enter both names, select at least two distinct items and check quantity and discount.",
            ),
          );
          return;
        }
        mutation.mutate({ data: parsed.data });
      }}
    >
      <h2 className="text-xl font-bold">
        {lot ? t("تعديل المجموعة", "Edit lot") : t("إضافة مجموعة", "Add lot")}
      </h2>
      <div className="grid gap-4 md:grid-cols-3">
        <label className="grid gap-2 text-sm">
          {t("الاسم بالعربية", "Arabic name")}
          <Input required value={ar} onChange={(e) => setAr(e.target.value)} />
        </label>
        <label className="grid gap-2 text-sm">
          {t("الاسم بالإنجليزية", "English name")}
          <Input dir="ltr" required value={en} onChange={(e) => setEn(e.target.value)} />
        </label>
        <label className="grid gap-2 text-sm">
          {t("رمز الترتيب", "Sort code")}
          <Input
            dir="ltr"
            placeholder="A2"
            maxLength={40}
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        </label>
      </div>
      <p className="text-xs text-muted-foreground">
        {t(
          "الترتيب تصاعدي: A2 ثم A10 ثم B1. الكمية أدناه عدد القطع من كل عملة في المجموعة الواحدة؛ المخزون مرتبط بالسوق.",
          "Ascending order: A2, A10, B1. Units below are banknotes per lot; stock is linked to the market.",
        )}
      </p>
      <div className="space-y-3">
        {rows.map((r, index) => {
          const item = items.find((i) => i.id === r.item_id);
          return (
            <div
              key={index}
              className="grid items-end gap-3 rounded-lg border p-3 md:grid-cols-[minmax(0,1fr)_130px_150px_auto]"
            >
              <div className="min-w-0 space-y-2">
                <p className="text-xs">{t("رمز قطعة السوق", "Market item code")}</p>
                <MarketItemSelect
                  value={r.item_id}
                  items={items}
                  excluded={rows.map((r) => r.item_id)}
                  onChange={(id) =>
                    setRows(rows.map((x, i) => (i === index ? { ...x, item_id: id } : x)))
                  }
                />
              </div>
              <label className="grid gap-2 text-xs">
                {t("عدد القطع في المجموعة", "Units per lot")}
                <Input
                  type="number"
                  min={1}
                  max={1000}
                  value={r.units}
                  onChange={(e) =>
                    setRows(
                      rows.map((x, i) =>
                        i === index ? { ...x, units: Number(e.target.value) } : x,
                      ),
                    )
                  }
                />
              </label>
              <div className="text-sm">
                {item && (
                  <>
                    <Money value={salePrice(item) * r.units} />
                    <p className="text-xs text-muted-foreground">
                      {t(`المخزون ${item.stock}`, `Stock ${item.stock}`)}
                    </p>
                    {(!item.published || item.sold || item.stock === 0) && (
                      <p className="text-xs text-destructive">
                        {t("غير متاحة حالياً", "Currently unavailable")}
                      </p>
                    )}
                  </>
                )}
              </div>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={t("حذف العملة", "Remove banknote")}
                onClick={() => setRows(rows.filter((_, i) => i !== index))}
              >
                <Trash2 />
              </Button>
            </div>
          );
        })}
      </div>
      <Button
        type="button"
        variant="outline"
        onClick={() => setRows([...rows, { item_id: 0, units: 1 }])}
      >
        <Plus />
        {t("إضافة عملة", "Add banknote")}
      </Button>
      <div className="grid gap-4 rounded-xl border border-primary/20 bg-primary/5 p-5 sm:grid-cols-3">
        <div>
          <p className="text-sm">{t("مجموع الأسعار المعروضة", "Normal price")}</p>
          <Money value={s.normal} className="text-lg font-bold" />
        </div>
        <label className="grid gap-2 text-sm">
          {t("نسبة خصم المجموعة (%)", "Lot discount (%)")}
          <Input
            type="number"
            min={0}
            max={100}
            step="0.01"
            value={discount}
            onChange={(e) => setDiscount(Number(e.target.value))}
          />
        </label>
        <div>
          <p className="text-sm">{t("سعر المجموعة بعد الخصم", "Lot price")}</p>
          <Money value={s.price} className="text-lg font-bold text-gold" />
          <p className="text-xs">{t(`متبقي ${s.stock} مجموعة`, `Remaining: ${s.stock} lots`)}</p>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        {t(
          "الخصم يُطبق مرة واحدة على مجموع أسعار البيع الحالية في السوق؛ أسعار القطع المفردة لا تتغير.",
          "The discount is applied once to the sum of current market sale prices; individual item prices stay unchanged.",
        )}
      </p>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={published}
          onChange={(e) => setPublished(e.target.checked)}
        />
        {t("عرض المجموعة للزائر", "Show lot to visitors")}
      </label>
      {published && !s.visible && (
        <p className="text-sm text-destructive">
          {t(
            "ستبقى المجموعة مخفية حتى تتوفر عملتان مختلفتان على الأقل وبكمية تكفي مجموعة كاملة.",
            "This lot stays hidden until at least two different banknotes and enough stock for a full lot are available.",
          )}
        </p>
      )}
      <div className="flex gap-3">
        <Button disabled={mutation.isPending} type="submit">
          {t("حفظ المجموعة", "Save lot")}
        </Button>
        <Button type="button" variant="outline" onClick={onDone}>
          {t("إلغاء", "Cancel")}
        </Button>
      </div>
    </form>
  );
}
