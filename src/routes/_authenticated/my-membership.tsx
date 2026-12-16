import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { myMembershipOptions } from "@/lib/membership.queries";
import { MemberDashboard } from "@/components/membership/member-dashboard";
import { PublicNavigation } from "@/components/geography/public-navigation";
import { useLang } from "@/lib/i18n";

function Page() {
  const { dir } = useLang();
  return (
    <div dir={dir} className="min-h-screen bg-background">
      <PublicNavigation />
      <main className="home-container py-8 md:py-12">
        <MemberDashboard />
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
        {t("تعذر تحميل عضويتك. حدّث الصفحة وحاول مجدداً.", "Could not load your membership. Refresh and try again.")}
      </p>
    </div>
  );
}
export const Route = createFileRoute("/_authenticated/my-membership")({
  head: () => ({
    meta: [
      { title: "عضويتي والترقيات | قرطاس" },
      { name: "description", content: "بطاقة عضويتك في قرطاس ومسار الترقية ونقاط Q-Points." },
      { property: "og:title", content: "عضويتي والترقيات | قرطاس" },
      { property: "og:description", content: "مستواك ومشترياتك ونقاطك في قرطاس." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(myMembershipOptions),
  component: Page,
  errorComponent: Failed,
  notFoundComponent: () => null,
});
