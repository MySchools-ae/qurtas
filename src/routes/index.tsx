import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUpLeft, ArrowUpRight, BookOpen } from "lucide-react";
import { publicGeographyOptions } from "@/lib/geography.queries";
import { publicNotesOptions } from "@/lib/qurtapedia.queries";
import { visibleCountry } from "@/lib/geography";
import { publicSouqOptions } from "@/lib/souq.queries";
import { useLang } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { HomeHeader } from "@/components/home/home-header";
import { HomeFooter } from "@/components/home/home-footer";
import { ContinentCarousel } from "@/components/home/continent-carousel";
import { BanknoteCarousel } from "@/components/home/banknote-carousel";
import { HeroSpecimen } from "@/components/home/hero-specimen";
import { SouqMarquee } from "@/components/home/souq-marquee";
import { CountUp } from "@/components/home/count-up";

export const Route = createFileRoute("/")({
  loader: async ({ context }) => {
    const [geography, notes] = await Promise.all([
      context.queryClient.ensureQueryData(publicGeographyOptions),
      context.queryClient.ensureQueryData(publicNotesOptions),
      context.queryClient.ensureQueryData(publicSouqOptions),
    ]);
    // Picked per visit so the hero shows a different banknote each time the page opens.
    return { geography, notes, heroSeed: Math.random() };
  },
  head: ({ loaderData }) => {
    const heroImage = loaderData?.notes.find((note) => note.front_face)?.front_face;
    return {
      meta: [
        { title: "قرطاس | موسوعة العملات الورقية والمقتنيات" },
        {
          name: "description",
          content:
            "استكشف العملات الورقية حول العالم حسب القارة والبلد، واطّلع على الصور والمواصفات والتاريخ في موسوعة قرطاس.",
        },
        { property: "og:title", content: "قرطاس | موسوعة العملات الورقية والمقتنيات" },
        {
          property: "og:description",
          content: "موسوعة عربية وإنجليزية لتوثيق العملات الورقية واستكشافها حسب القارة والبلد.",
        },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(heroImage
          ? [
              { property: "og:image", content: heroImage },
              { name: "twitter:image", content: heroImage },
            ]
          : []),
      ],
    };
  },
  component: HomePage,
});

function HomePage() {
  const { data: geography } = useSuspenseQuery(publicGeographyOptions);
  const { data: notes } = useSuspenseQuery(publicNotesOptions);
  const { data: market } = useSuspenseQuery(publicSouqOptions);
  const { heroSeed } = Route.useLoaderData();
  const { t, dir, isAr } = useLang();
  const NavArrow = isAr ? ArrowUpLeft : ArrowUpRight;
  const featured = notes.filter((note) => note.featured);
  const visibleCountries = geography.countries.filter(visibleCountry);

  return (
    <div dir={dir} className="min-h-screen overflow-x-clip bg-background">
      <HomeHeader geography={geography} />

      <main>
        <section className="home-hero">
          <div className="home-container grid items-center gap-10 py-12 lg:grid-cols-[1.05fr_0.95fr] lg:py-16">
            <div>
              <span className="home-kicker">
                {t("من الورق إلى الحكاية", "From paper to story")}
              </span>
              <h1 className="mt-4 max-w-2xl text-4xl font-extrabold leading-[1.55] md:text-5xl">
                {t("كل عملة ورقية تحفظ", "Every banknote preserves")}
                <span className="block text-gold">
                  {t("حكاية بلد وزمن", "a country and its time")}
                </span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-8 text-muted-foreground md:text-lg">
                {t(
                  "اكتشف إصدارات العالم، واقرأ تفاصيل تصميمها وعناصر أمانها، وابنِ معرفتك بمقتنياتك خطوة بخطوة.",
                  "Explore world issues, discover their designs and security features, and build your collecting knowledge.",
                )}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Button
                  asChild
                  size="lg"
                  className="bg-gold px-7 text-primary-foreground hover:bg-gold/90"
                >
                  <Link to="/qurtapedia">
                    <BookOpen className="size-5" />
                    {t("ابدأ استكشاف الموسوعة", "Explore the encyclopedia")}
                    <NavArrow className="size-4" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <a href="#continents">
                    {t("تصفح القارات", "Browse continents")}
                    <ArrowDown className="size-4" />
                  </a>
                </Button>
              </div>
              <dl className="mt-9 grid max-w-xl grid-cols-3 divide-x divide-border border-y py-5 rtl:divide-x-reverse">
                <div className="px-4 first:ps-0">
                  <dt className="text-xs text-muted-foreground">{t("عملة موثقة", "Banknotes")}</dt>
                  <dd className="mt-1 text-2xl font-bold text-primary"><CountUp value={notes.length} />
                  </dd>
                </div>
                <div className="px-4">
                  <dt className="text-xs text-muted-foreground">{t("بلد", "Countries")}</dt>
                  <dd className="mt-1 text-2xl font-bold text-primary">
                    <CountUp value={visibleCountries.length} />
                  </dd>
                </div>
                <div className="px-4">
                  <dt className="text-xs text-muted-foreground">
                    {t("قارة وتجمع", "Regions & groups")}
                  </dt>
                  <dd className="mt-1 text-2xl font-bold text-primary">
                    <CountUp value={geography.continents.length} />
                  </dd>
                </div>
              </dl>
            </div>

            <HeroSpecimen notes={notes} countries={geography.countries} seed={heroSeed} />
          </div>
        </section>

        <div className="home-container space-y-16 py-14">
          <ContinentCarousel
            continents={geography.continents}
            notes={notes}
            links={geography.links}
          />

          <SouqMarquee market={market} notes={notes} countries={geography.countries} />

          <div className="flex items-center justify-between gap-4 border-y py-3 text-xs text-muted-foreground">
            <span>
              {t(
                "أسعار المنتجات المميزة أدناه استرشادية",
                "Prices of the featured banknotes below are indicative",
              )}
            </span>
            <span>
              {t(
                "غيّر عملة العرض من أعلى الصفحة",
                "Change display currency at the top of the page",
              )}
            </span>
          </div>

          <BanknoteCarousel
            title={t("منتجات مميزة", "Featured banknotes")}
            eyebrow={t("مختارات تستحق الاكتشاف", "Selected pieces worth discovering")}
            notes={(featured.length ? featured : notes).slice(0, 10)}
            countries={geography.countries}
          />
        </div>
      </main>

      <HomeFooter />
    </div>
  );
}
