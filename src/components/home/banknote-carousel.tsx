import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowUpLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Image,
  Maximize2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { Country } from "@/lib/geography";
import { formatAmount, useCurrency } from "@/lib/currency";
import { CurrencyMark } from "@/components/storefront/currency-mark";
import { noteDisplayName, notePriceAed, type HomeNote } from "@/lib/home";
import { useLang } from "@/lib/i18n";

export function BanknoteCarousel({
  title,
  eyebrow,
  notes,
  countries,
}: {
  title: string;
  eyebrow: string;
  notes: HomeNote[];
  countries: Country[];
}) {
  const { t, pick, isAr } = useLang();
  const { currency } = useCurrency();
  const scroller = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState<HomeNote | null>(null);
  const [side, setSide] = useState<"front" | "back">("front");
  const NavArrow = isAr ? ArrowUpLeft : ArrowUpRight;

  function scroll(direction: number) {
    scroller.current?.scrollBy({
      left: direction * (isAr ? -1 : 1) * Math.min(scroller.current.clientWidth * 0.85, 800),
      behavior: "smooth",
    });
  }

  function openPreview(note: HomeNote) {
    setPreview(note);
    setSide("front");
  }

  const previewImage = preview ? (side === "back" ? preview.back_face : preview.front_face) : null;
  const previewCountry = preview
    ? countries.find((country) => country.id === preview.country_id)
    : undefined;

  return (
    <section aria-label={title}>
      <div className="home-section-heading">
        <div>
          <span className="home-kicker">{eyebrow}</span>
          <h2>{title}</h2>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            className="rounded-full"
            onClick={() => scroll(-1)}
            aria-label={t("العملات السابقة", "Previous banknotes")}
          >
            {isAr ? <ChevronRight /> : <ChevronLeft />}
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="rounded-full"
            onClick={() => scroll(1)}
            aria-label={t("العملات التالية", "Next banknotes")}
          >
            {isAr ? <ChevronLeft /> : <ChevronRight />}
          </Button>
        </div>
      </div>

      {notes.length ? (
        <div ref={scroller} className="home-scroller pb-6 pt-2" tabIndex={0} aria-label={title}>
          {notes.map((note) => {
            const country = countries.find((item) => item.id === note.country_id);
            const price = notePriceAed(note);
            return (
              <article key={note.id} className="banknote-card group">
                <div className="relative overflow-hidden border-b bg-muted">
                  <Link
                    to="/banknotes/$slug"
                    params={{ slug: note.slug }}
                    aria-label={noteDisplayName(note, pick)}
                  >
                    {note.front_face ? (
                      <img
                        src={note.front_face}
                        alt={noteDisplayName(note, pick)}
                        loading="lazy"
                        className="aspect-[1.75/1] w-full object-contain p-4 transition-transform duration-500 group-hover:scale-[1.035]"
                      />
                    ) : (
                      <span className="flex aspect-[1.75/1] items-center justify-center">
                        <Image className="size-12 text-muted-foreground" />
                      </span>
                    )}
                  </Link>
                  <Button
                    size="icon"
                    variant="secondary"
                    className="absolute bottom-3 end-3 rounded-full opacity-90 shadow-md transition-opacity hover:opacity-100"
                    onClick={() => openPreview(note)}
                    aria-label={t("معاينة سريعة", "Quick preview")}
                  >
                    <Maximize2 className="size-4" />
                  </Button>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                    <span>{note.year_released}</span>
                    <span dir="ltr">{note.q_id}</span>
                  </div>
                  <h3 className="mt-3 text-lg font-bold leading-relaxed">
                    <Link
                      to="/banknotes/$slug"
                      params={{ slug: note.slug }}
                      className="transition-colors hover:text-primary"
                    >
                      {noteDisplayName(note, pick)}
                    </Link>
                  </h3>
                  <div className="mt-auto flex items-end justify-between gap-3 pt-5">
                    <div>
                      <span className="block text-xs text-muted-foreground">
                        {t("سعر استرشادي", "Guide price")}
                      </span>
                      <strong className="mt-1 block text-lg text-gold">
                        {price === null ? (
                          t("يُضاف قريباً", "Coming soon")
                        ) : (
                          <>
                            {formatAmount(price, currency, isAr ? "ar" : "en")}{" "}
                            <CurrencyMark className="size-4" />
                          </>
                        )}
                      </strong>
                    </div>
                    {country && (
                      <span className="flex max-w-28 items-center gap-2 text-xs text-muted-foreground">
                        {country.flag_image ? (
                          <img src={country.flag_image} alt="" className="h-5 w-8 object-contain" />
                        ) : null}
                        <span className="truncate">{pick(country.name_ar, country.name_en)}</span>
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="border border-dashed py-12 text-center text-muted-foreground">
          {t(
            "ستظهر العملات المنشورة هنا تلقائياً",
            "Published banknotes will appear here automatically",
          )}
        </div>
      )}

      <Dialog open={Boolean(preview)} onOpenChange={(open) => !open && setPreview(null)}>
        <DialogContent className="max-w-3xl">
          {preview && (
            <>
              <DialogHeader>
                <DialogTitle>{noteDisplayName(preview, pick)}</DialogTitle>
                <DialogDescription>
                  {previewCountry ? pick(previewCountry.name_ar, previewCountry.name_en) : ""} ·{" "}
                  {preview.year_released} · <span dir="ltr">{preview.q_id}</span>
                </DialogDescription>
              </DialogHeader>
              <div className="flex min-h-56 items-center justify-center rounded-md bg-muted p-4">
                {previewImage ? (
                  <img
                    src={previewImage}
                    alt={noteDisplayName(preview, pick)}
                    className="max-h-[55vh] w-full object-contain"
                  />
                ) : (
                  <Image className="size-16 text-muted-foreground" />
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={side === "front" ? "default" : "outline"}
                    onClick={() => setSide("front")}
                    disabled={!preview.front_face}
                  >
                    {t("الوجه الأمامي", "Obverse")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={side === "back" ? "default" : "outline"}
                    onClick={() => setSide("back")}
                    disabled={!preview.back_face}
                  >
                    {t("الوجه الخلفي", "Reverse")}
                  </Button>
                </div>
                <Button asChild className="bg-gold text-primary-foreground hover:bg-gold/90">
                  <Link to="/banknotes/$slug" params={{ slug: preview.slug }}>
                    {t("التفاصيل الكاملة", "Full details")}
                    <NavArrow className="size-4" />
                  </Link>
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
