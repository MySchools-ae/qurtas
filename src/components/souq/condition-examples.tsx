import { useState } from "react";
import { Expand, ImageIcon } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ConditionIcon } from "@/components/souq/condition-icon";
import { conditionExamples } from "@/lib/condition-examples";
import { conditionTone, type ConditionGuideEntry } from "@/lib/condition-guide";
import { useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function ConditionExampleGallery({
  entry,
  compact = false,
}: {
  entry: ConditionGuideEntry;
  compact?: boolean;
}) {
  const { t, pick } = useLang();
  const [zoom, setZoom] = useState<string | null>(null);
  const images = conditionExamples[entry.icon] ?? [];
  const name = pick(entry.nameAr, entry.nameEn);

  if (!images.length) {
    return (
      <div data-condition-tone={conditionTone(entry.icon)} className="condition-tone condition-badge flex min-h-36 items-center justify-center gap-5 rounded-md border border-dashed p-6">
        <ConditionIcon icon={entry.icon} className="size-16" />
        <div className="max-w-44 text-sm text-muted-foreground">
          <ImageIcon className="mb-2 size-4" />
          {t("رمز توضيحي لهذه الميزة", "Illustrative symbol for this feature")}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className={cn("grid gap-2", images.length > 1 && "grid-cols-2")}>
        {images.map((image, index) => (
          <button
            type="button"
            key={image}
            className="group relative min-w-0 overflow-hidden rounded-md border bg-muted text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => setZoom(image)}
            aria-label={t(`تكبير صورة مثال: ${name}`, `Enlarge example image: ${name}`)}
          >
            <img
              src={image}
              alt={t(`مثال توضيحي: ${name}`, `Illustrative example: ${name}`)}
              loading="lazy"
              className={cn(
                "w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]",
                compact ? "aspect-[4/3]" : "aspect-[16/10]",
              )}
            />
            <span className="absolute bottom-2 end-2 grid size-8 place-items-center rounded-full bg-background/90 text-foreground shadow-sm transition-colors group-hover:bg-gold group-hover:text-primary-foreground">
              <Expand className="size-4" />
            </span>
            {images.length > 1 && (
              <span className="absolute start-2 top-2 rounded-sm bg-background/90 px-2 py-0.5 text-[10px] text-muted-foreground">
                {index + 1}/{images.length}
              </span>
            )}
          </button>
        ))}
      </div>
      <Dialog open={zoom !== null} onOpenChange={(open) => !open && setZoom(null)}>
        <DialogContent className="max-h-[94dvh] max-w-[calc(100vw-1rem)] overflow-y-auto p-3 sm:max-w-5xl sm:p-5">
          <DialogTitle className="pe-8 text-base">{name}</DialogTitle>
          <DialogDescription className="sr-only">
            {t("صورة مكبرة توضح حالة العملة", "Enlarged image illustrating the banknote condition")}
          </DialogDescription>
          {zoom && (
            <img
              src={zoom}
              alt={name}
              className="mx-auto max-h-[78dvh] w-auto max-w-full rounded-md object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
