import { createFileRoute } from "@tanstack/react-router";
import { membershipTiersOptions } from "@/lib/membership.queries";
import { AdminMemberships } from "@/components/membership/admin-memberships";
export const Route = createFileRoute("/_authenticated/memberships-admin")({
  validateSearch: (s: Record<string, unknown>): { q?: string; page?: number; sort?: string; direction?: string; group?: string } => {
    const rawQ = s["q"];
    const q = typeof rawQ === "string" || typeof rawQ === "number" ? String(rawQ).trim().slice(0, 100) : "";
    const page = Number(s["page"]);
    const sort = typeof s["sort"] === "string" ? s["sort"] : "";
    const direction = s["direction"] === "asc" || s["direction"] === "desc" ? s["direction"] : "";
    return {
      ...(typeof s["group"] === "string" ? { group: s["group"] } : {}),
      ...(q ? { q } : {}),
      ...(Number.isInteger(page) && page > 1 ? { page } : {}),
      ...(sort ? { sort } : {}),
      ...(direction ? { direction } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "عضويات قرطاس | لوحة الإدارة" },
      { name: "description", content: "إدارة أعضاء قرطاس ومستوياتهم ونقاطهم وأقسام المكافآت." },
      { property: "og:title", content: "عضويات قرطاس | لوحة الإدارة" },
      { property: "og:description", content: "الأعضاء والمستويات والمكافآت." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(membershipTiersOptions),
  component: AdminMemberships,
});
