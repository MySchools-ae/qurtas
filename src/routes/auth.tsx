import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Feather, ArrowLeft } from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "دخول المسؤول | قرطاس" },
      { name: "description", content: "تسجيل الدخول إلى إدارة موسوعة قرطاس." },
      { property: "og:title", content: "دخول المسؤول | قرطاس" },
      { property: "og:description", content: "إدارة القارات والبلدان في قرطاس." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Auth,
});
function Auth() {
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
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
        setMessage("إذا كان البريد مسجلاً، ستصلك رسالة لإعادة تعيين كلمة المرور.");
      } else if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        setMessage(
          "تحقق من بريدك لتأكيد الحساب، ثم سجل الدخول. صلاحية الإدارة متاحة لبريد المسؤول المحدد فقط.",
        );
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await router.navigate({ to: "/countries" });
      }
    } catch {
      setMessage("تعذر إتمام الطلب. تحقق من البيانات وتأكيد البريد ثم حاول مجدداً.");
    } finally {
      setBusy(false);
    }
  }
  async function social(provider: "google" | "lovable") {
    setBusy(true);
    setMessage("");
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: window.location.origin,
      });
      if (result.error) throw result.error;
      if (!result.redirected) await router.navigate({ to: "/countries" });
    } catch {
      setMessage("تعذر تسجيل الدخول، حاول مجدداً.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main dir="rtl" className="flex min-h-screen flex-col items-center justify-center px-5 py-10">
      <Link to="/" className="mb-10 flex items-center gap-3 font-display text-5xl text-gold">
        <Feather className="size-9" />
        قرطاس
      </Link>
      <div className="w-full max-w-md">
        <h1 className="text-center text-2xl font-bold">
          {mode === "login"
            ? "دخول المسؤول"
            : mode === "signup"
              ? "إنشاء حساب"
              : "استعادة كلمة المرور"}
        </h1>
        <p className="mt-3 text-center text-sm text-muted-foreground">
          إدارة موسوعة العملات الورقية العالمية
        </p>
        <form onSubmit={(e) => void submit(e)} className="mt-8 space-y-5">
          <label className="grid gap-2 text-sm">
            البريد الإلكتروني
            <Input
              dir="ltr"
              type="email"
              required
              value={email}
              autoComplete="email"
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          {mode !== "forgot" && (
            <label className="grid gap-2 text-sm">
              كلمة المرور
              <Input
                dir="ltr"
                type="password"
                required
                minLength={8}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
          )}
          {message && (
            <p role="status" className="rounded-md border bg-muted p-3 text-sm leading-relaxed">
              {message}
            </p>
          )}
          <Button className="w-full" size="lg" disabled={busy}>
            {busy
              ? "جارٍ الإرسال…"
              : mode === "login"
                ? "تسجيل الدخول"
                : mode === "signup"
                  ? "إنشاء الحساب"
                  : "إرسال رابط الاستعادة"}
          </Button>
        </form>
        {mode !== "forgot" && (
          <>
            <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              أو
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
                المتابعة باستخدام Google
              </Button>
              <Button variant="outline" disabled={busy} onClick={() => void social("lovable")}>
                <LovableMark />
                المتابعة باستخدام Lovable
              </Button>
            </div>
          </>
        )}
        <div className="mt-5 flex justify-center gap-3">
          <Button
            variant="link"
            onClick={() => {
              setMode(mode === "signup" ? "login" : "signup");
              setMessage("");
            }}
          >
            {mode === "signup" ? "لدي حساب" : "إنشاء حساب"}
          </Button>
          <Button
            variant="link"
            onClick={() => {
              setMode(mode === "forgot" ? "login" : "forgot");
              setMessage("");
            }}
          >
            {mode === "forgot" ? "العودة للدخول" : "نسيت كلمة المرور؟"}
          </Button>
        </div>
        <Button asChild variant="ghost" className="mt-7 w-full">
          <Link to="/">
            العودة إلى الموسوعة
            <ArrowLeft />
          </Link>
        </Button>
      </div>
    </main>
  );
}
