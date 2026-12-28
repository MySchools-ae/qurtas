import { useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { ChevronDown, CircleAlert, Eye, EyeOff, MailCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { isDisposableEmail } from "@/lib/membership";
import { reportSignupAttempt } from "@/lib/signup-notice.functions";
import { useLang } from "@/lib/i18n";
import { DEFAULT_DIAL_ISO, dialCodeFor, dialCountries, flagUrl, phoneDigits } from "@/lib/dial-codes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

/** Automated submissions arrive faster than a person can fill five fields. */
const HUMAN_MIN_MS = 3000;

function Flag({ iso }: { iso: string }) {
  return (
    <img
      src={flagUrl(iso)}
      alt=""
      width={24}
      height={16}
      loading="lazy"
      className="h-4 w-6 shrink-0 rounded-xs border object-cover"
    />
  );
}

function DialSelect({ iso, onChange }: { iso: string; onChange: (iso: string) => void }) {
  const { t, lang, dir } = useLang();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const countries = useMemo(() => (open ? dialCountries(lang) : []), [open, lang]);
  const q = query.trim().toLowerCase();
  const digits = phoneDigits(query);
  const shown = countries.filter(
    (c) =>
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.iso.toLowerCase() === q ||
      (digits !== "" && c.dial.startsWith(digits)),
  );
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          dir="ltr"
          className="shrink-0 gap-2 px-3"
          aria-label={t("رمز البلد", "Country code")}
          data-testid="dial-trigger"
        >
          <Flag iso={iso} />
          <span className="font-semibold">+{dialCodeFor(iso)}</span>
          <ChevronDown className="size-4 opacity-60" />
        </Button>
      </PopoverTrigger>
      <PopoverContent dir={dir} align="start" className="w-72 p-2">
        <Input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("ابحث باسم البلد أو الرمز الدولي", "Search by country or code")}
          aria-label={t("بحث عن البلد", "Search country")}
        />
        <ul className="mt-2 max-h-60 overflow-y-auto" role="listbox" aria-label={t("البلدان", "Countries")}>
          {shown.map((c) => (
            <li key={c.iso}>
              <button
                type="button"
                role="option"
                aria-selected={c.iso === iso}
                className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-start text-sm hover:bg-muted aria-selected:bg-muted"
                onClick={() => {
                  onChange(c.iso);
                  setOpen(false);
                  setQuery("");
                }}
              >
                <Flag iso={c.iso} />
                <span className="min-w-0 flex-1 truncate">{c.name}</span>
                <span dir="ltr" className="text-muted-foreground">
                  +{c.dial}
                </span>
              </button>
            </li>
          ))}
          {!shown.length && (
            <li className="px-2 py-3 text-sm text-muted-foreground">
              {t("لا توجد بلدان مطابقة", "No matching countries")}
            </li>
          )}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

/** Registration fields shared by the home dialog and the join page. */
export function JoinForm({ footer, onRegistered }: { footer?: ReactNode; onRegistered?: () => void }) {
  const { t, dir } = useLang();
  const router = useRouter();
  const startedAt = useRef(Date.now());
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [iso, setIso] = useState(DEFAULT_DIAL_ISO);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setMessage("");
    if (isDisposableEmail(email)) {
      setMessage(t("استخدم بريداً دائماً يمكنك تأكيد ملكيته، وليس بريداً مؤقتاً.", "Use a permanent email address you can verify, not a temporary one."));
      return;
    }
    const national = phoneDigits(phone);
    if (national.length < 4 || national.length > 15) {
      setMessage(t("اكتب رقم هاتف صحيحاً بالأرقام فقط.", "Enter a valid phone number, digits only."));
      return;
    }
    if (password !== confirm) {
      setMessage(t("رمز المرور وتأكيده غير متطابقين.", "The password and its confirmation do not match."));
      return;
    }
    // The hidden field stays empty for people; a filled one or an instant submit is automated.
    if (website || Date.now() - startedAt.current < HUMAN_MIN_MS) {
      setMessage(t("تعذر التحقق من الطلب، حاول بعد لحظات.", "We could not verify the request, try again in a moment."));
      return;
    }
    setBusy(true);
    try {
      const dial = dialCodeFor(iso);
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth?confirmed=1`,
          data: {
            full_name: fullName.trim(),
            phone: `+${dial} ${national}`,
            dial_code: dial,
            phone_national: national,
          },
        },
      });
      if (error) throw error;
      if (data.session) {
        await router.navigate({ to: "/my-membership" });
        return;
      }
      // An address that already has an account gets no new one; its owner is told by email only,
      // and this screen stays the same either way so it never reveals who is a member.
      if (data.user?.identities?.length === 0)
        await reportSignupAttempt({ data: { email: email.trim() } }).catch(() => undefined);
      setDone(true);
      onRegistered?.();
    } catch {
      setMessage(
        t(
          "تعذر إنشاء العضوية. تحقق من البريد ورمز المرور (8 خانات على الأقل) ثم حاول مجدداً.",
          "Could not create the membership. Check the email and password (at least 8 characters) and try again.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  if (done)
    return (
      <div role="status" className="rounded-xl border bg-card p-6 text-center leading-relaxed">
        <MailCheck className="mx-auto size-10 text-join" />
        <p className="mt-3 font-bold">{t("مرحباً بك في عائلتنا", "Welcome to our family")}</p>
        <p className="mt-2 text-sm text-muted-foreground">
          {t(
            "أرسلنا رسالة تأكيد إلى بريدك. افتحها وأكّد البريد، ثم سجّل الدخول لترى رقم عضويتك. يبقى الحساب قيد الاعتماد إلى أن تعتمده إدارة قرطاس.",
            "We sent a confirmation message to your email. Confirm it, then sign in to see your membership number. The account stays pending until Qurtas administration approves it.",
          )}
        </p>
        <Button asChild className="mt-5 w-full">
          <Link to="/auth">{t("تسجيل الدخول", "Sign in")}</Link>
        </Button>
      </div>
    );

  return (
    <>
      <form onSubmit={(e) => void submit(e)} className="space-y-4" data-testid="join-form">
        <label className="grid gap-2 text-sm">
          <span>{t("الاسم", "Name")} <span aria-hidden="true" className="text-destructive">*</span></span>
          <Input required minLength={2} maxLength={120} autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </label>
        <label className="grid gap-2 text-sm">
          <span>{t("البريد الإلكتروني", "Email")} <span aria-hidden="true" className="text-destructive">*</span></span>
          <Input dir="ltr" type="email" required maxLength={255} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <div className="grid gap-2 text-sm">
          <label htmlFor="join-phone">{t("رقم الهاتف", "Phone number")} <span aria-hidden="true" className="text-destructive">*</span></label>
          <div dir="ltr" className="flex gap-2">
            <DialSelect iso={iso} onChange={setIso} />
            <Input
              id="join-phone"
              dir="ltr"
              type="tel"
              inputMode="numeric"
              required
              maxLength={20}
              autoComplete="tel-national"
              className="min-w-0 flex-1"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

        </div>
        <div className="grid gap-2 text-sm">
          <div className="flex items-center gap-2">
            <label htmlFor="join-password">{t("رمز المرور", "Password")} <span aria-hidden="true" className="text-destructive">*</span></label>
            <TooltipProvider delayDuration={200}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button type="button" aria-label={t("متطلبات رمز المرور", "Password requirements")} className="rounded-full text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring">
                    <CircleAlert className="size-4" aria-hidden="true" />
                  </button>
                </TooltipTrigger>
                <TooltipContent dir={dir} className="max-w-[min(22rem,calc(100vw-2rem))] border bg-popover text-sm font-medium leading-relaxed text-muted-foreground">
                  {t(
                    "يجب أن يتكون رمز المرور من 8 خانات أو أكثر وأن يتضمن رمز المرور مزيجاً من الأرقام، والرموز الخاصة، والأحرف الإنجليزية الكبيرة والصغيرة لضمان مستوى أعلى من الأمان",
                    "Your password must be at least 8 characters long and include a mix of numbers, special characters, and uppercase and lowercase English letters for a higher level of security.",
                  )}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <div className="relative">
            <Input id="join-password" dir="ltr" type={showPassword ? "text" : "password"} className="pr-12" required minLength={8} maxLength={72} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0 h-full" aria-label={showPassword ? t("إخفاء رمز المرور", "Hide password") : t("إظهار رمز المرور", "Show password")} aria-pressed={showPassword} aria-controls="join-password" onClick={() => setShowPassword((shown) => !shown)}>
              {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
            </Button>
          </div>
        </div>
        <div className="grid gap-2 text-sm">
          <label htmlFor="join-confirm-password">{t("تأكيد رمز المرور", "Confirm password")} <span aria-hidden="true" className="text-destructive">*</span></label>
          <div className="relative">
            <Input id="join-confirm-password" dir="ltr" type={showConfirm ? "text" : "password"} className="pr-12" required minLength={8} maxLength={72} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0 h-full" aria-label={showConfirm ? t("إخفاء تأكيد رمز المرور", "Hide confirmed password") : t("إظهار تأكيد رمز المرور", "Show confirmed password")} aria-pressed={showConfirm} aria-controls="join-confirm-password" onClick={() => setShowConfirm((shown) => !shown)}>
              {showConfirm ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
            </Button>
          </div>
        </div>
        <div aria-hidden="true" className="absolute -start-[9999px] size-px overflow-hidden">
          <input tabIndex={-1} autoComplete="off" name="website" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </div>
        {message && (
          <p role="alert" className="rounded-md border bg-muted p-3 text-sm leading-relaxed">
            {message}
          </p>
        )}
        <Button className="w-full bg-join text-join-foreground hover:bg-join/90" size="lg" disabled={busy}>
          {busy ? t("جارٍ الإرسال…", "Sending…") : t("إنشاء العضوية", "Create membership")}
        </Button>
      </form>
      {footer}
    </>
  );
}

/** Green pill shown to signed-out visitors; opens the registration dialog in place. */
export function JoinButton() {
  const { t, dir } = useLang();
  const [open, setOpen] = useState(false);
  const [registered, setRegistered] = useState(false);
  return (
    <>
      <Button
        data-testid="join-button"
        className="rounded-full bg-join px-5 font-bold text-join-foreground hover:bg-join/90"
        onClick={() => {
          setRegistered(false);
          setOpen(true);
        }}
      >
        {t("انضم إلينا", "Join us")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent aria-describedby={undefined} dir={dir} className="max-h-[92vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-bold text-gold">
              {registered ? t("قرطاس", "QURTAS") : t("مرحباً بك في قرطاس", "Welcome to QURTAS")}
            </DialogTitle>

          </DialogHeader>
          {open && (
            <JoinForm
              onRegistered={() => setRegistered(true)}
              footer={
                <p className="mt-4 text-center text-sm">
                  {t("لديك عضوية؟", "Already a member?")}{" "}
                  <Link to="/auth" className="font-semibold text-gold underline">
                    {t("تسجيل الدخول", "Sign in")}
                  </Link>
                </p>
              }
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
