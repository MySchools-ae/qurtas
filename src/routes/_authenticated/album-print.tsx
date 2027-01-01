import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { albumOptions } from "@/lib/album.queries";
import { publicGeographyOptions } from "@/lib/geography.queries";
import { publicSouqOptions } from "@/lib/souq.queries";
import { AlbumPrint } from "@/components/album/album-print";
import { useLang } from "@/lib/i18n";

function Failed({ error }: ErrorComponentProps) {
  const { dir, t } = useLang();
  console.error(error);
  return (
    <p dir={dir} className="py-16 text-center text-muted-foreground">
      {t("تعذر تجهيز ملف الألبوم. حدّث الصفحة وحاول مجدداً.", "Could not prepare the album file. Refresh and try again.")}
    </p>
  );
}
export const Route = createFileRoute("/_authenticated/album-print")({
  validateSearch: (s: Record<string, unknown>): { mode?: "index"; member?: string; country?: number } => {
    const member = typeof s["member"] === "string" ? s["member"].slice(0, 60) : "";
    const country = Number(s["country"]);
    return {
      ...(s["mode"] === "index" ? { mode: "index" as const } : {}),
      ...(member ? { member } : {}),
      ...(Number.isInteger(country) && country > 0 ? { country } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "معاينة ألبوم عملاتي PDF | قرطاس" },
      { name: "description", content: "معاينة ألبوم العملات الورقية قبل التنزيل أو الطباعة." },
      { property: "og:title", content: "معاينة ألبوم عملاتي PDF | قرطاس" },
      { property: "og:description", content: "معاينة ألبوم العملات الورقية قبل التنزيل أو الطباعة." },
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
      context.queryClient.ensureQueryData(publicSouqOptions),
    ]);
  },
  component: AlbumPrint,
  errorComponent: Failed,
  notFoundComponent: () => null,
});
