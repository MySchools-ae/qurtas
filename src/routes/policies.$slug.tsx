import { createFileRoute, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { PublicNavigation } from "@/components/geography/public-navigation";
import { HomeFooter } from "@/components/home/home-footer";
import { PolicyContent } from "@/components/policies/policy-content";
import { sitePolicyOptions } from "@/lib/site-policies.queries";
import { policySlug, policyDate } from "@/lib/site-policies";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/policies/$slug")({
  loader: async ({ params, context }) => {
    const parsed = policySlug.safeParse(params.slug);
    if (!parsed.success) throw notFound();
    return context.queryClient.ensureQueryData(sitePolicyOptions(parsed.data));
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData ? `${loaderData.title_ar} | قرطاس` : "صفحة غير متاحة | قرطاس" },
      { name: "description", content: loaderData?.description_ar ?? "سياسات موقع قرطاس." },
      { property: "og:title", content: loaderData ? `${loaderData.title_ar} | قرطاس` : "قرطاس" },
      { property: "og:description", content: loaderData?.description_ar ?? "سياسات موقع قرطاس." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: ({ error }: ErrorComponentProps) => (
    <p className="p-8 text-center text-destructive">
      {error instanceof Error ? error.message : "تعذر تحميل السياسة"}
    </p>
  ),
  notFoundComponent: () => <p className="p-8 text-center">السياسة غير متاحة / Policy not found</p>,
  component: PolicyPage,
});
function PolicyPage() {
  const slug = policySlug.parse(Route.useParams().slug);
  const { data: policy } = useSuspenseQuery(sitePolicyOptions(slug));
  const { t, dir, isAr } = useLang();
  return (
    <div dir={dir} className="info-page min-h-screen bg-background">
      <PublicNavigation />
      <main className="home-container py-10 md:py-14">
        <article className="info-paper mx-auto max-w-4xl">
          <span className="home-kicker">
            {t("قرطاس · سياسات الموقع", "Qurtas · Site policies")}
          </span>
          <h1 className="mt-3 text-3xl font-extrabold md:text-4xl">
            {t(policy.title_ar, policy.title_en)}
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            {t("آخر تحديث", "Last updated")}:{" "}
            <time dateTime={policy.updated_at}>
              <bdi>{policyDate(policy.updated_at)}</bdi>
            </time>
          </p>
          {(isAr ? policy.description_ar : policy.description_en).trim() && (
            <p className="mt-4 border-b pb-6">{t(policy.description_ar, policy.description_en)}</p>
          )}
          <div className="mt-6">
            <PolicyContent html={isAr ? policy.body_ar : policy.body_en} />
          </div>
        </article>
      </main>
      <HomeFooter />
    </div>
  );
}
