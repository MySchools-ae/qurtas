import { useRef, useState, type PointerEvent } from "react";
import { ZoomIn, ZoomOut, ChevronLeft, ChevronRight, Hand } from "lucide-react";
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
  const [panEnabled, setPanEnabled] = useState(true);
  const [dragging, setDragging] = useState(false);
  const panStart = useRef<{ pointerId: number; x: number; y: number; left: number; top: number } | null>(null);
  const canPan = panEnabled && zoom > 1;
  function stopPan() { panStart.current = null; setDragging(false); }
  function beginPan(event: PointerEvent<HTMLDivElement>) {
    if (!canPan || event.button !== 0) return;
    event.preventDefault();
    const element = event.currentTarget;
    panStart.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, left: element.scrollLeft, top: element.scrollTop };
    element.setPointerCapture?.(event.pointerId);
    setDragging(true);
  }
  function pan(event: PointerEvent<HTMLDivElement>) {
    const origin = panStart.current;
    if (!origin || event.pointerId !== origin.pointerId) return;
    event.preventDefault();
    event.currentTarget.scrollLeft = origin.left - (event.clientX - origin.x);
    event.currentTarget.scrollTop = origin.top - (event.clientY - origin.y);
  }
  function endPan(event: PointerEvent<HTMLDivElement>) {
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    stopPan();
  }
  const image = images[index];
  function select(next: number) {
    setIndex((next + images.length) % images.length);
    setZoom(1);
    stopPan();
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
          <Button size="icon" variant={canPan ? "default" : "outline"}
            aria-label={t("تحريك الصورة بالسحب", "Drag to pan the image")}
            title={t("تحريك الصورة بالسحب", "Drag to pan the image")}
            aria-pressed={canPan} disabled={zoom <= 1}
            onClick={() => { stopPan(); setPanEnabled((value) => !value); }}><Hand /></Button>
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
        <div key={index} className={`min-h-0 overflow-auto border bg-muted ${canPan ? (dragging ? "cursor-grabbing" : "cursor-grab") : "cursor-default"}`} dir="ltr" data-testid="image-viewport"
          style={{ touchAction: canPan ? "none" : "auto" }} data-panning={dragging}
          onPointerDown={beginPan} onPointerMove={pan} onPointerUp={endPan} onPointerCancel={stopPan} onLostPointerCapture={stopPan}>
          <div className="flex items-center justify-center" style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }}>
            <img alt={label} src={url} draggable={false} className="h-full w-full select-none object-contain" />
          </div>
        </div>
        <ImageDots images={images} index={index} onSelect={select} />
      </DialogContent>
    </Dialog>
  );
}
