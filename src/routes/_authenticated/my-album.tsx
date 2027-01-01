import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { albumOptions } from "@/lib/album.queries";
import { publicGeographyOptions } from "@/lib/geography.queries";
import { AlbumPage } from "@/components/album/album-page";
import { PublicNavigation } from "@/components/geography/public-navigation";
import { useLang } from "@/lib/i18n";

function Frame({ children }: { children: React.ReactNode }) {
  const { dir } = useLang();
  return (
    <div dir={dir} className="min-h-screen bg-background">
      <PublicNavigation />
      <main className="home-container py-8 md:py-12">{children}</main>
    </div>
  );
}
function Page() {
  return (
    <Frame>
      <AlbumPage />
    </Frame>
  );
}
function Failed({ error }: ErrorComponentProps) {
  const { t } = useLang();
  console.error(error);
  return (
    <Frame>
      <p className="py-16 text-center text-muted-foreground">
        {t("تعذر تحميل الألبوم. حدّث الصفحة وحاول مجدداً.", "Could not load the album. Refresh and try again.")}
      </p>
    </Frame>
  );
}
export const Route = createFileRoute("/_authenticated/my-album")({
  validateSearch: (s: Record<string, unknown>): { member?: string; view?: "grid"; country?: number; q?: string; page?: number } => {
    const member = typeof s["member"] === "string" ? s["member"].slice(0, 60) : "";
    const country = Number(s["country"]);
    const page = Number(s["page"]);
    const rawQ = s["q"];
    const q = typeof rawQ === "string" || typeof rawQ === "number" ? String(rawQ).trim().slice(0, 100) : "";
    return {
      ...(member ? { member } : {}),
      ...(s["view"] === "grid" ? { view: "grid" as const } : {}),
      ...(Number.isInteger(country) && country > 0 ? { country } : {}),
      ...(q ? { q } : {}),
      ...(Number.isInteger(page) && page > 1 ? { page } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "ألبوم عملاتي | قرطاس" },
      { name: "description", content: "ألبومك الخاص من عملات موسوعة قرطاس: مجموع العملات وإجمالي القطع وعدد الدول." },
      { property: "og:title", content: "ألبوم عملاتي | قرطاس" },
      { property: "og:description", content: "ألبوم العملات الورقية الخاص بعضو قرطاس." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loaderDeps: ({ search }) => ({ member: search.member }),
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(albumOptions(deps.member)),
      context.queryClient.ensureQueryData(publicGeographyOptions),
    ]);
  },
  component: Page,
  errorComponent: Failed,
  notFoundComponent: () => null,
});
