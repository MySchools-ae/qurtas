import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { membershipTiersOptions } from "@/lib/membership.queries";
import { TierTable } from "@/components/membership/tier-table";
import { PublicNavigation } from "@/components/geography/public-navigation";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";
import { useSessionUser } from "@/lib/session";

function Page() {
  const { dir, t } = useLang();
  const { data } = useSuspenseQuery(membershipTiersOptions);
  const { data: user } = useSessionUser();
  return (
    <div dir={dir} className="min-h-screen bg-background">
      <PublicNavigation />
      <main className="home-container py-10 md:py-14">
        <span className="home-kicker">{t("قرطاس · نادي المقتنين", "Qurtas · Collectors' club")}</span>
        <h1 className="mt-3 text-3xl font-extrabold md:text-4xl">{t("عضوية قرطاس", "Qurtas Membership")}</h1>
        <p className="mt-4 max-w-3xl leading-relaxed text-muted-foreground">
          {t(
            "تسعة مستويات ترتقي فيها تلقائياً بمشترياتك التراكمية أو بمرور الوقت، وتكسب نقاط Q-Points على مشترياتك من العملات الورقية ومزايا عرض قطعك.",
            "Nine tiers you climb automatically through cumulative purchases or over time, earning Q-Points on banknote purchases and benefits for listing your items.",
          )}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {user ? (
            <Button asChild className="bg-gold text-primary-foreground hover:bg-gold/90">
              <Link to="/my-membership">{t("عضويتي والترقيات", "My membership")}</Link>
            </Button>
          ) : (
            <>
              <Button asChild className="bg-gold text-primary-foreground hover:bg-gold/90">
                <Link to="/join">{t("انضم إلى قرطاس", "Join Qurtas")}</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/auth">{t("تسجيل الدخول", "Sign in")}</Link>
              </Button>
            </>
          )}
        </div>
        <h2 className="mb-4 mt-10 text-xl font-bold">{t("مستويات العضوية ومزاياها", "Tiers and benefits")}</h2>
        <TierTable tiers={data.tiers} />
        <ul className="mt-6 list-disc space-y-2 ps-5 text-sm leading-relaxed text-muted-foreground">
          <li>
            {t(
              "الترقية الاستثنائية فورية عند تجاوز مشترياتك التراكمية حد المستوى.",
              "The exceptional upgrade is instant once your cumulative purchases exceed the tier threshold.",
            )}
          </li>
          <li>
            {t(
              "بعد 365 يوماً دون نشاط يُخفَّض المستوى درجة واحدة، وبعد 730 يوماً يُؤرشف الحساب. تسجيل الدخول أو الشراء يعيد العدّاد.",
              "After 365 idle days the tier steps down one level, and after 730 days the account is archived. Signing in or buying resets the timer.",
            )}
          </li>
          <li>
            {t(
              "تُحتسب النقاط من صافي قيمة القطعة بعد الخصم ودون الشحن، للمشتريات من 01/01/2026.",
              "Points are based on the item's net value after discount and without shipping, for purchases from 01/01/2026.",
            )}
          </li>
        </ul>
      </main>
    </div>
  );
}
function Failed({ error }: ErrorComponentProps) {
  const { dir, t } = useLang();
  console.error(error);
  return (
    <div dir={dir} className="min-h-screen bg-background">
      <PublicNavigation />
      <p className="home-container py-16 text-center text-muted-foreground">
        {t("تعذر تحميل مستويات العضوية.", "Could not load the membership tiers.")}
      </p>
    </div>
  );
}
export const Route = createFileRoute("/membership")({
  head: () => ({
    meta: [
      { title: "عضوية قرطاس | المستويات والمزايا" },
      { name: "description", content: "مستويات عضوية قرطاس التسعة: الترقية بالمشتريات أو بالمدة، نقاط Q-Points ومزايا العرض." },
      { property: "og:title", content: "عضوية قرطاس | المستويات والمزايا" },
      { property: "og:description", content: "انضم إلى قرطاس وارتقِ في تسعة مستويات بمزايا متصاعدة." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(membershipTiersOptions),
  component: Page,
  errorComponent: Failed,
  notFoundComponent: () => null,
});
