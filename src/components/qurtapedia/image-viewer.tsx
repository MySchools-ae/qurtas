import { useState } from "react";
import { ZoomIn, ZoomOut, ChevronLeft, ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";
import { ImageDots, type ViewerImage } from "./image-dots";
export function ImageViewer({
  images,
  initialIndex = 0,
  onClose,
}: {
  images: ViewerImage[];
  initialIndex?: number;
  onClose: () => void;
}) {
  const { t } = useLang();
  const [zoom, setZoom] = useState(1);
  const [index, setIndex] = useState(initialIndex);
  const image = images[index];
  function select(next: number) {
    setIndex((next + images.length) % images.length);
    setZoom(1);
  }
  if (!image) return null;
  const { url, label } = image;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="h-[90dvh] w-[96vw] max-w-6xl grid-rows-[auto_auto_auto_minmax(0,1fr)_auto] gap-2 p-3 sm:p-6"
        onKeyDown={(event) => {
          if (images.length < 2) return;
          if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            select(index + (event.key === "ArrowRight" ? 1 : -1));
          }
        }}>
        <DialogTitle>{label}</DialogTitle>
        <DialogDescription>{Math.round(zoom * 100)}%</DialogDescription>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="icon"
            variant="outline"
            title={t("تكبير", "Zoom in")}
            aria-label={t("تكبير", "Zoom in")}
            disabled={zoom >= 5}
            onClick={() => setZoom((z) => Math.min(5, z + 0.5))}
          >
            <ZoomIn />
          </Button>
          <Button
            size="icon"
            variant="outline"
            title={t("تصغير", "Zoom out")}
            aria-label={t("تصغير", "Zoom out")}
            disabled={zoom <= 0.5}
            onClick={() => setZoom((z) => Math.max(0.5, z - 0.5))}
          >
            <ZoomOut />
          </Button>
          {images.length > 1 && <>
            <Button size="icon" variant="outline" aria-label={t("الصورة السابقة", "Previous image")} onClick={() => select(index - 1)}><ChevronLeft /></Button>
            <Button size="icon" variant="outline" aria-label={t("الصورة التالية", "Next image")} onClick={() => select(index + 1)}><ChevronRight /></Button>
          </>}
        </div>
        <div key={index} className="min-h-0 overflow-auto border bg-muted" dir="ltr" data-testid="image-viewport">
          <div className="flex items-center justify-center" style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }}>
            <img alt={label} src={url} className="h-full w-full object-contain" />
          </div>
        </div>
        <ImageDots images={images} index={index} onSelect={select} />
      </DialogContent>
    </Dialog>
  );
}
