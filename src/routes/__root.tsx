import { forgetRemember, shouldEndSession } from "@/lib/remember";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { LanguageProvider, useLang } from "@/lib/i18n";
import { CurrencyProvider } from "@/lib/currency";
import { ThemeProvider, THEME_BOOT_SCRIPT } from "@/lib/theme";
import { CartProvider } from "@/components/souq/cart-context";
import { SiteIdentityProvider } from "@/lib/site-identity";
import { getSiteIdentity } from "@/lib/site-media.functions";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  const { dir } = useLang();
  return (
    <div dir={dir} className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  const { dir } = useLang();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div dir={dir} className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </Button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: ({ loaderData }) => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "قرطاس | موسوعة العملات الورقية العالمية" },
      { name: "description", content: "قرطاس، موسوعة العملات الورقية العالمية والمقتنيات." },
      { property: "og:title", content: "قرطاس" },
      { property: "og:description", content: "موسوعة العملات الورقية العالمية والمقتنيات." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      // The tab icon is replaceable from the media library; the bundled icon is the fallback.
      { rel: "icon", href: loaderData?.favicon ?? "/favicon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      {
        rel: "preconnect",
        href: "https://fonts.gstatic.com",
        crossOrigin: "anonymous",
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&display=swap",
      },
    ],
  }),
  // The logo comes from the media library; a failed read falls back to the bundled logo.
  staleTime: 5 * 60 * 1000,
  loader: () => getSiteIdentity().catch(() => ({ logo: null, favicon: null })),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <HeadContent />
        {/* Applies the saved day/night choice before the first paint. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function AppToaster() {
  const { dir, isAr } = useLang();
  return <Toaster dir={dir} position={isAr ? "bottom-left" : "bottom-right"} richColors />;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const identity = Route.useLoaderData();
  const router = useRouter();
  useEffect(() => {
    // A sign-in made without "remember me" ends once the browser has been closed.
    if (shouldEndSession()) {
      forgetRemember();
      void supabase.auth.signOut();
    }
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (!["SIGNED_IN", "SIGNED_OUT", "USER_UPDATED"].includes(event)) return;
      if (event === "SIGNED_OUT") {
        queryClient.removeQueries({ queryKey: ["geography", "admin"] });
        queryClient.removeQueries({ queryKey: ["qurtapedia", "admin"] });
        queryClient.removeQueries({ queryKey: ["souq", "admin"] });
        queryClient.removeQueries({ queryKey: ["souq", "access"] });
        queryClient.removeQueries({ queryKey: ["membership"] });
        queryClient.removeQueries({ queryKey: ["album"] });
        queryClient.setQueryData(["session"], null);
        queryClient.removeQueries({ queryKey: ["session", "admin"] });
      }
      void router.invalidate();
      if (event !== "SIGNED_OUT") void queryClient.invalidateQueries();
    });
    return () => subscription.unsubscribe();
  }, [queryClient, router]);

  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <ThemeProvider>
          <SiteIdentityProvider value={identity}>
            <CurrencyProvider>
              <CartProvider>
                {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
                <Outlet />
              </CartProvider>
              <AppToaster />
            </CurrencyProvider>
          </SiteIdentityProvider>
        </ThemeProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}
