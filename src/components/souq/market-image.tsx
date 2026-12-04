import { useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Images,
  RotateCw,
  Image as ImageIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useLang } from "@/lib/i18n";
export function MarketImage({
  images,
  label,
  admin = false,
  onVisit,
  description = "",
}: {
  images: string[];
  label: string;
  admin?: boolean;
  onVisit?: () => void;
  description?: string;
}) {
  const { t, dir } = useLang();
  const [index, setIndex] = useState(0),
    [open, setOpen] = useState(false),
    [zoom, setZoom] = useState(1);
  const start = useRef<number | null>(null);
  const current = images[index] || images[0];
  function move(delta: number) {
    setIndex((v) => (v + delta + images.length) % images.length);
    setZoom(1);
  }
  const picture = (enlarged = false) => (
    <div
      className={`souq-image relative ${admin ? "" : "select-none"} ${enlarged ? "souq-image-zoom" : "aspect-[2/1]"}`}
      onContextMenu={(e) => {
        if (!admin) e.preventDefault();
      }}
      onDragStart={(e) => {
        if (!admin) e.preventDefault();
      }}
    >
      {current ? (
        <img
          src={current}
          alt={label}
          draggable={admin}
          loading="lazy"
          className={enlarged ? "block h-auto max-w-none" : "h-full w-full object-contain p-4"}
          {...(enlarged ? { style: { width: `${zoom * 100}%` } } : {})}
        />
      ) : (
        <div className="grid h-full place-items-center text-muted-foreground">
          <ImageIcon className="size-10" />
        </div>
      )}
      {!admin && current && (
        <div aria-hidden className="souq-watermark">
          <span>قرطاس Qurtas</span>
          <span>قرطاس Qurtas</span>
        </div>
      )}
    </div>
  );
  return (
    <>
      <div
        className="relative overflow-hidden bg-muted"
        onPointerDown={(e) => {
          start.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (
            start.current !== null &&
            Math.abs(e.clientX - start.current) > 40 &&
            images.length > 1
          )
            move(1);
          start.current = null;
        }}
        onPointerCancel={() => {
          start.current = null;
        }}
      >
        {picture()}
        <div className="absolute inset-x-3 bottom-2 flex items-center justify-between gap-2">
          {images.length > 1 ? (
            <Button
              size="icon"
              variant="outline"
              className="size-8 bg-card"
              title={t("قلب العملة", "Flip banknote")}
              aria-label={t("قلب العملة", "Flip banknote")}
              onClick={() => move(1)}
            >
              <RotateCw className="size-4" />
            </Button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            {images.length > 2 && <Images className="size-4 text-gold" />}
            <Button
              size="icon"
              variant="outline"
              className="size-8 bg-card"
              title={t("تكبير صور القطعة", "Enlarge item images")}
              aria-label={t("تكبير صور القطعة", "Enlarge item images")}
              onClick={() => {
                setOpen(true);
                onVisit?.();
              }}
            >
              <ZoomIn className="size-4" />
            </Button>
          </div>
        </div>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent dir={dir} className="w-[96vw] max-w-5xl">
          <DialogTitle>{label}</DialogTitle>
          <DialogDescription>
            {index + 1} / {images.length} · {Math.round(zoom * 100)}%
          </DialogDescription>
          <div className="flex gap-2">
            <Button
              size="icon"
              variant="outline"
              aria-label={t("الصورة السابقة", "Previous image")}
              disabled={images.length < 2}
              onClick={() => move(-1)}
            >
              <ChevronRight />
            </Button>
            <Button
              size="icon"
              variant="outline"
              aria-label={t("الصورة التالية", "Next image")}
              disabled={images.length < 2}
              onClick={() => move(1)}
            >
              <ChevronLeft />
            </Button>
            <Button
              size="icon"
              variant="outline"
              aria-label={t("تكبير", "Zoom in")}
              disabled={zoom >= 4}
              onClick={() => setZoom((z) => z + 0.5)}
            >
              <ZoomIn />
            </Button>
            <Button
              size="icon"
              variant="outline"
              aria-label={t("تصغير", "Zoom out")}
              disabled={zoom <= 1}
              onClick={() => setZoom((z) => z - 0.5)}
            >
              <ZoomOut />
            </Button>
          </div>
          <div className="max-h-[65dvh] overflow-auto" dir="ltr">
            {picture(true)}
          </div>
          {description && (
            <p className="max-h-24 overflow-auto whitespace-pre-wrap text-sm leading-7">
              {description}
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
