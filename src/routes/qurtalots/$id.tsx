import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Shell } from "@/components/geography/shell";
import { Button } from "@/components/ui/button";
import { LotCard } from "@/components/qurta-lots/lot-card";
import { MarketCard } from "@/components/souq/market-card";
import { publicLotsOptions } from "@/lib/qurta-lots.queries";
import { publicSouqOptions } from "@/lib/souq.queries";
import { publicNotesOptions } from "@/lib/qurtapedia.queries";
import { publicGeographyOptions } from "@/lib/geography.queries";
import { lotSummary } from "@/lib/qurta-lots";
import { addCartEntry } from "@/lib/souq";
import { useCart, useSouqAccess } from "@/components/souq/cart-context";
import { useLang } from "@/lib/i18n";
export const Route = createFileRoute("/qurtalots/$id")({
  loader: async ({ context, params }) => {
    const id = Number(params.id);
    if (!Number.isInteger(id) || id < 1) throw notFound();
    const [data] = await Promise.all([
      context.queryClient.ensureQueryData(publicLotsOptions({ ids: [id] })),
      context.queryClient.ensureQueryData(publicSouqOptions),
      context.queryClient.ensureQueryData(publicNotesOptions),
      context.queryClient.ensureQueryData(publicGeographyOptions),
    ]);
    const lot = data.lots[0];
    if (!lot) throw notFound();
    return lot;
  },
  head: ({ loaderData: l }) => {
    const title = `${l?.name_ar ?? "مجموعة قرطاس"} | QurtaLots`;
    const description = "محتويات مجموعة العملات وأسعارها وصورها في قرطاس.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  errorComponent: () => <p>تعذر تحميل المجموعة / Could not load lot</p>,
  notFoundComponent: () => (
    <div className="p-10">
      المجموعة غير متاحة / Lot unavailable <Link to="/qurtalots">مجموعة قرطاس / QurtaLots</Link>
    </div>
  ),
  component: Page,
});
function Page() {
  const lot = Route.useLoaderData();
  const { data } = useSuspenseQuery(publicLotsOptions({ ids: [lot.id] }));
  const { data: market } = useSuspenseQuery(publicSouqOptions);
  const { data: notes } = useSuspenseQuery(publicNotesOptions);
  const { data: geo } = useSuspenseQuery(publicGeographyOptions);
  const { data: access } = useSouqAccess();
  const { t, pick } = useLang();
  const cart = useCart();
  const s = lotSummary(lot, data.links, market.items);
  return (
    <Shell active="lots" publicView>
      <Button asChild variant="ghost">
        <Link to="/qurtalots">{t("العودة إلى المجموعات", "Back to lots")}</Link>
      </Button>
      <h1 className="my-5 text-3xl font-bold text-gold">{pick(lot.name_ar, lot.name_en)}</h1>
      <div className="mb-8 max-w-xl">
        <LotCard lot={lot} links={data.links} items={market.items} priority />
      </div>
      <h2 className="mb-5 text-xl font-bold">{t("محتويات المجموعة", "Lot contents")}</h2>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {s.rows.map((r) => {
          const note = notes.find((n) => n.id === r.item.qurtapedia_id);
          return note ? (
            <div key={r.item.id}>
              <p className="mb-2 text-xs text-muted-foreground">
                {t(`عدد القطع ضمن المجموعة: ${r.units}`, `Units per lot: ${r.units}`)}
              </p>
              <MarketCard
                item={r.item}
                note={note}
                country={geo.countries.find((c) => c.id === note.country_id)}
                headlines={market.headlines}
                grades={market.grades}
                conditions={market.conditions}
                admin={access?.admin ?? false}
                from="lots"
                lotId={lot.id}
                onVisit={() => {}}
                onAdd={() => {
                  cart.setEntries(addCartEntry(cart.entries, r.item));
                  cart.setOpen(true);
                }}
              />
            </div>
          ) : null;
        })}
      </div>
    </Shell>
  );
}
