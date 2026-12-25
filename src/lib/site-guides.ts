import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import type { Lang } from "./i18n";
import { hasDisplayContent } from "./display-content";
import { percentText, type Tier } from "./membership";

export const guideSlug = z.enum(["membership", "rewards"]);
export type GuideSlug = z.infer<typeof guideSlug>;
export type SiteGuide = Database["public"]["Tables"]["site_guides"]["Row"];

export const guideSchema = z.object({
  slug: guideSlug,
  title_ar: z.string().trim().min(1).max(160),
  title_en: z.string().trim().min(1).max(160),
  description_ar: z.string().trim().max(1000),
  description_en: z.string().trim().max(1000),
  example_ar: z.string().max(20000),
  example_en: z.string().max(20000),
  example_visible: z.boolean(),
  notice_ar: z.string().max(20000),
  notice_en: z.string().max(20000),
  notice_visible: z.boolean(),
  revision: z.number().int().positive(),
});

const EDITABLE = [
  "title_ar",
  "title_en",
  "description_ar",
  "description_en",
  "example_ar",
  "example_en",
  "example_visible",
  "notice_ar",
  "notice_en",
  "notice_visible",
] as const;
export function guideChanged(draft: SiteGuide, saved: SiteGuide): boolean {
  return EDITABLE.some((key) => draft[key] !== saved[key]);
}

/** A block reaches visitors only when the administrator shows it and it has visible text. */
export function guideBlock(html: string, visible: boolean): string | null {
  return visible && hasDisplayContent(html) ? html : null;
}

/** Year in the tier: 1 first year, 2 second year, 3 afterwards. */
export type TierYear = 1 | 2 | 3;
export function tierYearRate(tier: Tier, year: TierYear): number {
  if (year === 1) return tier.points_rate_year1;
  return year === 2 ? tier.points_rate_year2 : tier.points_rate_later;
}
/** Years a visitor can choose between; a single entry means one rate for the whole tier. */
export function tierYears(tier: Tier): TierYear[] {
  const years: TierYear[] = [1];
  if (tier.points_rate_year2 !== tier.points_rate_year1) years.push(2);
  if (tier.points_rate_later !== tier.points_rate_year2) years.push(3);
  return years;
}

/** Display-only estimate; mirrors member_points_rate and the two-decimal rounding of sync_member_sale. */
export function estimatePoints(tier: Tier, year: TierYear, amount: number) {
  if (!Number.isFinite(amount) || amount <= 0) return { rate: 0, points: 0, belowMinimum: false };
  if (tier.points_min_order > 0 && amount <= tier.points_min_order)
    return { rate: 0, points: 0, belowMinimum: true };
  const rate = tierYearRate(tier, year);
  return { rate, points: Math.round(amount * rate + Number.EPSILON) / 100, belowMinimum: false };
}

/** The rate as a share of purchase value, with its conditions on separate lines. */
export function pointsShare(tier: Tier, lang: Lang): { rate: string; details: string[] } {
  const ar = lang === "ar";
  const years = tierYears(tier);
  const rates = years.map((year) => percentText(tierYearRate(tier, year)));
  const details: string[] = [];
  if (years.length > 1) {
    const labels = years.map((year, index) => {
      const rate = rates[index] ?? "";
      const last = index === years.length - 1;
      if (ar)
        return last
          ? `ثم ${rate}`
          : `${rate} في السنة ${year === 1 ? "الأولى" : "الثانية"}`;
      return last ? `then ${rate}` : `${rate} in year ${year}`;
    });
    details.push(labels.join(ar ? "، " : ", "));
  }
  if (tier.points_min_order > 0)
    details.push(
      ar
        ? `للطلبات التي تتجاوز ${tier.points_min_order} درهم فقط`
        : `Only on orders above AED ${tier.points_min_order}`,
    );
  return {
    rate: `${rates.length > 1 ? `${rates[0]} – ${rates[rates.length - 1]}` : (rates[0] ?? "")} ${ar ? "من قيمة المشتريات" : "of purchase value"}`,
    details,
  };
}
