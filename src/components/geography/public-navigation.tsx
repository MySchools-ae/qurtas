import { useEffect, useState } from "react";
import { Link, linkOptions, useRouterState } from "@tanstack/react-router";
import {
  ArrowUpLeft,
  ArrowUpRight,
  BookOpen,
  CircleHelp,
  GraduationCap,
  Home,
  Menu,
  Shapes,
  Store,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CartButton } from "@/components/souq/cart-context";
import { CurrencySelect } from "@/components/storefront/currency-select";
import { SiteLogo } from "@/components/site-logo";
import { useLang } from "@/lib/i18n";
import { LanguageToggle } from "./language-toggle";
import { ThemeToggle } from "./theme-toggle";

export type VisitorNavigationKey =
  | "home"
  | "public-qurtapedia"
  | "souq"
  | "collector-guide"
  | "symbols-guide"
  | "faq";

export const visitorNavigation = [
  { key: "home", path: "/", icon: Home, ar: "الرئيسية", en: "Home", link: linkOptions({ to: "/" }) },
  {
    key: "public-qurtapedia",
    path: "/qurtapedia",
    icon: BookOpen,
    ar: "موسوعة قرطاس",
    en: "QurtaPedia",
    link: linkOptions({ to: "/qurtapedia" }),
  },
  {
    key: "souq",
    path: "/souq",
    icon: Store,
    ar: "سوق قرطاس",
    en: "Souq Qurtas",
    link: linkOptions({ to: "/souq" }),
  },
  {
    key: "collector-guide",
    path: "/guide/grading",
    icon: GraduationCap,
    ar: "دليل المقتني",
    en: "Collector's Guide",
    link: linkOptions({ to: "/guide/$slug", params: { slug: "grading" } }),
  },
  {
    key: "symbols-guide",
    path: "/efficiencies",
    icon: Shapes,
    ar: "دليل الرموز",
    en: "Symbols Guide",
    link: linkOptions({ to: "/efficiencies" }),
  },
  {
    key: "faq",
    path: "/guide/faq",
    icon: CircleHelp,
    ar: "الأسئلة المتكررة",
    en: "FAQ",
    link: linkOptions({ to: "/guide/$slug", params: { slug: "faq" } }),
  },
] as const;

export function isVisitorNavigationActive(pathname: string, key: VisitorNavigationKey) {
  const entry = visitorNavigation.find((item) => item.key === key);
  if (!entry) return false;
  if (key === "public-qurtapedia") return pathname.startsWith("/qurtapedia");
  return pathname === entry.path;
}

/** One header and off-canvas menu shared by every visitor-facing page. */
export function PublicNavigation() {
  const { dir, isAr, t } = useLang();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [open, setOpen] = useState(false);
  const NavArrow = isAr ? ArrowUpLeft : ArrowUpRight;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const menuLabel = open
    ? t("إغلاق شريط التنقل", "Close navigation")
    : t("فتح شريط التنقل", "Open navigation");

  return (
    <div dir={dir} className="nav-drawer contents">
      <button
        type="button"
        tabIndex={-1}
        aria-label={t("إغلاق شريط التنقل", "Close navigation")}
        data-testid="nav-backdrop"
        className={`nav-backdrop ${open ? "nav-backdrop-open" : ""}`}
        onClick={() => setOpen(false)}
      />
      <aside
        data-testid="site-sidebar"
        aria-label={t("شريط التنقل الجانبي", "Side navigation")}
        className={`sidebar overflow-y-auto ${open ? "sidebar-open" : ""}`}
      >
        <div className="flex items-center justify-between gap-2 px-6 py-7">
          <Link to="/" className="flex min-w-0 items-center" onClick={() => setOpen(false)}>
            <SiteLogo className="h-16" />
          </Link>
          <Button
            size="icon"
            variant="ghost"
            aria-label={t("إغلاق شريط التنقل", "Close navigation")}
            onClick={() => setOpen(false)}
          >
            <X />
          </Button>
        </div>
        <div className="mx-5 border-t border-border" />
        <div className="px-6 pb-3 pt-7 text-xs text-muted-foreground">
          {t("تصفح قرطاس", "Browse Qurtas")}
        </div>
        <nav className="space-y-2 px-3" aria-label={t("تنقل الموقع", "Site navigation")}>
          {visitorNavigation.map((entry) => {
            const active = isVisitorNavigationActive(pathname, entry.key);
            return (
              <Button
                key={entry.key}
                asChild
                variant="ghost"
                className={`nav-item ${active ? "nav-active" : ""}`}
              >
                <Link
                  {...entry.link}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setOpen(false)}
                >
                  <entry.icon />
                  {t(entry.ar, entry.en)}
                </Link>
              </Button>
            );
          })}
        </nav>
        <div className="mt-auto border-t p-5">
          <Button asChild variant="outline" className="w-full">
            <Link to="/admin" onClick={() => setOpen(false)}>
              {t("دخول المسؤول", "Admin Sign In")}
              <NavArrow />
            </Link>
          </Button>
        </div>
      </aside>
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
    </div>
  );
}
