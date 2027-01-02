import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { publicSouqOptions } from "@/lib/souq.queries";
import { addCartEntry, canPurchase, type SouqItem } from "@/lib/souq";
import { readStoredCart, recordSouqVisit, writeStoredCart } from "@/lib/souq-cart";
import { MarketCard } from "@/components/souq/market-card";
import { publicNotesOptions } from "@/lib/qurtapedia.queries";
import { publicGeographyOptions } from "@/lib/geography.queries";
import { issueTypeLabel, noteImages, videoEmbed } from "@/lib/qurtapedia";
import { displayBanknoteIssueDate } from "@/lib/date";
import { Shell } from "@/components/geography/shell";
import { CountryIdentityBadges } from "@/components/geography/country-identity-badges";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";
import { ImageViewer } from "@/components/qurtapedia/image-viewer";
import { SafeArticle } from "@/components/qurtapedia/safe-article";
import { hasDisplayContent } from "@/lib/display-content";
import { publicLotsOptions } from "@/lib/qurta-lots.queries";
import { LotCard } from "@/components/qurta-lots/lot-card";
import { AlbumToggle } from "@/components/album/album-toggle";
import { useAlbumIds } from "@/lib/album.queries";
import { NoteRating } from "@/components/qurtapedia/note-rating";
import { useNoteRatings } from "@/lib/note-ratings.queries";
export const Route = createFileRoute("/qurtapedia/$slug")({
  validateSearch: (search): { from?: "souq" | "home" | "lots"; lot?: number } => {
    const from = search["from"];
    const lot = Number(search["lot"]);
    return { ...(from === "souq" || from === "home" || from === "lots" ? { from } : {}), ...(Number.isInteger(lot) && lot > 0 ? { lot } : {}) };
  },
  loader: async ({ context, params }) => {
    const [notes] = await Promise.all([
      context.queryClient.ensureQueryData(publicNotesOptions),
      context.queryClient.ensureQueryData(publicGeographyOptions),
      context.queryClient.ensureQueryData(publicSouqOptions),
    ]);
    const note = notes.find((n) => n.slug === params.slug);
    if (!note) throw notFound();
    await context.queryClient.ensureQueryData(publicLotsOptions({ note: note.id }));
    return note;
  },
  head: ({ loaderData: n }) => {
    const title = n?.meta_title || `${n?.q_id || "عملة ورقية"} | موسوعة قرطاس`;
    const description =
      n?.meta_description ||
      `مواصفات عملة ${n?.q_id || ""} وصورها وتفاصيل التصميم وعناصر الأمان في قرطاس.`;
    const image = n?.front_face;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(image?.startsWith("https://")
          ? [
              { property: "og:image", content: image },
              { name: "twitter:image", content: image },
            ]
          : []),
      ],
    };
  },
  component: Page,
});
function Page() {
  const n = Route.useLoaderData(),
    { data: notes } = useSuspenseQuery(publicNotesOptions),
    { data: geography } = useSuspenseQuery(publicGeographyOptions),
    { data: market } = useSuspenseQuery(publicSouqOptions),
    { data: lots } = useSuspenseQuery(publicLotsOptions({ note: n.id })),
    { from, lot } = Route.useSearch(),
    { isAr, t, pick } = useLang();
  const marketItems = market.items.filter(
    (item) => item.qurtapedia_id === n.id && canPurchase(item),
  );
  function addToCart(item: SouqItem) {
    writeStoredCart(addCartEntry(readStoredCart(), item));
    toast.success(t("أضيفت القطعة إلى العربة", "Added to your cart"));
  }
  const [selected, setSelected] = useState<number | null>(null);
  const album = useAlbumIds();
  const noteRatings = useNoteRatings([n.id]);
  const country = geography.countries.find((c) => c.id === n.country_id);
  const countryNotesCount = country
    ? notes.filter((item) => item.country_id === country.id).length
    : 0;
  const images = [
    ...(n.front_face ? [{ url: n.front_face, label: t("الوجه الأمامي", "Front Face") }] : []),
    ...(n.back_face ? [{ url: n.back_face, label: t("الوجه الخلفي", "Back Face") }] : []),
    ...noteImages(n.additional_images).map((i) => ({
      url: i.url,
      label: pick(i.label_ar, i.label_en) || t("صورة إضافية", "Additional image"),
    })),
  ];
  const embed = videoEmbed(n.video_provider || "", n.video_link || "");
  return (
    <Shell active="public-qurtapedia" publicView>
      <Button asChild variant="ghost">
        {from === "lots" && lot ? (
          <Link to="/qurtalots/$id" params={{ id: String(lot) }}>{t("العودة إلى المجموعة", "Back to lot")}</Link>
        ) : from === "souq" ? (
          <Link to="/souq">{t("العودة إلى سوق قرطاس", "Back to QurtaShop")}</Link>
        ) : from === "home" ? (
          <Link to="/">{t("العودة إلى الصفحة الرئيسية", "Back to home")}</Link>
        ) : (
          <Link to="/qurtapedia">{t("العودة إلى موسوعة قرطاس", "Back to QurtaPedia")}</Link>
        )}
      </Button>
      <header
        className="mb-7 mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-2xl border border-gold/40 bg-card p-5 shadow-sm sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)]"
        data-testid="banknote-header-card"
      >
        <div className="min-w-0">
          <h1 className="text-3xl font-bold">
            {pick(n.name_ar, n.name_en) || `${n.denomination} ${pick(n.unit_ar, n.unit_en)}`}
          </h1>
          <p className="mt-3 break-all text-gold">
            <span dir="ltr" className="inline-block">
              {n.q_id}
            </span>
          </p>
          <NoteRating
            noteId={n.id}
            rating={noteRatings.data?.[0]}
            deviceId={noteRatings.deviceId}
            className="mt-4"
          />
          <AlbumToggle noteId={n.id} className="mt-3 text-sm" />
        </div>
        {country && pick(country.political_name_ar, country.political_name_en) && (
          <p className="col-span-2 row-start-2 text-center text-3xl font-bold text-gold lg:col-span-1 lg:col-start-2 lg:row-start-1"
            data-testid="banknote-political-name">
            {pick(country.political_name_ar, country.political_name_en)}
          </p>
        )}
        {country && (
          <div className="col-start-2 row-start-1 justify-self-end lg:col-start-3">
          <CountryIdentityBadges
            country={country}
            continents={geography.continents}
            links={geography.links}
            notesCount={countryNotesCount}
            showBanknotesLink
          />
          </div>
        )}
      </header>
      <div className="grid gap-5 md:grid-cols-2">
        {images.map((image, i) => (
          <figure key={`${image.url}-${i}`}>
            <Button
              variant="outline"
              className="h-auto w-full p-3"
              aria-label={t(`تكبير ${image.label}`, `Enlarge ${image.label}`)}
              onClick={() => setSelected(i)}
            >
              <img
                src={image.url}
                alt={image.label}
                className="aspect-[2/1] w-full object-contain"
              />
            </Button>
            <figcaption className="mt-2 text-center text-sm text-muted-foreground">
              {image.label}
            </figcaption>
          </figure>
        ))}
      </div>
      <dl className="my-8 grid gap-5 border-y py-6 sm:grid-cols-2 lg:grid-cols-3">
        {[
          ["Pick ID", n.pick_id],
          [t("سنة الإصدار", "Issue Year"), n.year_released],
          [t("تاريخ الإصدار", "Issue Date"), displayBanknoteIssueDate(n), true],
          [t("الفئة", "Denomination"), `${n.denomination} ${pick(n.unit_ar, n.unit_en)}`],
          [t("الخامة", "Material"), pick(n.material_ar, n.material_en)],
          [t("الأبعاد", "Dimensions"), n.dimensions],
          [t("دار الطباعة", "Printer"), pick(n.printer, n.printer_en)],
          [t("نوع الإصدار", "Issue Type"), issueTypeLabel(n.issue_type, isAr, market.headlines)],
          [t("التواقيع", "Signatures"), pick(n.signatures_ar, n.signatures_en)],
        ].filter(([, value]) => hasDisplayContent(value)).map(([label, value, ltr]) => (
          <div key={String(label)}>
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-1 font-medium">
              {ltr ? (
                  <span dir="ltr" className="inline-block">
                    {value}
                  </span>
              ) : (
                value
              )}
            </dd>
          </div>
        ))}
      </dl>
      {[
        [t("تفاصيل الوجه الأمامي", "Front Info"), pick(n.front_info_ar, n.front_info_en)],
        [t("تفاصيل الوجه الخلفي", "Back Info"), pick(n.back_info_ar, n.back_info_en)],
        [
          t("العلامة المائية والأمان", "Watermark & Security"),
          pick(n.watermark_ar, n.watermark_en),
        ],
        [t("الوصف التاريخي", "Historical Article"), pick(n.description_ar, n.description_en)],
      ].map(([label, content]) =>
        hasDisplayContent(content) && content ? (
          <section key={label} className="border-b py-6">
            <h2 className="mb-4 text-xl font-bold">{label}</h2>
            <SafeArticle html={content} />
          </section>
        ) : null,
      )}
      {embed && (
        <iframe
          src={embed}
          title={t("فيديو العملة", "Banknote video")}
          className="my-7 aspect-video w-full max-w-4xl"
          allowFullScreen
        />
      )}
      {n.pdf_specification && (
        <Button asChild variant="outline" className="mt-6">
          <a href={n.pdf_specification} target="_blank" rel="noreferrer">
            {t("مواصفات العملة PDF", "Banknote Specification PDF")}
          </a>
        </Button>
      )}
      {marketItems.length > 0 && (
        <section className="mt-10 border-t pt-8" data-testid="note-market-items">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-xl font-bold">
              <ShoppingCart className="size-5 text-primary" />
              {t("متوفرة في سوق قرطاس", "Available in QurtaShop")}
            </h2>
            <Button asChild variant="outline">
              <Link to="/souq" search={{ note: n.id }}>
                {t("فتحها في سوق قرطاس", "Open in QurtaShop")}
              </Link>
            </Button>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {marketItems.map((item) => (
              <MarketCard
                key={item.id}
                item={item}
                note={n}
                country={country}
                headlines={market.headlines}
                grades={market.grades}
                conditions={market.conditions}
                detailsTarget="souq"
                inAlbum={album.ids.has(n.id)}
                onAdd={() => addToCart(item)}
                onVisit={() => recordSouqVisit(item.id)}
              />
            ))}
          </div>
        </section>
      )}
      {lots.lots.length > 0 && (
        <section className="mt-10 border-t pt-8">
          <h2 className="mb-5 text-xl font-bold">{t("متوفرة في مجموعة قرطاس", "Available in QurtaLots")}</h2>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {lots.lots.map(l => <LotCard key={l.id} lot={l} links={lots.links} items={market.items} />)}
          </div>
        </section>
      )}
      {selected !== null && (
        <ImageViewer images={images} initialIndex={selected} onClose={() => setSelected(null)} />
      )}
    </Shell>
  );
}
