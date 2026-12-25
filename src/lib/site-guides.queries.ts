import { queryOptions } from "@tanstack/react-query";
import { getAdminGuides, getSiteGuide } from "./site-guides.functions";
import type { GuideSlug } from "./site-guides";
export const adminGuidesOptions = queryOptions({
  queryKey: ["site-guides-admin"],
  queryFn: () => getAdminGuides(),
});
export const siteGuideOptions = (slug: GuideSlug) =>
  queryOptions({
    queryKey: ["site-guide", slug],
    queryFn: () => getSiteGuide({ data: { slug } }),
  });
