import { Link, useRouter } from "@tanstack/react-router";
import { Images, IdCard, Globe2, Map, BookOpen, Store, PackageOpen, LogOut, Menu, X, type LucideIcon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useLang } from "@/lib/i18n";
import { LanguageToggle } from "./language-toggle";
import { ThemeToggle } from "./theme-toggle";
import { PublicNavigation } from "./public-navigation";
import { SiteLogo } from "@/components/site-logo";

type Active =
  | "countries"
  | "continents"
  | "atlas"
  | "qurtapedia"
  | "public-qurtapedia"
  | "souq"
  | "lots"
  | "memberships"
  | "media";
type NavEntry = {
  key: Active;
  to: "/continents" | "/countries" | "/qurtapedia-admin" | "/souq-admin" | "/qurtalots-admin" | "/memberships-admin" | "/media-library";
  icon: LucideIcon;
  ar: string;
  en: string;
};
/** The admin panel lists administration tabs only, in the owner's order. */
const ADMIN_NAV: NavEntry[] = [
  { key: "continents", to: "/continents", icon: Map, ar: "القارات والتجمعات", en: "Continents & Groups" },
  { key: "countries", to: "/countries", icon: Globe2, ar: "البلدان", en: "Countries" },
  { key: "qurtapedia", to: "/qurtapedia-admin", icon: BookOpen, ar: "موسوعة قرطاس", en: "QurtaPedia" },
  { key: "souq", to: "/souq-admin", icon: Store, ar: "سوق قرطاس", en: "Souq Qurtas" },
  { key: "lots", to: "/qurtalots-admin", icon: PackageOpen, ar: "مجموعة قرطاس", en: "QurtaLots" },
  { key: "memberships", to: "/memberships-admin", icon: IdCard, ar: "العضويات", en: "Memberships" },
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
    if (!open || publicView) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, publicView]);
  function toggleNav() {
    setHidden((prev) => {
      const next = !prev;
      localStorage.setItem("qurtas-nav", next ? "hidden" : "visible");
      return next;
    });
  }
  const { dir, t } = useLang();
  const current = ADMIN_NAV.find((entry) => entry.key === active);
  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error(t("تعذر تسجيل الخروج", "Could not sign out"));
      return;
    }
    await router.navigate({ to: "/auth" });
  }
  return (
    <div dir={dir} className={`min-h-screen bg-background ${!publicView && hidden ? "nav-hidden" : ""}`}>
      {!publicView && (
        <>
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
          <aside
            data-testid="site-sidebar"
            aria-label={t("شريط التنقل الجانبي", "Side navigation")}
            className={`sidebar sidebar-admin ${open ? "sidebar-open" : ""}`}
          >
            <div className="flex items-center justify-between gap-2 px-6 py-7">
              <Link to="/" className="flex min-w-0 items-center" onClick={() => setOpen(false)}>
                <SiteLogo className="h-16" />
              </Link>
            </div>
            <div className="mx-5 border-t border-border" />
            <div className="px-6 pb-3 pt-7 text-xs text-muted-foreground">
              {t("لوحة الإدارة", "Admin Panel")}
            </div>
            <nav className="space-y-2 px-3" aria-label={t("تنقل الإدارة", "Admin navigation")}>
              {ADMIN_NAV.map((entry) => (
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
            </div>
          </aside>
        </>
      )}
      <div className={`workspace ${publicView ? "workspace-public" : ""}`}>
        {publicView ? (
          <PublicNavigation />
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
