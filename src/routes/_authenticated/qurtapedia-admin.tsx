import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { adminNotesOptions } from "@/lib/qurtapedia.queries";
import { adminGeographyOptions } from "@/lib/geography.queries";
import { adminSouqOptions } from "@/lib/souq.queries";
import { NoteDashboard } from "@/components/qurtapedia/note-dashboard";
export const Route = createFileRoute("/_authenticated/qurtapedia-admin")({
  head: () => ({
    meta: [
      { title: "موسوعة قرطاس | إدارة العملات الورقية" },
      { name: "description", content: "إدارة العملات الورقية ومواصفاتها وصورها في موسوعة قرطاس." },
      { property: "og:title", content: "إدارة موسوعة قرطاس" },
      { property: "og:description", content: "سجل العملات الورقية وتفاصيلها التاريخية." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(adminNotesOptions),
      context.queryClient.ensureQueryData(adminGeographyOptions),
      context.queryClient.ensureQueryData(adminSouqOptions),
    ]);
  },
  component: Page,
});
function Page() {
  const { data: notes } = useSuspenseQuery(adminNotesOptions),
    { data: geography } = useSuspenseQuery(adminGeographyOptions),
    { data: souq } = useSuspenseQuery(adminSouqOptions);
  return <NoteDashboard notes={notes} countries={geography.countries} headlines={souq.headlines} />;
}
