import { createFileRoute } from "@tanstack/react-router";
import { adminLotsOptions } from "@/lib/qurta-lots.queries";
import { adminSouqOptions } from "@/lib/souq.queries";
import { AdminLots } from "@/components/qurta-lots/admin-lots";
export const Route = createFileRoute("/_authenticated/qurtalots-admin")({
  validateSearch: (s): { page?: number } => {
    const p = Number(s["page"]);
    return Number.isInteger(p) && p > 0 ? { page: p } : {};
  },
  loaderDeps: ({ search }) => ({ page: search.page ?? 1 }),
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(adminLotsOptions(deps.page)),
      context.queryClient.ensureQueryData(adminSouqOptions),
    ]);
  },
  head: () => ({
    meta: [
      { title: "مجموعة قرطاس | لوحة الإدارة" },
      { name: "description", content: "إدارة المجموعات ومحتوياتها وخصمها ومبيعاتها." },
      { property: "og:title", content: "مجموعة قرطاس | لوحة الإدارة" },
      { property: "og:description", content: "إدارة المجموعات وترتيبها ومبيعاتها." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: () => <p>تعذر تحميل المجموعات / Could not load lots</p>,
  notFoundComponent: () => <p>الصفحة غير موجودة / Page not found</p>,
  component: AdminLots,
});
