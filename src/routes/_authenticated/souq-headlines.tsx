import { createFileRoute } from "@tanstack/react-router";
import { adminSouqOptions } from "@/lib/souq.queries";
import { LookupEditor } from "@/components/souq/lookup-editor";
export const Route = createFileRoute("/_authenticated/souq-headlines")({
  head: () => ({
    meta: [
      { title: "عناوين بطاقات سوق قرطاس | الإدارة" },
      { name: "description", content: "إدارة القوائم الثنائية اللغة في سوق قرطاس." },
      { property: "og:title", content: "عناوين بطاقات سوق قرطاس" },
      { property: "og:description", content: "تهيئة خيارات بطاقات العملات الورقية." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(adminSouqOptions),
  component: () => <LookupEditor table="souq_headlines" />,
});
