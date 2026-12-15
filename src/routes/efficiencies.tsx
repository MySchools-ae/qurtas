import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, ShieldCheck } from "lucide-react";
import { HomeHeader } from "@/components/home/home-header";
import { HomeFooter } from "@/components/home/home-footer";
import { ConditionGuide } from "@/components/souq/condition-guide";
import { useLang } from "@/lib/i18n";
import { publicGeographyOptions } from "@/lib/geography.queries";
import { publicSouqOptions } from "@/lib/souq.queries";
import { useSuspenseQuery } from "@tanstack/react-query";

export const Route = createFileRoute("/efficiencies")({
  head: () => ({
    meta: [
      { title: "دليل مواصفات العملات والأرقام التسلسلية | قرطاس" },
      {
        name: "description",
        content: "دليل قرطاس المصور لرموز حالة العملات الورقية ومواصفاتها وأنماط الأرقام التسلسلية المميزة بالعربية والإنجليزية.",
      },
      { property: "og:title", content: "دليل مواصفات العملات والأرقام التسلسلية | قرطاس" },
      {
        property: "og:description",
        content: "صور وأمثلة وشروح مفصلة تساعدك على فهم حالة العملة ورقمها التسلسلي قبل الاقتناء.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(publicSouqOptions),
      context.queryClient.ensureQueryData(publicGeographyOptions),
    ]);
  },
  component: EfficienciesPage,
});

function EfficienciesPage() {
  const { data: geography } = useSuspenseQuery(publicGeographyOptions);
  const { data: market } = useSuspenseQuery(publicSouqOptions);
  const { t, dir } = useLang();
  return (
    <div dir={dir} className="min-h-screen bg-background">
      <HomeHeader geography={geography} showSearch={false} />
      <main>
        <section className="border-b bg-paper-surface">
          <div className="home-container py-10 md:py-14">
            <div className="flex max-w-3xl items-start gap-4">
              <span className="hidden size-14 shrink-0 place-items-center rounded-lg border border-gold/40 text-gold sm:grid">
                <BookOpen className="size-7" />
              </span>
              <div>
                <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-primary">
                  <ShieldCheck className="size-4" />
                  {t("مرجع المقتني المصور", "THE COLLECTOR’S VISUAL REFERENCE")}
                </p>
                <h1 className="text-3xl font-extrabold leading-tight md:text-4xl">
                  {t("دليل مواصفات العملات والأرقام التسلسلية", "Banknote specifications & serial number guide")}
                </h1>
                <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground md:text-base">
                  {t(
                    "تعرّف على معنى كل رمز، وافحص نماذج مصورة للحالات، واكتشف الأنماط التي تجعل الرقم التسلسلي مميزاً.",
                    "Learn what each symbol means, inspect photographic condition examples, and discover the patterns that make a serial number special.",
                  )}
                </p>
              </div>
            </div>
          </div>
        </section>
        <div className="home-container py-8 md:py-10">
          <ConditionGuide conditions={market.conditions} />
        </div>
      </main>
      <HomeFooter />
    </div>
  );
}
