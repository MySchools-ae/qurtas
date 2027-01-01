import { useEffect, useState } from "react";
import { Link, linkOptions, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  ArrowUpLeft,
  ArrowUpRight,
  BookOpen,
  CircleHelp,
  GraduationCap,
  Home,
  IdCard,
  LogIn,
  LogOut,
  Menu,
  PackageOpen,
  Search,
  Shapes,
  Store,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CartButton } from "@/components/souq/cart-context";
import { CurrencySelect } from "@/components/storefront/currency-select";
import { SiteLogo } from "@/components/site-logo";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { useSessionUser } from "@/lib/session";
import { LanguageToggle } from "./language-toggle";
import { ThemeToggle } from "./theme-toggle";
import { JoinButton } from "@/components/membership/join-form";

export type VisitorNavigationKey =
  | "home"
  | "public-qurtapedia"
  | "souq"
  | "lots"
  | "collector-guide"
  | "symbols-guide"
  | "faq"
  | "membership";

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
    en: "QurtaShop",
    link: linkOptions({ to: "/souq" }),
  },
  {
    key: "lots",
    path: "/qurtalots",
    icon: PackageOpen,
    ar: "مجموعة قرطاس",
    en: "QurtaLots",
    link: linkOptions({ to: "/qurtalots" }),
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
  {
    key: "membership",
    path: "/membership",
    icon: IdCard,
    ar: "عضوية قرطاس",
    en: "Membership",
    link: linkOptions({ to: "/membership" }),
  },
] as const;

export function isVisitorNavigationActive(pathname: string, key: VisitorNavigationKey) {
  const entry = visitorNavigation.find((item) => item.key === key);
  if (!entry) return false;
  if (key === "public-qurtapedia") return pathname.startsWith("/qurtapedia");
  if (key === "lots") return pathname.startsWith("/qurtalots");
  return pathname === entry.path;
}

/** One header and off-canvas menu shared by every visitor-facing page. */
export function PublicNavigation() {
  const { dir, isAr, t } = useLang();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const searchQuery = useRouterState({
    select: (state) => {
      const q = state.location.search["q"];
      return typeof q === "string" ? q : "";
    },
  });
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [signingOut, setSigningOut] = useState(false);
  const [query, setQuery] = useState(searchQuery);
  useEffect(() => setQuery(searchQuery), [searchQuery]);
  const [open, setOpen] = useState(false);
  const NavArrow = isAr ? ArrowUpLeft : ArrowUpRight;
  const { data: user } = useSessionUser();
  const { data: isAdmin } = useQuery({
    queryKey: ["session", "admin", user?.id ?? ""],
    enabled: Boolean(user),
    queryFn: async () => {
      if (!user) return false;
      const r = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
      return Boolean(r.data);
    },
  });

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

  async function signOutFromHeader() {
    setSigningOut(true);
    try {
      await queryClient.cancelQueries();
      queryClient.clear();
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      await navigate({ to: "/auth", replace: true });
    } catch {
      toast.error(t("تعذر تسجيل الخروج", "Could not sign out"));
      void queryClient.invalidateQueries({ queryKey: ["session"] });
    } finally {
      setSigningOut(false);
    }
  }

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
        <div className="mt-auto space-y-2 border-t p-5" data-testid="nav-account">
          {user ? (
            <>
              <Button asChild className="w-full bg-gold text-primary-foreground hover:bg-gold/90">
                <Link to="/my-membership" onClick={() => setOpen(false)}>
                  <IdCard />
                  {t("عضويتي والترقيات", "My membership")}
                </Link>
              </Button>
              <Button asChild variant="outline" className="w-full border-gold/60">
                <Link to="/my-album" onClick={() => setOpen(false)}>
                  <BookOpen />
                  {t("ألبوم عملاتي", "My Album")}
                </Link>
              </Button>
              {isAdmin && (
                <Button asChild variant="outline" className="w-full">
                  <Link to="/admin" onClick={() => setOpen(false)}>
                    {t("لوحة الإدارة", "Admin Panel")}
                    <NavArrow />
                  </Link>
                </Button>
              )}
              <Button
                variant="ghost"
                className="w-full justify-start text-muted-foreground"
                onClick={() => {
                  setOpen(false);
                  void supabase.auth.signOut();
                }}
              >
                <LogOut />
                {t("تسجيل الخروج", "Sign Out")}
              </Button>
            </>
          ) : (
            <>
              <Button asChild className="w-full bg-gold text-primary-foreground hover:bg-gold/90">
                <Link to="/join" onClick={() => setOpen(false)}>
                  {t("انضم إلى قرطاس", "Join Qurtas")}
                </Link>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link to="/auth" onClick={() => setOpen(false)}>
                  {t("تسجيل الدخول", "Sign In")}
                  <NavArrow />
                </Link>
              </Button>
            </>
          )}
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
          <form
            role="search"
            aria-label={t("البحث في قرطاس", "Search Qurtas")}
            className="relative order-last w-full min-w-0 md:order-none md:w-auto md:max-w-md md:flex-1"
            onSubmit={(event) => {
              event.preventDefault();
              const q = query.trim();
              if (q) void navigate({ to: "/search", search: { q } });
            }}
          >
            <input
              type="search"
              name="q"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label={t("البحث في قرطاس", "Search Qurtas")}
              placeholder={t("أخبرني عن ماذا تبحث ؟", "Tell me, what are you looking for?")}
              className="h-9 w-full rounded-full border border-gold/40 bg-card pe-11 ps-4 text-sm outline-hidden transition-shadow placeholder:text-muted-foreground focus-visible:border-gold focus-visible:ring-3 focus-visible:ring-gold/25"
            />
            <button
              type="submit"
              aria-label={t("ابحث", "Search")}
              className="absolute inset-y-1 end-1 grid w-8 place-items-center rounded-full bg-gold text-primary-foreground transition-colors hover:bg-gold/90"
            >
              <Search className="size-4" />
            </button>
          </form>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <CartButton />
            <CurrencySelect compact />
            <LanguageToggle />
            <ThemeToggle />
            {user === null && (
              <div className="flex shrink-0 items-center gap-2">
                <JoinButton />
                <Button
                  asChild
                  size="icon"
                  aria-label={t("تسجيل الدخول", "Sign In")}
                  className="rounded-full bg-gold text-primary-foreground hover:bg-gold/90"
                >
                  <Link to="/auth"><LogIn className="size-4" /></Link>
                </Button>
              </div>
            )}
            {user && (
              <Button
                disabled={signingOut}
                onClick={() => void signOutFromHeader()}
                className="shrink-0 rounded-full bg-gold text-primary-foreground hover:bg-gold/90"
              >
                <LogOut className="size-4" />
                {t("تسجيل خروج", "Sign Out")}
              </Button>
            )}
          </div>
        </div>
      </header>
    </div>
  );
}
