import { Link, useRouter } from "@tanstack/react-router";
import { Feather, Globe2, Map, Compass, ArrowUpLeft, LogOut, Menu, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
export function Shell({
  children,
  active = "countries",
  publicView = false,
}: {
  children: ReactNode;
  active?: "countries" | "continents" | "atlas";
  publicView?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("تعذر تسجيل الخروج");
      return;
    }
    await router.navigate({ to: "/auth" });
  }
  return (
    <div dir="rtl" className="min-h-screen bg-background">
      <header className="mobile-header border-b bg-card p-4">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-display text-3xl text-gold">
            <Feather />
            قرطاس
          </Link>
          <Button
            size="icon"
            variant="ghost"
            aria-label="قائمة التنقل"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </header>
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <Link to="/" className="flex items-center gap-3 px-6 py-7">
          <span className="brand-mark">
            <Feather className="size-7" />
          </span>
          <div>
            <span className="block font-display text-4xl text-gold">قرطاس</span>
            <span className="text-[11px] text-muted-foreground">QURTAS · عالم المقتنيات</span>
          </div>
        </Link>
        <div className="mx-5 border-t border-border" />
        <div className="px-6 pb-3 pt-7 text-xs text-muted-foreground">
          {publicView ? "موسوعة قرطاس" : "لوحة الإدارة"}
        </div>
        <nav className="space-y-2 px-3">
          <Button
            asChild
            variant="ghost"
            className={`nav-item ${active === "countries" ? "nav-active" : ""}`}
          >
            <Link to="/countries" onClick={() => setOpen(false)}>
              <Globe2 />
              البلدان
              <ArrowUpLeft className="mr-auto size-4" />
            </Link>
          </Button>
          <Button
            asChild
            variant="ghost"
            className={`nav-item ${active === "continents" ? "nav-active" : ""}`}
          >
            <Link to="/continents" onClick={() => setOpen(false)}>
              <Map />
              القارات والتجمعات
            </Link>
          </Button>
          <Button
            asChild
            variant="ghost"
            className={`nav-item ${active === "atlas" ? "nav-active" : ""}`}
          >
            <Link to="/" onClick={() => setOpen(false)}>
              <Compass />
              الموسوعة
            </Link>
          </Button>
        </nav>
        <div className="mt-auto border-t p-5">
          {publicView ? (
            <Button asChild variant="outline" className="w-full">
              <Link to="/auth">
                دخول المسؤول
                <ArrowUpLeft />
              </Link>
            </Button>
          ) : (
            <>
              <div className="mb-3 flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-full bg-accent text-primary">
                  ق
                </span>
                <div className="text-sm">
                  مسؤول قرطاس
                  <span className="block text-xs text-muted-foreground">إدارة الموسوعة</span>
                </div>
              </div>
              <Button
                variant="ghost"
                className="w-full justify-start text-muted-foreground"
                onClick={() => void signOut()}
              >
                <LogOut />
                تسجيل الخروج
              </Button>
            </>
          )}
        </div>
      </aside>
      <div className="workspace">
        <header className="desktop-header flex h-20 items-center justify-between border-b bg-card px-8">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>قرطاس</span>
            <span>/</span>
            <span>{publicView ? "الموسوعة" : "لوحة الإدارة"}</span>
            <span>/</span>
            <span className="text-foreground">
              {active === "countries"
                ? "البلدان"
                : active === "continents"
                  ? "القارات والتجمعات"
                  : "العملات الورقية"}
            </span>
          </div>
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="size-2 rounded-full bg-primary" />{" "}
            {publicView ? "موسوعة العملات الورقية" : "إدارة البيانات"}
          </span>
        </header>
        <main className="mx-auto max-w-[1500px] px-5 py-7 md:px-8 md:py-9">{children}</main>
        <footer className="mx-5 mt-8 flex flex-wrap items-center justify-between gap-2 border-t py-5 text-xs text-muted-foreground md:mx-8">
          <span>قرطاس · موسوعة العملات الورقية العالمية</span>
          <span>القسم الأول — القارات والبلدان</span>
        </footer>
      </div>
    </div>
  );
}
