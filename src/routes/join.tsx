import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { SiteLogo } from "@/components/site-logo";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useLang } from "@/lib/i18n";
import { LanguageToggle } from "@/components/geography/language-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: { full_name: fullName.trim(), phone: phone.trim() },
        },
      });
      if (error) throw error;
      if (data.session) {
        await router.navigate({ to: "/my-membership" });
        return;
      }
      setDone(true);
    } catch {
      setMessage(
        t(
          "تعذر إنشاء العضوية. تحقق من البريد وكلمة المرور (8 أحرف على الأقل) ثم حاول مجدداً.",
          "Could not create the membership. Check the email and password (at least 8 characters) and try again.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  async function google() {
    setBusy(true);
    setMessage("");
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result.error) throw result.error;
      if (!result.redirected) await router.navigate({ to: "/my-membership" });
    } catch {
      setMessage(t("تعذر التسجيل عبر Google، حاول مجدداً.", "Could not sign up with Google, please try again."));
    } finally {
      setBusy(false);
    }
  }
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
        {done ? (
          <div role="status" className="mt-8 rounded-xl border bg-card p-6 text-center leading-relaxed">
            <p className="font-bold">{t("تم إنشاء عضويتك", "Your membership was created")}</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {t(
                "أرسلنا رسالة إلى بريدك. افتح رابط التأكيد ثم سجّل الدخول لترى بطاقة عضويتك ورقمها.",
                "We sent a message to your email. Open the confirmation link, then sign in to see your membership card and number.",
              )}
            </p>
            <Button asChild className="mt-5 w-full">
              <Link to="/auth">{t("تسجيل الدخول", "Sign in")}</Link>
            </Button>
          </div>
        ) : (
          <>
            <form onSubmit={(e) => void submit(e)} className="mt-8 space-y-5">
              <label className="grid gap-2 text-sm">
                {t("الاسم الكامل", "Full name")}
                <Input required minLength={2} maxLength={120} autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </label>
              <label className="grid gap-2 text-sm">
                {t("البريد الإلكتروني", "Email")}
                <Input dir="ltr" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              <label className="grid gap-2 text-sm">
                {t("رقم الهاتف (اختياري)", "Phone (optional)")}
                <Input dir="ltr" type="tel" maxLength={30} autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </label>
              <label className="grid gap-2 text-sm">
                {t("كلمة المرور", "Password")}
                <Input dir="ltr" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
              {message && (
                <p role="alert" className="rounded-md border bg-muted p-3 text-sm leading-relaxed">
                  {message}
                </p>
              )}
              <Button className="w-full" size="lg" disabled={busy}>
                {busy ? t("جارٍ الإرسال…", "Sending…") : t("إنشاء العضوية", "Create membership")}
              </Button>
            </form>
            <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              {t("أو", "or")}
              <span className="h-px flex-1 bg-border" />
            </div>
            <Button variant="outline" className="w-full" disabled={busy} onClick={() => void google()}>
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
                <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
              </svg>
              {t("المتابعة باستخدام Google", "Continue with Google")}
            </Button>
            <p className="mt-6 text-center text-sm">
              {t("لديك عضوية؟", "Already a member?")}{" "}
              <Link to="/auth" className="font-semibold text-gold underline">
                {t("تسجيل الدخول", "Sign in")}
              </Link>
            </p>
          </>
        )}
        <p className="mt-6 text-center text-sm">
          <Link to="/membership" className="text-muted-foreground underline">
            {t("تعرّف على مستويات العضوية ومزاياها", "See the membership tiers and benefits")}
          </Link>
        </p>
      </div>
    </main>
  );
}
