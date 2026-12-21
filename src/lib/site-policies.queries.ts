import { queryOptions } from "@tanstack/react-query";
import { getAdminPolicies, getSitePolicy } from "./site-policies.functions";
export const adminPoliciesOptions = queryOptions({
  queryKey: ["site-policies-admin"],
  queryFn: () => getAdminPolicies(),
});
export const sitePolicyOptions = (slug: "terms" | "returns" | "support" | "privacy") =>
  queryOptions({
    queryKey: ["site-policy", slug],
    queryFn: () => getSitePolicy({ data: { slug } }),
  });
