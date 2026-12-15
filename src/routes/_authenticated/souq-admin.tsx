import { createFileRoute } from "@tanstack/react-router";
import { adminSouqOptions } from "@/lib/souq.queries";
import { adminNotesOptions } from "@/lib/qurtapedia.queries";
import { adminGeographyOptions } from "@/lib/geography.queries";
import { AdminMarket } from "@/components/souq/admin-market";
export const Route = createFileRoute("/_authenticated/souq-admin")({
  head: () => ({
    meta: [
      { title: "سوق قرطاس | لوحة الإدارة" },
      { name: "description", content: "إدارة قطع سوق قرطاس وصورها ومخزونها وأسعارها." },
      { property: "og:title", content: "سوق قرطاس | لوحة الإدارة" },
      { property: "og:description", content: "إدارة القطع والنشر والبيع." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(adminSouqOptions),
      context.queryClient.ensureQueryData(adminNotesOptions),
      context.queryClient.ensureQueryData(adminGeographyOptions),
    ]);
  },
  component: AdminMarket,
});
