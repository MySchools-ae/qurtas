import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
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
  const [valid, setValid] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const recovery = new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery";
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setValid(true);
    });
    if (recovery) void supabase.auth.getUser().then(({ data }) => setValid(!!data.user));
    return () => subscription.unsubscribe();
  }, []);
  async function save(e: FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      setMessage("كلمتا المرور غير متطابقتين");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setMessage("تعذر تحديث كلمة المرور، افتح رابط استعادة جديداً.");
      return;
    }
    setDone(true);
    setMessage("تم تعيين كلمة المرور الجديدة.");
  }
  return (
    <main dir="rtl" className="flex min-h-screen items-center justify-center p-5">
      <div className="w-full max-w-md">
        <h1 className="mb-6 font-display text-3xl text-gold">قرطاس · كلمة مرور جديدة</h1>
        {valid && !done ? (
          <form onSubmit={(e) => void save(e)} className="grid gap-4">
            <label>
              كلمة المرور الجديدة
              <Input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            <label>
              تأكيد كلمة المرور
              <Input
                type="password"
                required
                minLength={8}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </label>
            <Button disabled={busy}>{busy ? "جارٍ الحفظ…" : "حفظ كلمة المرور"}</Button>
          </form>
        ) : (
          <p>{done ? message : "افتح رابط الاستعادة المرسل إلى بريدك لتعيين كلمة مرور جديدة."}</p>
        )}
        {!done && message && (
          <p role="status" className="mt-3">
            {message}
          </p>
        )}
        <Button asChild variant="link" className="mt-5">
          <Link to="/auth">العودة إلى تسجيل الدخول</Link>
        </Button>
      </div>
    </main>
  );
}
