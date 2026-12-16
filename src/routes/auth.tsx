import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { SiteLogo } from "@/components/site-logo";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useLang } from "@/lib/i18n";
import { LanguageToggle } from "@/components/geography/language-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useServerFn } from "@tanstack/react-start";
import { signInWithMemberNo } from "@/lib/membership.functions";
import { setRemember } from "@/lib/remember";
export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "تسجيل الدخول | قرطاس" },
      { name: "description", content: "تسجيل دخول أعضاء قرطاس ومسؤول الموقع." },
      { property: "og:title", content: "تسجيل الدخول | قرطاس" },
      { property: "og:description", content: "ادخل إلى عضويتك في قرطاس." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Auth,
});
function Auth() {
  const { dir, isAr, t } = useLang();
  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [remember, setRememberMe] = useState(true);
  const byMemberNo = useServerFn(signInWithMemberNo);
  const router = useRouter();
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setMessage(
          t(
            "إذا كان البريد مسجلاً، ستصلك رسالة لإعادة تعيين كلمة المرور.",
            "If this email is registered, you will receive a password reset link.",
          ),
        );
      } else {
        const id = email.trim();
        if (id.includes("@")) {
          const { error } = await supabase.auth.signInWithPassword({ email: id, password });
          if (error) throw error;
        } else {
          // A membership number is resolved on the server so no email is ever exposed.
          const result = await byMemberNo({ data: { member_no: id, password } });
          if (!result.ok) throw new Error("sign-in failed");
          const { error } = await supabase.auth.setSession({
            access_token: result.access_token,
            refresh_token: result.refresh_token,
          });
          if (error) throw error;
        }
        setRemember(remember);
        await openAccount();
      }
    } catch {
      setMessage(
        t(
          "تعذر إتمام الطلب. تحقق من البيانات وتأكيد البريد ثم حاول مجدداً.",
          "Could not complete the request. Check your details and email confirmation, then try again.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  /** Administrators open the admin panel; members open their membership. */
  async function openAccount() {
    const { data } = await supabase.auth.getUser();
    const role = data.user
      ? await supabase.rpc("has_role", { _user_id: data.user.id, _role: "admin" })
      : null;
    await router.navigate({ to: role?.data ? "/admin" : "/my-membership" });
  }
  async function social(provider: "google" | "lovable") {
    setBusy(true);
    setMessage("");
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: window.location.origin,
      });
      if (result.error) throw result.error;
      if (!result.redirected) await openAccount();
    } catch {
      setMessage(t("تعذر تسجيل الدخول، حاول مجدداً.", "Could not sign in, please try again."));
    } finally {
      setBusy(false);
    }
  }
  const BackArrow = isAr ? ArrowLeft : ArrowRight;
  return (
    <main
      dir={dir}
      className="relative flex min-h-screen flex-col items-center justify-center px-5 py-10"
    >
      <div className="absolute end-5 top-5">
        <LanguageToggle />
      </div>
      <Link to="/" className="mb-10 flex items-center">
        <SiteLogo className="h-24" />
      </Link>
      <div className="w-full max-w-md">
        <h1 className="text-center text-2xl font-bold">
          {mode === "login"
            ? t("تسجيل الدخول", "Sign In")
            : t("استعادة كلمة المرور", "Reset Password")}
        </h1>
        <form onSubmit={(e) => void submit(e)} className="mt-8 space-y-5">
          <label className="grid gap-2 text-sm">
            {mode === "forgot"
              ? t("البريد الإلكتروني", "Email")
              : t("البريد الإلكتروني أو رقم العضوية", "Email or membership number")}
            <Input
              dir="ltr"
              type={mode === "forgot" ? "email" : "text"}
              required
              maxLength={255}
              value={email}
              autoComplete="username"
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          {mode !== "forgot" && (
            <label className="grid gap-2 text-sm">
              {t("كلمة المرور", "Password")}
              <Input
                dir="ltr"
                type="password"
                required
                minLength={8}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
          )}
          {mode !== "forgot" && (
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={remember} onCheckedChange={(v) => setRememberMe(v === true)} />
              {t("تذكرني", "Remember me")}
            </label>
          )}
          {message && (
            <p role="status" className="rounded-md border bg-muted p-3 text-sm leading-relaxed">
              {message}
            </p>
          )}
          <Button className="w-full" size="lg" disabled={busy}>
            {busy
              ? t("جارٍ الإرسال…", "Sending…")
              : mode === "login"
                ? t("تسجيل الدخول", "Sign In")
                : t("إرسال رابط الاستعادة", "Send Reset Link")}
          </Button>
        </form>
        {mode !== "forgot" && (
          <>
            <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              {t("أو", "or")}
              <span className="h-px flex-1 bg-border" />
            </div>
            <div className="grid gap-3">
              <Button variant="outline" disabled={busy} onClick={() => void social("google")}>
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                {t("المتابعة باستخدام Google", "Continue with Google")}
              </Button>
            </div>
          </>
        )}
        <div className="mt-5 flex justify-center gap-3">
          <Button asChild variant="link">
            <Link to="/join">{t("عضوية جديدة", "New membership")}</Link>
          </Button>
          <Button
            variant="link"
            onClick={() => {
              setMode(mode === "forgot" ? "login" : "forgot");
              setMessage("");
            }}
          >
            {mode === "forgot" ? t("العودة للدخول", "Back to sign in") : t("نسيت كلمة المرور؟", "Forgot password?")}
          </Button>
        </div>
        <Button asChild variant="ghost" className="mt-7 w-full">
          <Link to="/">
            {t("العودة إلى الرئيسية", "Back home")}
            <BackArrow />
          </Link>
        </Button>
      </div>
    </main>
  );
}
