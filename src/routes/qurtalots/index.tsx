import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Shell } from "@/components/geography/shell";
import { Button } from "@/components/ui/button";
import { LotCard } from "@/components/qurta-lots/lot-card";
import { publicLotsOptions } from "@/lib/qurta-lots.queries";
import { publicSouqOptions } from "@/lib/souq.queries";
import { useLang } from "@/lib/i18n";
export const Route = createFileRoute("/qurtalots/")({
  validateSearch: (s): { page?: number } => {
    const p = Number(s["page"]);
    return Number.isInteger(p) && p > 0 ? { page: p } : {};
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
  const { page = 1 } = Route.useSearch();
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
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {data.lots.map((l, i) => (
          <LotCard key={l.id} lot={l} links={data.links} items={market.items} priority={i === 0} />
        ))}
      </div>
      {!data.lots.length && (
        <p className="rounded-xl border bg-card py-20 text-center text-muted-foreground">
          {t("لا توجد مجموعات متاحة حالياً.", "No lots are currently available.")}
        </p>
      )}
      <div className="mt-8 flex items-center justify-between gap-3">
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
    </Shell>
  );
}
