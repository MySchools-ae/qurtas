import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowUpLeft, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MarketCard, type PublicNote } from "@/components/souq/market-card";
import type { Country } from "@/lib/geography";
import {
  addCartEntry,
  latestSouqItems,
  type SouqCondition,
  type SouqGrade,
  type SouqHeadline,
  type SouqItem,
} from "@/lib/souq";
import { readStoredCart, recordSouqVisit, writeStoredCart } from "@/lib/souq-cart";
import { useLang } from "@/lib/i18n";
import { Marquee, MarqueeToggle, useMarqueePlayback } from "./marquee";

export function SouqMarquee({
  market,
  notes,
  countries,
}: {
  market: {
    items: SouqItem[];
    headlines: SouqHeadline[];
    grades: SouqGrade[];
    conditions: SouqCondition[];
  };
  notes: PublicNote[];
  countries: Country[];
}) {
  const { t, isAr } = useLang();
  const navigate = useNavigate();
  const playback = useMarqueePlayback();
  const NavArrow = isAr ? ArrowUpLeft : ArrowUpRight;
  const title = t("آخر الإضافات", "Latest additions");
  const rows = latestSouqItems(market.items, 10).flatMap((item) => {
    const note = notes.find((n) => n.id === item.qurtapedia_id);
    return note ? [{ item, note }] : [];
  });

  function add(item: SouqItem) {
    writeStoredCart(addCartEntry(readStoredCart(), item));
    toast.success(t("أضيفت القطعة إلى العربة", "Added to your cart"), {
      action: {
        label: t("فتح السوق", "Open market"),
        onClick: () => void navigate({ to: "/souq" }),
      },
    });
  }

  return (
    <section aria-label={title} data-testid="souq-marquee">
      <div className="home-section-heading">
        <div>
          <span className="home-kicker">{t("جديد سوق قرطاس", "New in Souq Qurtas")}</span>
          <h2>{title}</h2>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {rows.length > 0 && (
            <MarqueeToggle
              playing={playback.playing}
              onToggle={playback.toggle}
              subject={{ ar: "شريط السوق", en: "market strip" }}
            />
          )}
          <Button asChild variant="outline" size="sm" className="rounded-full">
            <Link to="/souq">
              {t("تصفح السوق", "Browse market")}
              <NavArrow className="size-4" />
            </Link>
          </Button>
        </div>
      </div>
      {rows.length ? (
        <Marquee
          items={rows}
          getKey={(row) => row.item.id}
          minItems={6}
          secondsPerItem={9}
          label={title}
          playing={playback.playing}
          started={playback.started}
          render={({ item, note }) => (
            <div className="w-[min(290px,82vw)]">
              <MarketCard
                item={item}
                note={note}
                country={countries.find((c) => c.id === note.country_id)}
                headlines={market.headlines}
                grades={market.grades}
                conditions={market.conditions}
                from="home"
                onAdd={() => add(item)}
                onVisit={() => recordSouqVisit(item.id)}
              />
            </div>
          )}
        />
      ) : (
        <div className="border border-dashed py-12 text-center text-muted-foreground">
          {t("ستظهر قطع السوق الجديدة هنا تلقائياً", "New market items will appear here automatically")}
        </div>
      )}
    </section>
  );
}
