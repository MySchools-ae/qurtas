import { createFileRoute, notFound } from "@tanstack/react-router";
import { StaticInfoPage } from "@/components/home/static-info-page";
import { guidePages } from "@/lib/static-pages";

export const Route = createFileRoute("/guide/$slug")({
  loader: ({ params }) => {
    const page = guidePages[params.slug];
    if (!page) throw notFound();
    return page;
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData ? `${loaderData.titleAr} | قرطاس` : "صفحة غير متاحة | قرطاس" },
      {
        name: "description",
        content: loaderData?.descriptionAr ?? "الصفحة المطلوبة غير متاحة في قرطاس.",
      },
      { property: "og:title", content: loaderData ? `${loaderData.titleAr} | قرطاس` : "قرطاس" },
      {
        property: "og:description",
        content: loaderData?.descriptionAr ?? "الصفحة المطلوبة غير متاحة.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GuidePage,
});

function GuidePage() {
  return <StaticInfoPage page={Route.useLoaderData()} />;
}
