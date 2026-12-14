import { Link, useRouter } from "@tanstack/react-router";
import {
  Images,
  Globe2,
  Map,
  Compass,
  BookOpen,
  ArrowUpLeft,
  ArrowUpRight,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useLang } from "@/lib/i18n";
import { LanguageToggle } from "./language-toggle";
import { CurrencySelect } from "@/components/storefront/currency-select";
import { SiteLogo } from "@/components/site-logo";
export function Shell({
  children,
  active = "countries",
  publicView = false,
}: {
  children: ReactNode;
  active?:
    "countries" | "continents" | "atlas" | "qurtapedia" | "public-qurtapedia" | "souq" | "media";
  publicView?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const router = useRouter();
  useEffect(() => {
    setHidden(localStorage.getItem("qurtas-nav") === "hidden");
  }, []);
  function toggleNav() {
    setHidden((prev) => {
      const next = !prev;
      localStorage.setItem("qurtas-nav", next ? "hidden" : "visible");
      return next;
    });
  }
  const { dir, isAr, t } = useLang();
  const NavArrow = isAr ? ArrowUpLeft : ArrowUpRight;
  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error(t("تعذر تسجيل الخروج", "Could not sign out"));
      return;
    }
    await router.navigate({ to: "/auth" });
  }
  return (
    <div dir={dir} className={`min-h-screen bg-background ${hidden ? "nav-hidden" : ""}`}>
      <header className="mobile-header border-b bg-card p-4">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex shrink-0 items-center">
            <SiteLogo className="h-10" />
          </Link>
          <div className="flex items-center gap-2">
            <CurrencySelect compact />
            <LanguageToggle />
            <Button
              size="icon"
              variant="ghost"
              aria-label={t("قائمة التنقل", "Navigation menu")}
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </Button>
          </div>
        </div>
      </header>
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <Link to="/" className="flex items-center px-6 py-7">
          <SiteLogo className="h-16" />
        </Link>
        <div className="mx-5 border-t border-border" />
        <div className="px-6 pb-3 pt-7 text-xs text-muted-foreground">
          {publicView ? t("موسوعة قرطاس", "QurtaPedia") : t("لوحة الإدارة", "Admin Panel")}
        </div>
        <nav className="space-y-2 px-3">
          <Button
            asChild
            variant="ghost"
            className={`nav-item ${active === "souq" ? "nav-active" : ""}`}
          >
            <Link to="/souq" onClick={() => setOpen(false)}>
              <BookOpen />
              {t("سوق قرطاس", "Souq Qurtas")}
            </Link>
          </Button>
          {!publicView && (
            <Button asChild variant="ghost" className="nav-item">
              <Link to="/souq-admin" onClick={() => setOpen(false)}>
                <Compass />
                {t("إدارة السوق", "Manage market")}
              </Link>
            </Button>
          )}
          {!publicView && (
            <Button
              asChild
              variant="ghost"
              className={`nav-item ${active === "qurtapedia" ? "nav-active" : ""}`}
            >
              <Link to="/qurtapedia-admin" onClick={() => setOpen(false)}>
                <BookOpen />
                {t("إدارة الموسوعة", "Manage QurtaPedia")}
              </Link>
            </Button>
          )}
          <Button
            asChild
            variant="ghost"
            className={`nav-item ${active === "public-qurtapedia" ? "nav-active" : ""}`}
          >
            <Link to="/qurtapedia" onClick={() => setOpen(false)}>
              <BookOpen />
              {t("موسوعة قرطاس", "QurtaPedia")}
            </Link>
          </Button>
          <Button
            asChild
            variant="ghost"
            className={`nav-item ${active === "countries" ? "nav-active" : ""}`}
          >
            <Link to="/countries" onClick={() => setOpen(false)}>
              <Globe2 />
              {t("البلدان", "Countries")}
              <NavArrow className="ms-auto size-4" />
            </Link>
          </Button>
          <Button
            asChild
            variant="ghost"
            className={`nav-item ${active === "continents" ? "nav-active" : ""}`}
          >
            <Link to="/continents" onClick={() => setOpen(false)}>
              <Map />
              {t("القارات والتجمعات", "Continents & Groups")}
            </Link>
          </Button>
          <Button
            asChild
            variant="ghost"
            className={`nav-item ${active === "atlas" ? "nav-active" : ""}`}
          >
            <Link to="/" onClick={() => setOpen(false)}>
              <Compass />
              {t("الموسوعة", "Encyclopedia")}
            </Link>
          </Button>
          {!publicView && (
            <Button
              asChild
              variant="ghost"
              className={`nav-item ${active === "media" ? "nav-active" : ""}`}
            >
              <Link to="/media-library" onClick={() => setOpen(false)}>
                <Images />
                {t("مكتبة الوسائط والهوية", "Media & Assets")}
              </Link>
            </Button>
          )}
        </nav>
        <div className="mt-auto border-t p-5">
          {publicView ? (
            <Button asChild variant="outline" className="w-full">
              <Link to="/auth">
                {t("دخول المسؤول", "Admin Sign In")}
                <NavArrow />
              </Link>
            </Button>
          ) : (
            <>
              <div className="mb-3 flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-full bg-accent text-primary">
                  {t("ق", "Q")}
                </span>
                <div className="text-sm">
                  {t("مسؤول قرطاس", "Qurtas Admin")}
                  <span className="block text-xs text-muted-foreground">
                    {t("إدارة الموسوعة", "Encyclopedia Management")}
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
              <span>
                {publicView ? t("الموسوعة", "Encyclopedia") : t("لوحة الإدارة", "Admin Panel")}
              </span>
              <span>/</span>
              <span className="text-foreground">
                {active === "countries"
                  ? t("البلدان", "Countries")
                  : active === "souq"
                    ? t("سوق قرطاس", "Souq Qurtas")
                    : active === "media"
                      ? t("مكتبة الوسائط والهوية", "Media & Assets")
                      : active === "continents"
                        ? t("القارات والتجمعات", "Continents & Groups")
                        : t("موسوعة قرطاس", "QurtaPedia")}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="size-2 rounded-full bg-primary" />{" "}
              {publicView
                ? t("موسوعة العملات الورقية", "World Banknotes Encyclopedia")
                : t("إدارة البيانات", "Data Management")}
            </span>
            <CurrencySelect compact />
            <LanguageToggle />
          </div>
        </header>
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
