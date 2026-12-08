import { useEffect, useRef } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Globe2 } from "lucide-react";
import type { Continent, Geography } from "@/lib/geography";
import { continentNoteCount, type HomeNote } from "@/lib/home";
import { useLang } from "@/lib/i18n";
import { Marquee, MarqueeToggle, useMarqueePlayback } from "./marquee";

export function ContinentCarousel({
  continents,
  notes,
  links,
}: {
  continents: Continent[];
  notes: HomeNote[];
  links: Geography["links"];
}) {
  const { t, pick } = useLang();
  const navigate = useNavigate();
  const playback = useMarqueePlayback();
  const section = useRef<HTMLElement>(null);

  // Spin the globe of whichever card is crossing the middle of the screen.
  useEffect(() => {
    const cards = section.current?.querySelectorAll<HTMLElement>(".continent-showcase");
    if (!cards?.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) entry.target.setAttribute("data-centered", "true");
          else entry.target.removeAttribute("data-centered");
        }
      },
      { rootMargin: "0px -45% 0px -45%" },
    );
    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [continents]);

  return (
    <section
      ref={section}
      id="continents"
      aria-labelledby="continents-title"
      className="scroll-mt-6"
    >
      <div className="home-section-heading">
        <div>
          <span className="home-kicker">{t("استكشف حسب المنطقة", "Explore by region")}</span>
          <h2 id="continents-title">{t("الفئات الأكثر معاينة", "Most viewed categories")}</h2>
        </div>
        {continents.length > 0 && (
          <MarqueeToggle
            playing={playback.playing}
            onToggle={playback.toggle}
            subject={{ ar: "شريط القارات", en: "regions strip" }}
          />
        )}
      </div>
      <Marquee
        items={continents}
        getKey={(continent) => continent.id}
        minItems={10}
        secondsPerItem={5}
        label={t("القارات والتجمعات", "Continents and groups")}
        playing={playback.playing}
        started={playback.started}
        render={(continent, duplicate) => {
          const count = continentNoteCount(continent.id, notes, links);
          return (
            <button
              type="button"
              className="continent-showcase group"
              tabIndex={duplicate ? -1 : undefined}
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
                    className="continent-globe size-28 object-contain"
                  />
                ) : (
                  <Globe2 className="continent-globe size-20 text-gold" />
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
        }}
      />
    </section>
  );
}
