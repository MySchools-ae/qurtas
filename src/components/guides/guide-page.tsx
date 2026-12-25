import { Link } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Gift, Hourglass, Lightbulb } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { useSessionUser } from "@/lib/session";
import { membershipTiersOptions, myMembershipOptions } from "@/lib/membership.queries";
import { siteGuideOptions } from "@/lib/site-guides.queries";
import { guideBlock, type GuideSlug } from "@/lib/site-guides";
import { policyDate } from "@/lib/site-policies";
import { Button } from "@/components/ui/button";
import { PublicNavigation } from "@/components/geography/public-navigation";
import { HomeFooter } from "@/components/home/home-footer";
import { PolicyContent } from "@/components/policies/policy-content";
import { GuideTierTable } from "./guide-tier-table";
import { PointsCalculator } from "./points-calculator";

export function GuidePage({ slug }: { slug: GuideSlug }) {
  const { t, dir, isAr } = useLang();
  const { data: guide } = useSuspenseQuery(siteGuideOptions(slug));
  const { data: membership } = useSuspenseQuery(membershipTiersOptions);
  const { data: user } = useSessionUser();
  const mine = useQuery({ ...myMembershipOptions, enabled: Boolean(user), retry: false });
  const current = user ? mine.data?.profile.tier_level : undefined;
  const rewards = slug === "rewards";
  const example = guideBlock(isAr ? guide.example_ar : guide.example_en, guide.example_visible);
  const notice = guideBlock(isAr ? guide.notice_ar : guide.notice_en, guide.notice_visible);
  const sections = membership.sections.filter((section) => section.enabled);
  const NoticeIcon = rewards ? Gift : Hourglass;
  const Forward = isAr ? ArrowLeft : ArrowRight;
  return (
    <div dir={dir} className="info-page min-h-screen bg-background">
      <PublicNavigation />
      <main className="home-container py-10 md:py-14">
        <article className="info-paper mx-auto max-w-5xl">
          <span className="home-kicker">
            {t("قرطاس · نادي المقتنين", "Qurtas · Collectors' club")}
          </span>
          <h1 className="mt-3 text-3xl font-extrabold md:text-4xl">
            {t(guide.title_ar, guide.title_en)}
          </h1>
          {(isAr ? guide.description_ar : guide.description_en).trim() && (
            <p className="mt-4">{t(guide.description_ar, guide.description_en)}</p>
          )}
          <div className="mt-6 flex flex-wrap gap-3 border-b pb-6">
            {user && (
              <Button asChild className="bg-gold text-primary-foreground hover:bg-gold/90">
                <Link to="/my-membership">{t("عضويتي والترقيات", "My membership")}</Link>
              </Button>
            )}
            {user === null && (
              <Button asChild className="bg-[#1a9c4e] text-white hover:bg-[#1a9c4e]/90">
                <Link to="/join">{t("انضم إلينا", "Join us")}</Link>
              </Button>
            )}
            <Button asChild variant="outline">
              <Link to={rewards ? "/guide/membership" : "/guide/rewards"}>
                {rewards
                  ? t("ترقية العضوية", "Membership upgrade")
                  : t("نقاط مكافآت قرطاس", "Qurtas rewards")}
                <Forward className="size-4" />
              </Link>
            </Button>
          </div>

          <h2>
            {rewards
              ? t("نسبة النقاط ومزايا العرض لكل مستوى", "Points rate and listing benefits by tier")
              : t("حدود الترقية لكل مستوى", "Upgrade thresholds by tier")}
          </h2>
          <div className="mt-4">
            <GuideTierTable tiers={membership.tiers} kind={slug} current={current} />
          </div>

          {rewards && (
            <>
              <div className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4 text-sm">
                <span className="rounded-full bg-gold px-3 py-1 font-extrabold text-primary-foreground">
                  {t("1 نقطة = 1 درهم", "1 point = AED 1")}
                </span>
                <span>
                  {t(
                    "تستخدم نقاطك خصماً من سلة قرطاس في طلبك القادم.",
                    "Use your points as a discount in the Qurtas cart on your next order.",
                  )}
                </span>
              </div>
              <div className="mt-6">
                <PointsCalculator tiers={membership.tiers} current={current} />
              </div>
            </>
          )}

          {example && (
            <section
              className="mt-8 rounded-xl border bg-card p-5"
              data-testid="guide-example"
              aria-label={t("مثال توضيحي", "Worked example")}
            >
              <div className="mb-2 flex items-center gap-2 font-bold text-foreground">
                <Lightbulb className="size-5 text-gold" />
                {t("مثال توضيحي", "Worked example")}
              </div>
              <PolicyContent html={example} />
            </section>
          )}

          {notice && (
            <aside
              className="mt-6 flex gap-3 rounded-xl border border-gold/50 bg-gold/10 p-5"
              data-testid="guide-notice"
            >
              <NoticeIcon className="mt-1 size-6 shrink-0 text-gold" />
              <div className="min-w-0">
                <PolicyContent html={notice} />
              </div>
            </aside>
          )}

          {rewards && (
            <>
              <h2>{t("قواعد مختصرة", "Rules in brief")}</h2>
              <ul className="list-disc ps-5">
                {sections.length > 0 && (
                  <li>
                    {t("تُحتسب النقاط حالياً على مشتريات", "Points currently apply to purchases from")}
                    {": "}
                    {sections
                      .map((section) => (isAr ? section.name_ar : section.name_en))
                      .join(isAr ? "، " : ", ")}
                    .
                  </li>
                )}
                <li>
                  {t(
                    "تُحتسب النسبة من صافي قيمة القطعة بعد الخصم ودون الشحن، للمشتريات من 01/01/2026.",
                    "The rate applies to the item's net value after discount and without shipping, for purchases from 01/01/2026.",
                  )}
                </li>
                <li>
                  {t(
                    "عند إلغاء البيع أو إرجاع القطعة تُسحب نقاطها من الرصيد.",
                    "If a sale is cancelled or an item returned, its points are withdrawn from the balance.",
                  )}
                </li>
              </ul>
            </>
          )}

          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t pt-6">
            <Button asChild variant="outline">
              <Link to="/membership">
                {t("مقارنة جميع مزايا العضوية", "Compare all membership benefits")}
              </Link>
            </Button>
            <span className="text-xs text-muted-foreground">
              {t("آخر تحديث", "Last updated")}:{" "}
              <time dateTime={guide.updated_at}>
                <bdi>{policyDate(guide.updated_at)}</bdi>
              </time>
            </span>
          </div>
        </article>
      </main>
      <HomeFooter />
    </div>
  );
}
