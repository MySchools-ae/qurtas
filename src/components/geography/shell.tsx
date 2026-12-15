import { Link, useRouter } from "@tanstack/react-router";
import {
  Images,
  Globe2,
  Map,
  BookOpen,
  Home,
  Store,
  ArrowUpLeft,
  ArrowUpRight,
  LogOut,
  Menu,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useLang } from "@/lib/i18n";
import { LanguageToggle } from "./language-toggle";
import { ThemeToggle } from "./theme-toggle";
import { CurrencySelect } from "@/components/storefront/currency-select";
import { CartButton } from "@/components/souq/cart-context";
import { SiteLogo } from "@/components/site-logo";

type Active =
  "countries" | "continents" | "atlas" | "qurtapedia" | "public-qurtapedia" | "souq" | "media";
type NavEntry = {
  key: Active | "home";
  to: "/" | "/qurtapedia" | "/souq" | "/continents" | "/countries" | "/qurtapedia-admin" | "/souq-admin" | "/media-library";
  icon: LucideIcon;
  ar: string;
  en: string;
};
/** Visitors see the public pages only; administration tabs never appear here. */
const VISITOR_NAV: NavEntry[] = [
  { key: "home", to: "/", icon: Home, ar: "الرئيسية", en: "Home" },
  { key: "public-qurtapedia", to: "/qurtapedia", icon: BookOpen, ar: "موسوعة قرطاس", en: "QurtaPedia" },
  { key: "souq", to: "/souq", icon: Store, ar: "سوق قرطاس", en: "Souq Qurtas" },
];
/** The admin panel lists administration tabs only, in the owner's order. */
const ADMIN_NAV: NavEntry[] = [
  { key: "continents", to: "/continents", icon: Map, ar: "القارات والتجمعات", en: "Continents & Groups" },
  { key: "countries", to: "/countries", icon: Globe2, ar: "البلدان", en: "Countries" },
  { key: "qurtapedia", to: "/qurtapedia-admin", icon: BookOpen, ar: "موسوعة قرطاس", en: "QurtaPedia" },
  { key: "souq", to: "/souq-admin", icon: Store, ar: "سوق قرطاس", en: "Souq Qurtas" },
  { key: "media", to: "/media-library", icon: Images, ar: "مكتبة الوسائط والهوية", en: "Media & Assets" },
];

