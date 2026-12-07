import { useRef } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Globe2 } from "lucide-react";
import type { Continent, Geography } from "@/lib/geography";
import { continentNoteCount, type HomeNote } from "@/lib/home";
import { useLang } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

export function ContinentCarousel({
  continents,
  notes,
  links,
}: {
  continents: Continent[];
  notes: HomeNote[];
  links: Geography["links"];
}) {
  const { t, pick, isAr } = useLang();
  const navigate = useNavigate();
  const scroller = useRef<HTMLDivElement>(null);

  function scroll(direction: number) {
    scroller.current?.scrollBy({
      left: direction * (isAr ? -1 : 1) * Math.min(scroller.current.clientWidth * 0.8, 700),
      behavior: "smooth",
    });
  }

  return (
    <section id="continents" aria-labelledby="continents-title" className="scroll-mt-6">
      <div className="home-section-heading">
        <div>
          <span className="home-kicker">{t("استكشف حسب المنطقة", "Explore by region")}</span>
          <h2 id="continents-title">{t("الفئات الأكثر معاينة", "Most viewed categories")}</h2>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            className="rounded-full"
            onClick={() => scroll(-1)}
            aria-label={t("الفئات السابقة", "Previous categories")}
          >
            {isAr ? <ChevronRight /> : <ChevronLeft />}
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="rounded-full"
            onClick={() => scroll(1)}
            aria-label={t("الفئات التالية", "Next categories")}
          >
            {isAr ? <ChevronLeft /> : <ChevronRight />}
          </Button>
        </div>
      </div>
      <div
        ref={scroller}
        className="home-scroller pb-5 pt-2"
        tabIndex={0}
        aria-label={t("القارات والتجمعات", "Continents and groups")}
      >
        {continents.map((continent) => {
          const count = continentNoteCount(continent.id, notes, links);
          return (
            <button
              key={continent.id}
              type="button"
              className="continent-showcase group"
              onClick={() =>
                void navigate({
                  to: "/qurtapedia",
                  search: { continent: continent.id },
                })
              }
            >
              <span className="continent-image-wrap">
                {continent.image ? (
                  <img
                    src={continent.image}
                    alt=""
                    loading="lazy"
                    className="size-28 object-contain transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-3"
                  />
                ) : (
                  <Globe2 className="size-20 text-gold" />
                )}
              </span>
              <span className="mt-3 text-base font-bold">
                {pick(continent.name_ar, continent.name_en)}
              </span>
              <span className="mt-1 text-sm text-gold">
                {count} {t("عملة موثقة", count === 1 ? "documented note" : "documented notes")}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
