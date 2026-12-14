import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { siteMediaOptions } from "@/lib/site-media.queries";
import { parseLibrarySearch } from "@/lib/site-media";
import { MediaLibrary } from "@/components/media/media-library";

export const Route = createFileRoute("/_authenticated/media-library")({
  validateSearch: parseLibrarySearch,
  head: () => ({
    meta: [
      { title: "مكتبة الوسائط والهوية | إدارة قرطاس" },
      {
        name: "description",
        content: "إدارة شعار قرطاس وصور الموقع وملفاته الصوتية العامة واستبدالها.",
      },
      { property: "og:title", content: "مكتبة الوسائط والهوية | قرطاس" },
      { property: "og:description", content: "استعراض ملفات الموقع العامة واستبدالها." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(siteMediaOptions),
  errorComponent: ({ error }: ErrorComponentProps) => (
    <p className="p-8 text-center text-sm text-destructive">
      {error instanceof Error ? error.message : "تعذر تحميل المكتبة"}
    </p>
  ),
  notFoundComponent: () => <p className="p-8 text-center text-sm">الصفحة غير متاحة</p>,
  component: MediaLibrary,
});
