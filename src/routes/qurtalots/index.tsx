import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Shell } from "@/components/geography/shell";
import { LayoutGrid, Rows3 } from "lucide-react";
import { Table, TableHeader, TableHead, TableRow, TableBody } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { LotCard } from "@/components/qurta-lots/lot-card";
import { publicLotsOptions } from "@/lib/qurta-lots.queries";
import { publicSouqOptions } from "@/lib/souq.queries";
import { useLang } from "@/lib/i18n";
export const Route = createFileRoute("/qurtalots/")({
  validateSearch: (s): { page?: number; view?: "table" } => {
    const p = Number(s["page"]);
    return {
      ...(Number.isInteger(p) && p > 0 ? { page: p } : {}),
      ...(s["view"] === "table" ? { view: "table" as const } : {}),
    };
  },
  loaderDeps: ({ search }) => ({ page: search.page ?? 1 }),
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(publicLotsOptions({ page: deps.page })),
      context.queryClient.ensureQueryData(publicSouqOptions),
    ]);
  },
  head: () => ({
    meta: [
      { title: "مجموعة قرطاس | QurtaLots" },
      {
        name: "description",
        content: "حزم مختارة من العملات الورقية، صور المحتويات وأسعار مخفضة على مجموع العملات.",
      },
      { property: "og:title", content: "مجموعة قرطاس | QurtaLots" },
      {
        property: "og:description",
        content: "اقتَنِ مجموعة متكاملة من العملات الورقية بسعر مخفض.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: () => <p>تعذر تحميل المجموعات / Could not load lots</p>,
  notFoundComponent: () => <p>الصفحة غير موجودة / Page not found</p>,
  component: Page,
});
function Page() {
  const { page = 1, view = "grid" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(publicLotsOptions({ page }));
  const { data: market } = useSuspenseQuery(publicSouqOptions);
  const { t } = useLang();
  return (
    <Shell active="lots" publicView>
      <div className="mb-8 border-b border-gold/20 pb-7">
        <p className="mb-2 text-xs tracking-widest text-gold">QURTALOTS</p>
        <h1 className="text-3xl font-bold">{t("مجموعة قرطاس", "QurtaLots")}</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          {t(
            "مجموعات مختارة بعناية، وتوفير على مجموع أسعار العملات.",
            "Carefully curated banknote collections, with savings on the combined price.",
          )}
        </p>
      </div>
      <div
        className="mb-5 flex justify-end gap-1"
        role="group"
        aria-label={t("طريقة العرض", "View mode")}
      >
        <Button
          size="icon"
          variant={view === "grid" ? "default" : "outline"}
          aria-label={t("عرض المربعات", "Grid view")}
          title={t("عرض المربعات", "Grid view")}
          aria-pressed={view === "grid"}
          onClick={() => void navigate({ to: ".", search: { page } })}
        >
          <LayoutGrid />
        </Button>
        <Button
          size="icon"
          variant={view === "table" ? "default" : "outline"}
          aria-label={t("عرض الجدول", "Table view")}
          title={t("عرض الجدول", "Table view")}
          aria-pressed={view === "table"}
          onClick={() => void navigate({ to: ".", search: { page, view: "table" } })}
        >
          <Rows3 />
        </Button>
      </div>
      {view === "table" ? (
        <div className="min-w-0 overflow-hidden rounded-xl border border-gold/30 bg-card">
          <Table aria-label={t("مجموعة قرطاس", "QurtaLots")} className="[&_th]:text-start">
            <TableHeader>
              <TableRow>
                <TableHead>{t("الصورة", "Image")}</TableHead>
                <TableHead>{t("المجموعة", "Lot")}</TableHead>
                <TableHead>{t("عدد العملات المعروضة", "Banknotes on display")}</TableHead>
                <TableHead>{t("الخصم", "Discount")}</TableHead>
                <TableHead>{t("السعر", "Price")}</TableHead>
                <TableHead>{t("الإجراءات", "Actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.lots.map((l, i) => (
                <LotCard
                  key={l.id}
                  lot={l}
                  links={data.links}
                  items={market.items}
                  priority={i === 0}
                  view="table"
                />
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {data.lots.map((l, i) => (
            <LotCard
              key={l.id}
              lot={l}
              links={data.links}
              items={market.items}
              priority={i === 0}
            />
          ))}
        </div>
      )}
      {!data.lots.length && (
        <p className="rounded-xl border bg-card py-20 text-center text-muted-foreground">
          {t("لا توجد مجموعات متاحة حالياً.", "No lots are currently available.")}
        </p>
      )}
      <div className="mt-8 flex items-center justify-between gap-3">
        <Button
          variant="outline"
          disabled={page === 1}
          onClick={() =>
            void navigate({
              to: ".",
              search: { page: page - 1, ...(view === "table" ? { view } : {}) },
            })
          }
        >
          {t("السابق", "Previous")}
        </Button>
        <span className="text-sm">
          {t(`صفحة ${page} · ${data.total} مجموعة`, `Page ${page} · ${data.total} lots`)}
        </span>
        <Button
          variant="outline"
          disabled={page * 24 >= data.total}
          onClick={() =>
            void navigate({
              to: ".",
              search: { page: page + 1, ...(view === "table" ? { view } : {}) },
            })
          }
        >
          {t("التالي", "Next")}
        </Button>
      </div>
    </Shell>
  );
}
