import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Images,
  RotateCw,
  Hand,
  Image as ImageIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useLang } from "@/lib/i18n";

type PanStart = {
  pointerId: number;
  x: number;
  y: number;
  scrollLeft: number;
  scrollTop: number;
};

export function MarketImage({
  images,
  label,
  admin = false,
  onVisit,
  description = "",
  sold = false,
  displayOnly = false,
}: {
  images: string[];
  label: string;
  admin?: boolean;
  onVisit?: () => void;
  description?: string;
  sold?: boolean;
  displayOnly?: boolean;
}) {
  const { t, dir } = useLang();
  const [index, setIndex] = useState(0),
    [open, setOpen] = useState(false),
    [zoom, setZoom] = useState(1),
    [panEnabled, setPanEnabled] = useState(true),
    [dragging, setDragging] = useState(false);
  const start = useRef<number | null>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const panStart = useRef<PanStart | null>(null);
  const current = images[index] || images[0];
  const canPan = zoom > 1 && panEnabled;

  function stopPanning() {
    panStart.current = null;
    setDragging(false);
  }

  function move(delta: number) {
    setIndex((v) => (v + delta + images.length) % images.length);
    setZoom(1);
    stopPanning();
    viewport.current?.scrollTo({ left: 0, top: 0 });
  }

  function changeZoom(delta: number) {
    setZoom((value) => Math.min(4, Math.max(1, value + delta)));
    stopPanning();
  }

  function beginPan(event: PointerEvent<HTMLDivElement>) {
    if (!canPan || event.button !== 0) return;
    event.preventDefault();
    const element = event.currentTarget;
    panStart.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      scrollLeft: element.scrollLeft,
      scrollTop: element.scrollTop,
    };
    element.setPointerCapture?.(event.pointerId);
    setDragging(true);
  }

  function pan(event: PointerEvent<HTMLDivElement>) {
    const origin = panStart.current;
    if (!origin || origin.pointerId !== event.pointerId) return;
    event.preventDefault();
    event.currentTarget.scrollLeft = origin.scrollLeft - (event.clientX - origin.x);
    event.currentTarget.scrollTop = origin.scrollTop - (event.clientY - origin.y);
  }

  function endPan(event: PointerEvent<HTMLDivElement>) {
    if (panStart.current?.pointerId !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    stopPanning();
  }

  function panWithKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (!canPan) return;
    const distance = event.shiftKey ? 160 : 60;
    const directions: Record<string, [number, number]> = {
      ArrowLeft: [-distance, 0],
      ArrowRight: [distance, 0],
      ArrowUp: [0, -distance],
      ArrowDown: [0, distance],
    };
    const direction = directions[event.key];
    if (!direction) return;
    event.preventDefault();
    event.currentTarget.scrollBy({ left: direction[0], top: direction[1], behavior: "smooth" });
  }

  const picture = (enlarged = false) => (
    <div
      className={`souq-image relative ${admin ? "" : "select-none"} ${enlarged ? "souq-image-zoom" : "aspect-[2/1]"}`}
      onContextMenu={(event) => {
        if (!admin) event.preventDefault();
      }}
      onDragStart={(event) => {
        if (!admin) event.preventDefault();
      }}
    >
      {current ? (
        <img
          src={current}
          alt={label}
          draggable={admin && !enlarged}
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
        onPointerDown={(event) => {
          start.current = event.clientX;
        }}
        onPointerUp={(event) => {
          if (
            start.current !== null &&
            Math.abs(event.clientX - start.current) > 40 &&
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
        {(sold || displayOnly) && (
          <span
            data-testid={displayOnly ? "display-only-ribbon" : "sold-ribbon"}
            className="pointer-events-none absolute end-3 top-3 z-10 rounded-full border border-gold/40 bg-card/80 px-4 py-1.5 text-sm font-bold text-foreground shadow-sm backdrop-blur-sm"
          >
            {displayOnly ? t("للعرض فقط", "Display Only") : t("تم البيع", "Sold")}
          </span>
        )}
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
          <div className="flex flex-wrap items-center gap-2">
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
              onClick={() => changeZoom(0.5)}
            >
              <ZoomIn />
            </Button>
            <Button
              size="icon"
              variant="outline"
              aria-label={t("تصغير", "Zoom out")}
              disabled={zoom <= 1}
              onClick={() => changeZoom(-0.5)}
            >
              <ZoomOut />
            </Button>
            <Button
              size="icon"
              variant={canPan ? "default" : "outline"}
              title={t("تحريك الصورة بالسحب", "Drag to pan the image")}
              aria-label={t("تحريك الصورة بالسحب", "Drag to pan the image")}
              aria-pressed={canPan}
              disabled={zoom <= 1}
              onClick={() => {
                stopPanning();
                setPanEnabled((enabled) => !enabled);
              }}
            >
              <Hand />
            </Button>
            {zoom > 1 && (
              <span className="text-xs text-muted-foreground">
                {panEnabled
                  ? t("اسحب الصورة لمعاينة تفاصيلها", "Drag the image to inspect its details")
                  : t("اضغط أيقونة اليد لتفعيل السحب", "Select the hand icon to enable dragging")}
              </span>
            )}
          </div>
          <div
            ref={viewport}
            className={`max-h-[65dvh] overflow-auto outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              canPan ? (dragging ? "cursor-grabbing" : "cursor-grab") : "cursor-default"
            }`}
            dir="ltr"
            role="region"
            aria-label={t("معاينة العملة المكبّرة", "Enlarged banknote preview")}
            tabIndex={0}
            data-panning={dragging ? "true" : "false"}
            style={{ touchAction: canPan ? "none" : "auto" }}
            onPointerDown={beginPan}
            onPointerMove={pan}
            onPointerUp={endPan}
            onPointerCancel={stopPanning}
            onLostPointerCapture={stopPanning}
            onKeyDown={panWithKeyboard}
          >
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
