import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, CircleAlert, Eye, EyeOff, MailCheck } from "lucide-react";
import { SiteLogo } from "@/components/site-logo";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { LanguageToggle } from "@/components/geography/language-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useServerFn } from "@tanstack/react-start";
import { signInWithMemberNo } from "@/lib/membership.functions";
import { clearRememberedIdentifier, rememberedLogin, setRemember } from "@/lib/remember";
import { reportLoginFailure, resendConfirmation } from "@/lib/login-attempts.functions";
import {
  CONFIRMATION_LINK_MESSAGES,
  LOGIN_MESSAGES,
  RESEND_WAIT_SECONDS,
  confirmationLinkProblem,
  loginOutcome,
  type ConfirmationLinkProblem,
  type LoginOutcome,
} from "@/lib/login-attempts";
export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { confirmed?: string } => ({ ...((s["confirmed"] === "1" || s["confirmed"] === 1) ? { confirmed: "1" } : {}) }),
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
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  /** `attempt` restarts the alert pulse on every refused sign-in, even with the same outcome. */
  const [failure, setFailure] = useState<{ outcome: LoginOutcome; attempt: number } | null>(null);
  const [wait, setWait] = useState(0);
  const [linkProblem, setLinkProblem] = useState<ConfirmationLinkProblem | null>(null);
  const [resending, setResending] = useState(false);
  const [remember, setRememberMe] = useState(true);
  const byMemberNo = useServerFn(signInWithMemberNo);
  const report = useServerFn(reportLoginFailure);
  const resend = useServerFn(resendConfirmation);
  const router = useRouter();
  const { confirmed } = Route.useSearch();
  useEffect(() => {
    if (confirmed !== "1") return;
    let cancelled = false;
    const open = async () => {
      const { data } = await supabase.auth.getUser();
      if (!cancelled && data.user?.email_confirmed_at) await router.navigate({ to: "/my-membership" });
    };
    void open();
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session?.user.email_confirmed_at && !cancelled) void router.navigate({ to: "/my-membership" });
    });
    return () => { cancelled = true; data.subscription.unsubscribe(); };
  }, [confirmed, router]);
  useEffect(() => {
    // A refused confirmation link returns here with the reason in the address; show it, then tidy the address.
    const problem = confirmationLinkProblem(window.location.hash, window.location.search);
    if (!problem) return;
    setLinkProblem(problem);
    window.history.replaceState(window.history.state, "", `${window.location.pathname}?confirmed=1`);
  }, []);
  useEffect(() => {
    const saved = rememberedLogin();
    setRememberMe(saved.remember);
    setEmail((current) => current || saved.identifier);
  }, []);
  useEffect(() => {
    if (wait <= 0) return;
    const timer = window.setTimeout(() => setWait((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);
  const refuse = (outcome: LoginOutcome) =>
    setFailure((previous) => ({ outcome, attempt: (previous?.attempt ?? 0) + 1 }));
  async function sendConfirmationAgain() {
    setResending(true);
    setMessage("");
    try {
      const result = await resend({ data: { identifier: email.trim(), password } });
      setMessage(
        result.ok
          ? t(
              "أرسلنا رابط التأكيد من جديد إلى بريدك المسجل. تفقّد صندوق الوارد والرسائل غير المرغوب فيها.",
              "We sent the confirmation link to your registered email again. Check your inbox and spam folder.",
            )
          : t(
              "تعذر إرسال رابط التأكيد الآن. حاول مرة أخرى بعد قليل.",
              "The confirmation link could not be sent right now. Please try again shortly.",
            ),
      );
    } catch {
      setMessage(
        t(
          "تعذر إرسال رابط التأكيد الآن. حاول مرة أخرى بعد قليل.",
          "The confirmation link could not be sent right now. Please try again shortly.",
        ),
      );
    } finally {
      setWait(RESEND_WAIT_SECONDS);
      setResending(false);
    }
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    if (mode === "forgot") setFailure(null);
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
          if (error) {
            const outcome = loginOutcome(error);
            // Only a refusal by the sign-in service is logged, never a network problem or the password.
            if (error.status && error.status < 500)
              void report({ data: { email: id, outcome } }).catch(() => undefined);
            refuse(outcome);
            return;
          }
        } else {
          // A membership number is resolved on the server so no email is ever exposed.
          const result = await byMemberNo({ data: { member_no: id, password } });
          if (!result.ok) {
            refuse(result.reason);
            return;
          }
          const { error } = await supabase.auth.setSession({
            access_token: result.access_token,
            refresh_token: result.refresh_token,
          });
          if (error) throw error;
        }
        setFailure(null);
        setRemember(remember, id);
        await openAccount();
      }
    } catch {
      if (mode === "forgot")
        setMessage(
          t("تعذر إرسال رابط الاستعادة. حاول مجدداً.", "The reset link could not be sent. Please try again."),
        );
      else refuse("invalid");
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
              id="username"
              name={mode === "forgot" ? "email" : "username"}
              dir="ltr"
              type={mode === "forgot" ? "email" : "text"}
              required
              maxLength={255}
              value={email}
              autoComplete={mode === "forgot" ? "email" : "username"}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          {mode !== "forgot" && (
            <div className="grid gap-2 text-sm">
              <label htmlFor="password">{t("كلمة المرور", "Password")}</label>
              <div className="relative">
                <Input
                  id="password"
                  name="password"
                  dir="ltr"
                  type={showPassword ? "text" : "password"}
                  className="pr-12"
                  required
                  minLength={8}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full"
                  aria-label={showPassword ? t("إخفاء كلمة المرور", "Hide password") : t("إظهار كلمة المرور", "Show password")}
                  aria-pressed={showPassword}
                  aria-controls="password"
                  onClick={() => setShowPassword((shown) => !shown)}
                >
                  {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                </Button>
              </div>
            </div>
          )}
          {mode !== "forgot" && (
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={remember} onCheckedChange={(v) => {
                setRememberMe(v === true);
                if (v !== true) clearRememberedIdentifier();
              }} />
              {t("تذكرني", "Remember me")}
            </label>
          )}
          {mode === "login" && (
            <p className="text-xs text-muted-foreground">
              {t(
                "يتذكر الموقع البريد أو رقم العضوية ويبقيك مسجلاً. حفظ كلمة المرور وتعبئتها من إعدادات متصفحك.",
                "The site remembers your email or membership number and keeps you signed in. Password saving and autofill are managed by your browser.",
              )}
            </p>
          )}
          {linkProblem && mode === "login" && (
            <div
              role="alert"
              data-testid="confirmation-link-problem"
              data-problem={linkProblem}
              className="login-alert flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm font-semibold leading-relaxed text-destructive"
            >
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{isAr ? CONFIRMATION_LINK_MESSAGES[linkProblem].ar : CONFIRMATION_LINK_MESSAGES[linkProblem].en}</span>
            </div>
          )}
          {failure && mode === "login" && (
            <div
              key={failure.attempt}
              role="alert"
              data-testid="login-failure"
              data-outcome={failure.outcome}
              className="login-alert rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm font-semibold leading-relaxed text-destructive"
            >
              <p className="flex items-start gap-2">
                <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{isAr ? LOGIN_MESSAGES[failure.outcome].ar : LOGIN_MESSAGES[failure.outcome].en}</span>
              </p>
              {failure.outcome === "unconfirmed" && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-3 w-full border-destructive/40 bg-background text-foreground"
                  disabled={resending || wait > 0}
                  onClick={() => void sendConfirmationAgain()}
                >
                  <MailCheck aria-hidden="true" />
                  {resending
                    ? t("جارٍ الإرسال…", "Sending…")
                    : wait > 0
                      ? t(`إعادة الإرسال متاحة بعد ${wait} ثانية`, `You can resend in ${wait}s`)
                      : t("إعادة إرسال رابط التأكيد", "Resend confirmation link")}
                </Button>
              )}
            </div>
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
        <div className="mt-5 flex justify-center gap-3">
          <Button asChild variant="link">
            <Link to="/join">{t("عضوية جديدة", "New membership")}</Link>
          </Button>
          <Button
            variant="link"
            onClick={() => {
              setMode(mode === "forgot" ? "login" : "forgot");
              setShowPassword(false);
              setFailure(null);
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
