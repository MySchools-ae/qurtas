import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { adminNotesOptions } from "@/lib/qurtapedia.queries";
import { adminGeographyOptions } from "@/lib/geography.queries";
import { adminSouqOptions } from "@/lib/souq.queries";
import { NoteDashboard } from "@/components/qurtapedia/note-dashboard";
export const Route = createFileRoute("/_authenticated/qurtapedia-admin")({
  validateSearch: (raw: Record<string, unknown>): { q?: string; country?: string; year?: string; visibility?: string; sort?: string; direction?: string; page?: number } => ({
    ...(typeof raw["q"] === "string" || typeof raw["q"] === "number" ? { q: String(raw["q"]) } : {}),
    ...(typeof raw["country"] === "string" || typeof raw["country"] === "number" ? { country: String(raw["country"]) } : {}),
    ...(typeof raw["year"] === "string" || typeof raw["year"] === "number" ? { year: String(raw["year"]) } : {}),
    ...(typeof raw["visibility"] === "string" ? { visibility: raw["visibility"] } : {}),
    ...(typeof raw["sort"] === "string" ? { sort: raw["sort"] } : {}),
    ...(typeof raw["direction"] === "string" ? { direction: raw["direction"] } : {}),
    ...(Number.isFinite(Number(raw["page"])) ? { page: Number(raw["page"]) } : {}),
  }),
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
