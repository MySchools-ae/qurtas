import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { LanguageToggle } from "@/components/geography/language-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "تعيين كلمة المرور | قرطاس" },
      { name: "description", content: "تعيين كلمة مرور جديدة لحساب قرطاس." },
      { property: "og:title", content: "تعيين كلمة المرور | قرطاس" },
      { property: "og:description", content: "استعادة الدخول إلى قرطاس." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPassword,
});
function ResetPassword() {
  const { dir, t } = useLang();
  const [valid, setValid] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    // An invitation link signs the invited member in the same way, so they set their first password here.
    const type = new URLSearchParams(window.location.hash.slice(1)).get("type");
    const recovery = type === "recovery" || type === "invite";
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || (recovery && event === "SIGNED_IN")) setValid(true);
    });
    if (recovery) void supabase.auth.getUser().then(({ data }) => setValid(!!data.user));
    return () => subscription.unsubscribe();
  }, []);
  async function save(e: FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      setMessage(t("كلمتا المرور غير متطابقتين", "Passwords do not match"));
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setMessage(
        t(
          "تعذر تحديث كلمة المرور، افتح رابط استعادة جديداً.",
          "Could not update password. Open a new recovery link.",
        ),
      );
      return;
    }
    setDone(true);
    setMessage(t("تم تعيين كلمة المرور الجديدة.", "Your new password has been set."));
  }
  return (
    <main dir={dir} className="relative flex min-h-screen items-center justify-center p-5">
      <div className="absolute end-5 top-5">
        <LanguageToggle />
      </div>
      <div className="w-full max-w-md">
        <h1 className="mb-6 font-display text-3xl text-gold">
          {t("قرطاس · كلمة مرور جديدة", "Qurtas · New Password")}
        </h1>
        {valid && !done ? (
          <form onSubmit={(e) => void save(e)} className="grid gap-4">
            <label>
              {t("كلمة المرور الجديدة", "New Password")}
              <Input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            <label>
              {t("تأكيد كلمة المرور", "Confirm Password")}
              <Input
                type="password"
                required
                minLength={8}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </label>
            <Button disabled={busy}>
              {busy ? t("جارٍ الحفظ…", "Saving…") : t("حفظ كلمة المرور", "Save Password")}
            </Button>
          </form>
        ) : (
          <p>
            {done
              ? message
              : t(
                  "افتح رابط الاستعادة المرسل إلى بريدك لتعيين كلمة مرور جديدة.",
                  "Open the recovery link sent to your email to set a new password.",
                )}
          </p>
        )}
        {!done && message && (
          <p role="status" className="mt-3">
            {message}
          </p>
        )}
        {done && (
          <Button asChild className="mt-5 w-full">
            <Link to="/my-membership">{t("فتح عضويتي", "Open my membership")}</Link>
          </Button>
        )}
        <Button asChild variant="link" className="mt-5">
          <Link to="/auth">{t("العودة إلى تسجيل الدخول", "Back to Sign In")}</Link>
        </Button>
      </div>
    </main>
  );
}
