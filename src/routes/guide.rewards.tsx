import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { GuidePage } from "@/components/guides/guide-page";
import { siteGuideOptions } from "@/lib/site-guides.queries";
import { membershipTiersOptions } from "@/lib/membership.queries";

export const Route = createFileRoute("/guide/rewards")({
  loader: async ({ context }) => {
    const [guide] = await Promise.all([
      context.queryClient.ensureQueryData(siteGuideOptions("rewards")),
      context.queryClient.ensureQueryData(membershipTiersOptions),
    ]);
    return guide;
  },
  head: ({ loaderData }) => {
    const title = `${loaderData?.title_ar ?? "نقاط مكافآت قرطاس"} | قرطاس`;
    const description = loaderData?.description_ar || "نسبة نقاط Q-Points ومزايا العرض لكل مستوى في قرطاس، مع حاسبة نقاط ومثال توضيحي.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  errorComponent: ({ error }: ErrorComponentProps) => (
    <p className="p-8 text-center text-destructive">
      {error instanceof Error ? error.message : "تعذر تحميل الصفحة"}
    </p>
  ),
  notFoundComponent: () => <p className="p-8 text-center">الصفحة غير متاحة / Page not found</p>,
  component: Page,
});

function Page() {
  return <GuidePage slug="rewards" />;
}
