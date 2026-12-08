import { createFileRoute } from "@tanstack/react-router";
import { MarketPage } from "@/components/souq/market-page";
import { publicSouqOptions } from "@/lib/souq.queries";
import { publicNotesOptions } from "@/lib/qurtapedia.queries";
import { publicGeographyOptions } from "@/lib/geography.queries";
export const Route = createFileRoute("/souq")({
  validateSearch: (search): { note?: number } => {
    const note = Number(search["note"]);
    return Number.isInteger(note) && note > 0 ? { note } : {};
  },
  head: () => ({
    meta: [
      { title: "سوق قرطاس | العملات الورقية والمقتنيات" },
      {
        name: "description",
        content:
          "تصفح قطع سوق قرطاس حسب البلد ومرجع Pick ودرجة الكفاءة والسعر، وافحص صورها وحالتها.",
      },
      { property: "og:title", content: "سوق قرطاس | Souq Qurtas" },
      {
        property: "og:description",
        content: "عملات ورقية ومقتنيات مختارة، مع صور وتفاصيل الحالة والأسعار.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(publicSouqOptions),
      context.queryClient.ensureQueryData(publicNotesOptions),
      context.queryClient.ensureQueryData(publicGeographyOptions),
    ]);
  },
  component: MarketPage,
});
