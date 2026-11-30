import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { adminGeographyOptions } from "@/lib/geography.queries";
import { GeographyDashboard } from "@/components/geography/dashboard";
export const Route = createFileRoute("/_authenticated/countries")({
  head: () => ({
    meta: [
      { title: "البلدان | إدارة قرطاس" },
      { name: "description", content: "إدارة بيانات البلدان والعملات والقارات في قرطاس." },
      { property: "og:title", content: "البلدان | قرطاس" },
      { property: "og:description", content: "إدارة بيانات البلدان والعملات." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(adminGeographyOptions),
  component: Countries,
});
function Countries() {
  const { data } = useSuspenseQuery(adminGeographyOptions);
  return <GeographyDashboard data={data} view="countries" />;
}
