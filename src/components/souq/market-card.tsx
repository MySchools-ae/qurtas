import { Link } from "@tanstack/react-router";
import { useState, type CSSProperties } from "react";
import { BookOpen, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { CountryFlag } from "@/components/geography/country-select";
import { MarketImage } from "./market-image";
import { ConditionIcon } from "./condition-icon";
import { ConditionDetailsDialog } from "./condition-details-dialog";
import { useLang } from "@/lib/i18n";
import { formatAmount, useCurrency } from "@/lib/currency";
import { CurrencyMark } from "@/components/storefront/currency-mark";
import {
  canPurchase,
  serialNumberLine,
  salePrice,
  type SouqItem,
  type SouqHeadline,
  type SouqGrade,
  type SouqCondition,
} from "@/lib/souq";
import type { getPublicNotes } from "@/lib/qurtapedia.functions";
import type { Country } from "@/lib/geography";
import { countryName } from "@/lib/geography";
import { noteImages } from "@/lib/qurtapedia";
import { conditionTone, mergeConditionGuide, type ConditionGuideEntry } from "@/lib/condition-guide";
import { hasDisplayContent } from "@/lib/display-content";

export { ConditionIcon } from "./condition-icon";

export type PublicNote = Awaited<ReturnType<typeof getPublicNotes>>[number];
export function MarketCard({
  item,
  note,
  country,
  headlines,
  grades,
  conditions,
  admin = false,
  views,
  from = "souq",
  lotId,
  detailsTarget = "qurtapedia",
  inAlbum = false,
  onAdd,
  onVisit,
}: {
  item: SouqItem;
  note: PublicNote;
  country: Country | undefined;
  headlines: SouqHeadline[];
  grades: SouqGrade[];
  conditions: SouqCondition[];
  admin?: boolean;
  views?: number;
  /** Page the visitor came from; decides the back button on the encyclopedia record. */
  from?: "souq" | "home" | "lots";
  lotId?: number;
  /** Where the secondary button leads: the encyclopedia record or this note's market listing. */
  detailsTarget?: "qurtapedia" | "souq";
  /** The signed-in member already keeps this banknote in «ألبوم عملاتي». */
  inAlbum?: boolean;
  onAdd: () => void;
  onVisit: () => void;
}) {
  const { t, pick, lang } = useLang();
  const { currency } = useCurrency();
  const [selectedCondition, setSelectedCondition] = useState<ConditionGuideEntry | null>(null);
  const price = salePrice(item);
  const displayStatus = item.is_demo ? t("للعرض فقط", "Display Only") : item.sold ? t("تم البيع", "Sold") : null;
  const grade = grades.find((g) => g.id === item.grade_id);
  const gradeSummary = grade ? pick(grade.summary_ar, grade.summary_en) : "";
  const headline = headlines.find((h) => h.id === item.headline_id);
  const guideEntries = mergeConditionGuide(conditions);
  const images = [
    item.front_face,
    item.back_face,
    ...noteImages(item.additional_images).map((i) => i.url),
  ].filter(Boolean);
  const name =
    pick(note.name_ar, note.name_en) || `${note.denomination} ${pick(note.unit_ar, note.unit_en)}`;
  return (
    <article className="souq-card flex h-full flex-col overflow-hidden rounded-md border bg-card">
      <div className="flex min-h-12 items-center justify-between gap-2 px-4 py-2">
        <h2 className="text-sm font-bold text-destructive">
          {headline ? pick(headline.name_ar, headline.name_en) : name}
        </h2>
        {inAlbum && (
          <span data-testid="in-album-badge" className="inline-flex shrink-0 items-center gap-1 rounded-full border border-gold/60 bg-gold/10 px-2 py-0.5 text-[11px] font-medium text-gold">
            <BookOpen className="size-3" />
            {t("في ألبومك", "In your album")}
          </span>
        )}
      </div>
      <MarketImage
        images={images}
        label={name}
        description={lang === "en" && hasDisplayContent(item.description_en) ? item.description_en : ""}
        admin={admin}
        sold={item.sold}
        displayOnly={item.is_demo}
        onVisit={onVisit}
      />
      <div className="flex flex-1 flex-col gap-3 p-4">
        {country && (
          <div className="flex items-center gap-2 text-sm">
            <>
              <CountryFlag country={country} />
              <span>{countryName(country, lang)}</span>
            </>
          </div>
        )}
        {(hasDisplayContent(note.year_released) || hasDisplayContent(note.pick_id)) && (
          <div className="flex items-baseline justify-between gap-2">
          {hasDisplayContent(note.year_released) && <span className="text-lg font-semibold">{note.year_released}</span>}
          {hasDisplayContent(note.pick_id) && <span dir="ltr" className="text-2xl font-extrabold">
            {note.pick_id}
          </span>}
          </div>
        )}
        {hasDisplayContent(serialNumberLine(item)) && <p
          data-testid="market-serial"
          className={`souq-serial ${/^#[0-9a-fA-F]{6}$/.test(item.serial_color) ? "serial-custom" : `serial-${item.serial_color}`} min-h-6 break-all text-center font-semibold`}
          style={
            /^#[0-9a-fA-F]{6}$/.test(item.serial_color)
              ? ({ "--souq-serial": item.serial_color } as CSSProperties)
              : undefined
          }
          dir="ltr"
        >
          {item.prefix?.trim() ? (
            <span dir="ltr" className="inline-flex max-w-full items-baseline gap-x-[0.25em]">
              <bdi data-testid="market-serial-prefix" dir="ltr" style={{ unicodeBidi: "bidi-override" }}>{item.prefix.trim()}</bdi>
              {" "}
              <bdi data-testid="market-serial-number" dir="ltr">{item.serial.trim()}</bdi>
            </span>
          ) : (
            serialNumberLine(item)
          )}
        </p>}
        {hasDisplayContent(grade?.code) && <div className="group/grade relative min-h-6 text-center">
          <p
            className={`font-bold text-gold ${gradeSummary ? "cursor-help" : ""}`}
            tabIndex={gradeSummary ? 0 : undefined}
          >
            {grade?.code}
          </p>
          {gradeSummary && (
            <div
              role="tooltip"
              className="pointer-events-none invisible absolute bottom-full left-1/2 z-50 mb-2 w-64 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-md bg-primary px-3 py-2 text-xs leading-5 text-primary-foreground opacity-0 shadow-md transition-opacity group-hover/grade:visible group-hover/grade:opacity-100 group-focus-within/grade:visible group-focus-within/grade:opacity-100"
            >
              {gradeSummary}
            </div>
          )}
        </div>}
        {(grade?.pmg_scale || grade?.qurtas_scale) && (
          <p className="-mt-2 flex flex-wrap items-center justify-center gap-x-2 text-center text-[11px] leading-4 text-muted-foreground">
            {grade.pmg_scale && <span dir="ltr">{grade.pmg_scale}</span>}
            {grade.pmg_scale && grade.qurtas_scale && (
              <span aria-hidden="true" className="text-muted-foreground/50">
                |
              </span>
            )}
            {grade.qurtas_scale && <span dir="ltr">{grade.qurtas_scale}</span>}
          </p>
        )}
        {conditions.some((c) => item.condition_ids.includes(c.id)) && <TooltipProvider>
          <div className="flex min-h-7 flex-wrap justify-center gap-2">
            {conditions
              .filter((c) => item.condition_ids.includes(c.id))
              .map((c) => (
                <Tooltip key={c.id}>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="condition-tone condition-badge size-12 [&_svg]:size-10"
                      data-condition-tone={conditionTone(c.icon)}
                      aria-label={t(`شرح رمز: ${pick(c.name_ar, c.name_en)}`, `Explain symbol: ${pick(c.name_ar, c.name_en)}`)}
                      onClick={() =>
                        setSelectedCondition(guideEntries.find((entry) => entry.id === c.id) ?? null)
                      }
                    >
                      <ConditionIcon icon={c.icon} className="size-10" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="condition-tone condition-tooltip" data-condition-tone={conditionTone(c.icon)}>{pick(c.name_ar, c.name_en)}</TooltipContent>
                </Tooltip>
              ))}
          </div>
        </TooltipProvider>}
        <div data-testid="market-price-slot" className="mt-auto flex min-h-16 flex-col items-center justify-center border-t pt-3 text-center">
          {displayStatus ? (
            <span className="flex items-center gap-3 text-sm font-medium text-muted-foreground">
              <span aria-hidden="true" className="h-px w-8 bg-gold/40" />
              {displayStatus}
              <span aria-hidden="true" className="h-px w-8 bg-gold/40" />
            </span>
          ) : (
            <>
              {price < item.unit_price && (
                <del className="block text-xs text-muted-foreground">
                  {formatAmount(item.unit_price, currency, lang)} <CurrencyMark />
                </del>
              )}
              <strong className="text-xl text-primary">
                {formatAmount(price, currency, lang)} <CurrencyMark />
              </strong>
            </>
          )}
        </div>
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <Button disabled={!canPurchase(item)} onClick={onAdd}>
            <ShoppingCart className="size-4" />
            {item.is_demo
              ? t("للعرض فقط", "Display Only")
              : item.sold
                ? t("تم البيع", "Sold")
                : item.stock < 1
                  ? t("غير متوفر", "Unavailable")
                  : t("أضف إلى العربة", "Add to cart")}
          </Button>
          <Button asChild variant="outline" onClick={onVisit}>
            {detailsTarget === "souq" ? (
              <Link to="/souq" search={{ note: note.id }}>
                {t("عرض في السوق", "View in market")}
              </Link>
            ) : (
              <Link to="/qurtapedia/$slug" params={{ slug: note.slug }} search={{ from, ...(lotId ? { lot: lotId } : {}) }}>
                {t("التفاصيل", "Details")}
              </Link>
            )}
          </Button>
        </div>
        {admin && (
          <p className="text-end text-xs text-destructive">
            {t("الزيارات", "Views")}: {views ?? 0}
          </p>
        )}
      </div>
      <ConditionDetailsDialog entry={selectedCondition} onClose={() => setSelectedCondition(null)} />
    </article>
  );
}
