import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Pencil, Archive, Search } from "lucide-react";
import { toast } from "sonner";
import { Shell } from "@/components/geography/shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Pagination } from "@/components/geography/pagination";
import { countrySearchNames, pageItems } from "@/lib/geography";
import { adminGeographyOptions } from "@/lib/geography.queries";
import { adminSouqOptions } from "@/lib/souq.queries";
import { adminNotesOptions } from "@/lib/qurtapedia.queries";
import { archiveSouqItem } from "@/lib/souq.functions";
import { type SouqItem, matchesAdminSouqSearch, salePrice } from "@/lib/souq";
import { useLang } from "@/lib/i18n";
import { useCurrency, formatMoney } from "@/lib/currency";
import { ItemForm } from "./item-form";
export function AdminMarket() {
  const { data: market } = useSuspenseQuery(adminSouqOptions),
    { data: notes } = useSuspenseQuery(adminNotesOptions),
    { data: geography } = useSuspenseQuery(adminGeographyOptions);
  const { t, pick } = useLang();
  const { currency } = useCurrency();
  const { lang } = useLang();
  const cache = useQueryClient();
  const archive = useServerFn(archiveSouqItem);
  const [editing, setEditing] = useState<SouqItem | null | undefined>(),
    [deleting, setDeleting] = useState<SouqItem | null>(null),
    [search, setSearch] = useState(""),
    [page, setPage] = useState(1),
    [busy, setBusy] = useState(false);
  async function refresh() {
    await cache.invalidateQueries({ queryKey: ["souq"] });
  }
  const countryById = new Map(geography.countries.map((c) => [c.id, c]));
  const rows = market.items.filter((i) => {
    const note = notes.find((n) => n.id === i.qurtapedia_id);
    const country = note ? countryById.get(note.country_id) : undefined;
    return matchesAdminSouqSearch(i, note, country ? countrySearchNames(country) : [], search);
  });
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / 25)));
  return (
    <Shell active="souq">
      {editing !== undefined ? (
        <ItemForm
          item={editing}
          notes={notes}
          headlines={market.headlines}
          grades={market.grades}
          conditions={market.conditions}
          details={market.privateDetails.find((d) => d.item_id === editing?.id)}
          onCancel={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            void refresh();
          }}
        />
      ) : (
        <>
          <div className="flex flex-wrap justify-between gap-4">
            <div>
              <span className="text-xs text-gold">{t("لوحة الإدارة", "ADMINISTRATION")}</span>
              <h1 className="mt-2 text-3xl font-bold">
                {t("سوق قرطاس", "Souq Qurtas")}
              </h1>
            </div>
            <Button onClick={() => setEditing(null)}>
              <Plus />
              {t("إضافة قطعة", "Add item")}
            </Button>
          </div>
          <nav className="my-6 flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link to="/souq-headlines">{t("عناوين البطاقات", "Card headlines")}</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/souq-grades">{t("درجات الكفاءة", "Grades")}</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/souq-conditions">{t("رموز الحالة", "Condition tags")}</Link>
            </Button>
            <Button asChild variant="ghost">
              <Link to="/souq">{t("عرض سوق قرطاس", "View Souq Qurtas")}</Link>
            </Button>
          </nav>
          <div className="flex items-center gap-3 border-y py-4">
            <Search className="size-4 text-muted-foreground" />
            <Input
              className="max-w-lg"
              aria-label={t("البحث في قطع السوق", "Search market items")}
              placeholder={t(
                "رمز القطعة أو الرقم التسلسلي أو Q-ID أو اسم البلد",
                "Item code, serial, Q-ID or country name",
              )}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <Pagination total={rows.length} page={current} onChange={setPage} />
          <div className="overflow-x-auto rounded-md border">
            <table className="data-table w-full text-start text-sm">
              <thead>
                <tr>
                  {[
                    t("القطعة", "Item"),
                    t("السعر", "Price"),
                    t("المخزون", "Stock"),
                    t("الحالة", "Status"),
                    t("الزيارات", "Views"),
                    t("إجراءات", "Actions"),
                  ].map((s) => (
                    <th key={s} className="text-start">
                      {s}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageItems(rows, current).map((i) => (
                  <tr key={i.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <img src={i.front_face} alt="" className="h-12 w-20 object-contain" />
                        <div>
                          <p dir="ltr" className="font-semibold">
                            {i.order_code}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {pick(
                              notes.find((n) => n.id === i.qurtapedia_id)?.name_ar,
                              notes.find((n) => n.id === i.qurtapedia_id)?.name_en,
                            )}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td>{formatMoney(salePrice(i), currency, lang)}</td>
                    <td>{i.stock}</td>
                    <td>
                      {i.is_demo
                        ? t("نموذج عرض", "Sample")
                        : i.sold
                          ? t("تم البيع", "Sold")
                          : i.published
                            ? t("منشورة", "Published")
                            : t("مسودة", "Draft")}
                    </td>
                    <td className="text-destructive">
                      {market.privateDetails.find((p) => p.item_id === i.id)?.views_count ?? 0}
                    </td>
                    <td>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={t(`تعديل ${i.order_code}`, `Edit ${i.order_code}`)}
                          onClick={() => setEditing(i)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={t(`أرشفة ${i.order_code}`, `Archive ${i.order_code}`)}
                          onClick={() => setDeleting(i)}
                        >
                          <Archive />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && (
              <p className="p-12 text-center text-muted-foreground">
                {t("لا توجد قطع", "No items")}
              </p>
            )}
          </div>
        </>
      )}
      <Dialog
        open={Boolean(deleting)}
        onOpenChange={(v) => {
          if (!busy && !v) setDeleting(null);
        }}
      >
        <DialogContent>
          <DialogTitle>{t("أرشفة القطعة؟", "Archive item?")}</DialogTitle>
          <DialogDescription>
            {t(
              "ستُخفى من السوق مع الاحتفاظ بسجلها.",
              "The item will be hidden from the market and its record retained.",
            )}
          </DialogDescription>
          <div className="flex gap-2">
            <Button
              disabled={busy}
              variant="destructive"
              onClick={async () => {
                if (!deleting) return;
                setBusy(true);
                try {
                  await archive({ data: deleting.id });
                  setDeleting(null);
                  await refresh();
                } catch {
                  toast.error(t("تعذرت الأرشفة", "Could not archive"));
                } finally {
                  setBusy(false);
                }
              }}
            >
              {t("أرشفة", "Archive")}
            </Button>
            <Button disabled={busy} variant="outline" onClick={() => setDeleting(null)}>
              {t("إلغاء", "Cancel")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Shell>
  );
}
