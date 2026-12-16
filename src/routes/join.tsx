import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLogo } from "@/components/site-logo";
import { useLang } from "@/lib/i18n";
import { LanguageToggle } from "@/components/geography/language-toggle";
import { JoinForm } from "@/components/membership/join-form";

export const Route = createFileRoute("/join")({
  head: () => ({
    meta: [
      { title: "انضم إلى قرطاس | تسجيل عضوية جديدة" },
      { name: "description", content: "سجّل عضويتك في قرطاس واحصل على رقم عضوية ونقاط Q-Points على مشترياتك." },
      { property: "og:title", content: "انضم إلى قرطاس" },
      { property: "og:description", content: "عضوية المقتنين في قرطاس: مستويات ونقاط ومزايا." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Join,
});

function Join() {
  const { dir, t } = useLang();
  return (
    <main dir={dir} className="relative flex min-h-screen flex-col items-center justify-center px-5 py-10">
      <div className="absolute end-5 top-5">
        <LanguageToggle />
      </div>
      <Link to="/" className="mb-8 flex items-center">
        <SiteLogo className="h-24" />
      </Link>
      <div className="w-full max-w-md">
        <h1 className="text-center text-2xl font-bold">{t("انضم إلى قرطاس", "Join Qurtas")}</h1>
        <p className="mt-3 text-center text-sm text-muted-foreground">
          {t(
            "احصل على رقم عضويتك وابدأ من المستوى الرمادي نحو المستويات الأعلى.",
            "Get your membership number and start from the Gray tier towards the higher ones.",
          )}
        </p>
        <div className="mt-8">
          <JoinForm
            footer={
              <>
            <p className="mt-6 text-center text-sm">
              {t("لديك عضوية؟", "Already a member?")}{" "}
              <Link to="/auth" className="font-semibold text-gold underline">
                {t("تسجيل الدخول", "Sign in")}
              </Link>
            </p>
              </>
            }
          />
        </div>
        <p className="mt-6 text-center text-sm">
          <Link to="/membership" className="text-muted-foreground underline">
            {t("تعرّف على مستويات العضوية ومزاياها", "See the membership tiers and benefits")}
          </Link>
        </p>
      </div>
    </main>
  );
}