export function Shell({
  children,
  active = "countries",
  publicView = false,
}: {
  children: ReactNode;
  active?: Active;
  publicView?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const router = useRouter();
  useEffect(() => {
    setHidden(localStorage.getItem("qurtas-nav") === "hidden");
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  function toggleNav() {
    setHidden((prev) => {
      const next = !prev;
      localStorage.setItem("qurtas-nav", next ? "hidden" : "visible");
      return next;
    });
  }
  const { dir, isAr, t } = useLang();
  const NavArrow = isAr ? ArrowUpLeft : ArrowUpRight;
  const entries = publicView ? VISITOR_NAV : ADMIN_NAV;
  const current = entries.find((entry) => entry.key === active);
  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error(t("تعذر تسجيل الخروج", "Could not sign out"));
      return;
    }
    await router.navigate({ to: "/auth" });
  }
  const menuLabel = open
    ? t("إغلاق شريط التنقل", "Close navigation")
    : t("فتح شريط التنقل", "Open navigation");
  return (
    <div
      dir={dir}
      className={`min-h-screen bg-background ${publicView ? "nav-drawer" : hidden ? "nav-hidden" : ""}`}
    >
      {publicView ? (
        <button
          type="button"
          tabIndex={-1}
          aria-label={t("إغلاق شريط التنقل", "Close navigation")}
          data-testid="nav-backdrop"
          className={`nav-backdrop ${open ? "nav-backdrop-open" : ""}`}
          onClick={() => setOpen(false)}
        />
      ) : (
        <header className="mobile-header border-b bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link to="/" className="flex shrink-0 items-center">
              <SiteLogo className="h-10" />
            </Link>
            <div className="flex items-center gap-2">
              <LanguageToggle />
              <ThemeToggle />
              <Button
                size="icon"
                variant="ghost"
                aria-label={t("قائمة التنقل", "Navigation menu")}
                aria-expanded={open}
                onClick={() => setOpen(!open)}
              >
                {open ? <X /> : <Menu />}
              </Button>
            </div>
          </div>
        </header>
      )}
      <aside
        data-testid="site-sidebar"
        aria-label={t("شريط التنقل الجانبي", "Side navigation")}
        className={`sidebar ${publicView ? "" : "sidebar-admin"} ${open ? "sidebar-open" : ""}`}
      >
        <div className="flex items-center justify-between gap-2 px-6 py-7">
          <Link to="/" className="flex min-w-0 items-center" onClick={() => setOpen(false)}>
            <SiteLogo className="h-16" />
          </Link>
          {publicView && (
            <Button
              size="icon"
              variant="ghost"
              aria-label={t("إغلاق شريط التنقل", "Close navigation")}
              onClick={() => setOpen(false)}
            >
              <X />
            </Button>
          )}
        </div>
        <div className="mx-5 border-t border-border" />
        <div className="px-6 pb-3 pt-7 text-xs text-muted-foreground">
          {publicView ? t("تصفح قرطاس", "Browse Qurtas") : t("لوحة الإدارة", "Admin Panel")}
        </div>
        <nav
          className="space-y-2 px-3"
          aria-label={
            publicView ? t("تنقل الموقع", "Site navigation") : t("تنقل الإدارة", "Admin navigation")
          }
        >
          {entries.map((entry) => (
            <Button
              key={entry.key}
              asChild
              variant="ghost"
              className={`nav-item ${active === entry.key ? "nav-active" : ""}`}
            >
              <Link to={entry.to} onClick={() => setOpen(false)}>
                <entry.icon />
                {t(entry.ar, entry.en)}
              </Link>
            </Button>
          ))}
        </nav>
        <div className="mt-auto border-t p-5">
          {publicView ? (
            <Button asChild variant="outline" className="w-full">
              <Link to="/admin">
                {t("دخول المسؤول", "Admin Sign In")}
                <NavArrow />
              </Link>
            </Button>
          ) : (
            <>
              <div className="mb-3 flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-full bg-card text-gold">
                  {t("ق", "Q")}
                </span>
                <div className="text-sm">
                  {t("مسؤول قرطاس", "Qurtas Admin")}
                  <span className="block text-xs text-muted-foreground">
                    {t("لوحة الإدارة", "Admin Panel")}
                  </span>
                </div>
              </div>
              <Button
                variant="ghost"
                className="w-full justify-start text-muted-foreground"
                onClick={() => void signOut()}
              >
                <LogOut />
                {t("تسجيل الخروج", "Sign Out")}
              </Button>
            </>
          )}
        </div>
      </aside>
      <div className="workspace">
        {publicView ? (
          <header className="sticky top-0 z-20 border-b bg-card">
            <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2 md:px-8">
              <div className="flex min-w-0 items-center gap-2">
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={menuLabel}
                  aria-expanded={open}
                  data-testid="nav-toggle"
                  onClick={() => setOpen(!open)}
                >
                  <Menu />
                </Button>
                <Link to="/" className="flex shrink-0 items-center">
                  <SiteLogo className="h-10" />
                </Link>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <CartButton />
                <CurrencySelect compact />
                <LanguageToggle />
                <ThemeToggle />
              </div>
            </div>
          </header>
        ) : (
          <header className="desktop-header flex h-20 items-center justify-between gap-3 border-b bg-card px-8">
            <div className="flex min-w-0 items-center gap-2">
              <Button
                size="icon"
                variant="ghost"
                aria-label={
                  hidden
                    ? t("إظهار شريط التنقل", "Show navigation")
                    : t("إخفاء شريط التنقل", "Hide navigation")
                }
                aria-expanded={!hidden}
                onClick={toggleNav}
              >
                {hidden ? <Menu /> : <X />}
              </Button>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>{t("قرطاس", "Qurtas")}</span>
                <span>/</span>
                <span>{t("لوحة الإدارة", "Admin Panel")}</span>
                <span>/</span>
                <span className="text-foreground">
                  {current ? t(current.ar, current.en) : t("لوحة الإدارة", "Admin Panel")}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="size-2 rounded-full bg-gold" />{" "}
                {t("إدارة البيانات", "Data Management")}
              </span>
              <LanguageToggle />
              <ThemeToggle />
            </div>
          </header>
        )}
        <main className="mx-auto max-w-[1500px] px-5 py-7 md:px-8 md:py-9">{children}</main>
        <footer className="mx-5 mt-8 flex flex-wrap items-center justify-between gap-2 border-t py-5 text-xs text-muted-foreground md:mx-8">
          <span>
            {t("قرطاس · موسوعة العملات الورقية العالمية", "Qurtas · World Banknotes Encyclopedia")}
          </span>
          <span>
            {t("القارات · البلدان · العملات الورقية", "Continents · Countries · Banknotes")}
          </span>
        </footer>
      </div>
    </div>
  );
}
