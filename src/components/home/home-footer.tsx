import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowUp,
  FileText,
  Instagram,
  LockKeyhole,
  Mail,
  MessageCircle,
  RotateCcw,
  Send,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { subscribeToNewsletter } from "@/lib/newsletter.functions";
import { useLang } from "@/lib/i18n";
import { QurtasLogo } from "./home-header";

const policyCards = [
  { slug: "terms", ar: "الشروط والأحكام", en: "Terms & Conditions", icon: FileText },
  { slug: "returns", ar: "سياسة الإرجاع", en: "Return Policy", icon: RotateCcw },
  { slug: "support", ar: "سياسة الدعم", en: "Support Policy", icon: ShieldCheck },
  { slug: "privacy", ar: "سياسة الخصوصية", en: "Privacy Policy", icon: LockKeyhole },
];

export function HomeFooter() {
  const { t, isAr } = useLang();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  async function subscribe(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await subscribeToNewsletter({ data: { email } });
      setEmail("");
      toast.success(
        t("تم تسجيل اشتراكك في النشرة البريدية", "Your newsletter subscription is confirmed"),
      );
    } catch {
      toast.error(
        t(
          "تعذر إتمام الاشتراك، تحقق من البريد وحاول مجدداً",
          "Could not subscribe. Check your email and try again",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  function comingSoon(label: string) {
    toast.info(t(`${label} ستتوفر قريباً`, `${label} will be available soon`));
  }

  return (
    <footer className="mt-20 bg-ink text-paper">
      <div className="home-container relative -top-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {policyCards.map(({ slug, ar, en, icon: Icon }) => (
          <Link key={slug} to="/policies/$slug" params={{ slug }} className="policy-card">
            <Icon className="size-6 text-gold" />
            <span>{t(ar, en)}</span>
          </Link>
        ))}
      </div>

      <div className="home-container grid gap-10 pb-12 pt-3 md:grid-cols-2 lg:grid-cols-[1.35fr_1fr_0.8fr_0.8fr]">
        <div>
          <QurtasLogo />
          <p className="mt-5 max-w-md text-sm leading-7 text-paper/70">
            {t(
              "موسوعة توثق العملات الورقية وتاريخها، ومساحة تجمع هواة المقتنيات في مكان واحد.",
              "An encyclopedia documenting banknotes and their history, and a home for collectors.",
            )}
          </p>
          <form onSubmit={(event) => void subscribe(event)} className="mt-6">
            <label
              htmlFor="newsletter-email"
              className="mb-2 block text-sm font-semibold text-gold"
            >
              {t("النشرة البريدية", "Newsletter")}
            </label>
            <div className="flex max-w-md gap-2">
              <Input
                id="newsletter-email"
                dir="ltr"
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder={t("بريدك الإلكتروني", "Your email address")}
                className="border-paper/20 bg-paper/10 text-paper placeholder:text-paper/50"
              />
              <Button
                type="submit"
                disabled={busy}
                className="shrink-0 bg-gold text-primary-foreground hover:bg-gold/90"
              >
                <Send className="size-4" />
                {busy ? t("جارٍ الاشتراك…", "Subscribing…") : t("اشتراك", "Subscribe")}
              </Button>
            </div>
          </form>
        </div>

        <div>
          <h2 className="footer-heading">{t("تواصل معنا", "Contact us")}</h2>
          <div className="mt-5 space-y-4 text-sm text-paper/75">
            <a href="mailto:info@qurtas.net" className="footer-contact" dir="ltr">
              <Mail className="size-4 text-gold" /> info@qurtas.net
            </a>
            <a
              href="https://wa.me/971555222050"
              target="_blank"
              rel="noreferrer"
              className="footer-contact"
              dir="ltr"
            >
              <MessageCircle className="size-4 text-gold" /> +971 55 522 2050
            </a>
            <p className="text-xs text-paper/50">
              {t("التواصل عبر WhatsApp أو البريد الإلكتروني", "Contact us via WhatsApp or email")}
            </p>
          </div>
        </div>

        <div>
          <h2 className="footer-heading">{t("روابط تهمك", "Useful links")}</h2>
          <nav className="footer-links" aria-label={t("روابط تهمك", "Useful links")}>
            <Link to="/guide/$slug" params={{ slug: "membership" }}>
              {t("ترقية العضوية", "Membership upgrade")}
            </Link>
            <Link to="/guide/$slug" params={{ slug: "rewards" }}>
              {t("نقاط مكافآت قرطاس", "Qurtas rewards")}
            </Link>
            <Link to="/guide/$slug" params={{ slug: "grading" }}>
              {t("كفاءة العملة", "Banknote grading")}
            </Link>
            <Link to="/guide/$slug" params={{ slug: "condition" }}>
              {t("حالة العملة", "Banknote condition")}
            </Link>
            <Link to="/guide/$slug" params={{ slug: "faq" }}>
              {t("الأسئلة المتكررة", "Frequently asked questions")}
            </Link>
          </nav>
        </div>

        <div>
          <h2 className="footer-heading">{t("حسابي", "My account")}</h2>
          <nav className="footer-links" aria-label={t("حسابي", "My account")}>
            <Link to="/auth">{t("تسجيل الدخول", "Sign in")}</Link>
            <button type="button" onClick={() => comingSoon(t("سجل الطلبات", "Order history"))}>
              {t("سجل الطلبات", "Order history")}
            </button>
            <button type="button" onClick={() => comingSoon(t("الأمنيات", "Wishlist"))}>
              {t("أمنياتي", "My wishlist")}
            </button>
            <button type="button" onClick={() => comingSoon(t("تعقب الطلب", "Order tracking"))}>
              {t("تعقب مسار الطلب", "Track your order")}
            </button>
          </nav>
        </div>
      </div>

      <div className="border-t border-paper/10">
        <div className="home-container flex min-h-20 flex-wrap items-center justify-between gap-4 py-4 text-xs text-paper/60">
          <Button
            type="button"
            size="icon"
            variant="ghost"
            disabled
            title={t("إنستغرام — قريباً", "Instagram — coming soon")}
            aria-label={t("إنستغرام — قريباً", "Instagram — coming soon")}
            className="text-paper/50"
          >
            <Instagram className="size-5" />
          </Button>
          <p>
            © {new Date().getFullYear()}{" "}
            {t("قرطاس. جميع الحقوق محفوظة", "Qurtas. All rights reserved")}
          </p>
          <Button
            type="button"
            size="icon"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label={t("العودة إلى أعلى الصفحة", "Back to top")}
            className="rounded-full bg-gold text-primary-foreground hover:bg-gold/90"
          >
            <ArrowUp className={isAr ? "-rotate-0" : ""} />
          </Button>
        </div>
      </div>
    </footer>
  );
}
