import { createFileRoute } from "@tanstack/react-router";
import hero from "@/assets/hero-banknotes.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "خزانة الأوراق | هواية جمع العملات الورقية" },
      { name: "description", content: "موقع مختص في هواية جمع العملات الورقية النادرة والتاريخية من حول العالم." },
      { property: "og:title", content: "خزانة الأوراق | جمع العملات الورقية" },
      { property: "og:description", content: "موقع مختص في هواية جمع العملات الورقية النادرة والتاريخية." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <main dir="rtl" className="relative min-h-screen overflow-hidden">
      <img src={hero} alt="مجموعة عملات ورقية قديمة" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-hero-overlay" />
      <div className="relative mx-auto flex min-h-screen max-w-4xl flex-col items-center justify-center px-6 text-center">
        <span className="mb-6 border-y border-border px-4 py-1 text-sm tracking-widest text-primary">
          هواية · تاريخ · فن
        </span>
        <h1 className="font-display text-5xl font-bold leading-tight md:text-7xl">
          عالم <span className="text-primary">العملات الورقية</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-muted-foreground md:text-xl">
          موقع مختص في هواية جمع العملات الورقية — نوثّق إصداراتها، ونروي قصصها، ونحتفي بجمالها عبر العصور والبلدان.
        </p>
      </div>
    </main>
  );
}
