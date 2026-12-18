import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { restoreBanknote } from "@/lib/banknote-restoration.functions";
import {
  restorationCrop,
  compositeRestoration,
  redactRestorationInput,
} from "@/lib/banknote-restoration";
import { Undo2, RotateCcw, ZoomIn, ZoomOut, Upload, ScanLine, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useLang } from "@/lib/i18n";
import {
  canvasBlob,
  normalizedRect,
  redactPixels,
  enhancePixels,
  type Rect,
} from "@/lib/banknote-image";
import { toast } from "sonner";
export function ImageStudio({
  file,
  onClose,
  onApprove,
}: {
  file: File;
  onClose: () => void;
  onApprove: (blob: Blob, thumbnail: Blob) => Promise<void>;
}) {
  const { t, dir } = useLang();
  const restore = useServerFn(restoreBanknote);
  const restoration = useMutation({ mutationFn: restore, retry: false });
  const [consent, setConsent] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const restoring = restoration.isPending || aiBusy;
  const processing = useRef(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const source = useRef<HTMLCanvasElement | null>(null);
  const history = useRef<ImageData[]>([]);
  const start = useRef<{ x: number; y: number } | null>(null);
  const [rects, setRects] = useState<Rect[]>([]),
    [draft, setDraft] = useState<Rect | null>(null),
    [zoom, setZoom] = useState(1),
    [mode, setMode] = useState<"fill" | "blur">("fill"),
    [before, setBefore] = useState(false),
    [busy, setBusy] = useState(false),
    [ready, setReady] = useState(false),
    [url, setUrl] = useState(""),
    [undo, setUndo] = useState(0);
  const locked = restoring || busy;
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    const image = new Image();
    let live = true;
    image.onload = () => {
      if (!live) return;
      const c = canvas.current;
      if (!c) return;
      c.width = image.naturalWidth;
      c.height = image.naturalHeight;
      const original = document.createElement("canvas");
      original.width = c.width;
      original.height = c.height;
      original.getContext("2d")?.drawImage(image, 0, 0);
      source.current = original;
      c.getContext("2d")?.drawImage(image, 0, 0);
      setReady(true);
    };
    image.onerror = () => toast.error(t("تعذر فتح الصورة", "Could not open image"));
    image.src = objectUrl;
    return () => {
      live = false;
      URL.revokeObjectURL(objectUrl);
    };
  }, [file, t]);
  function point(e: React.PointerEvent<HTMLCanvasElement>) {
    const c = e.currentTarget,
      r = c.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(c.width, ((e.clientX - r.left) * c.width) / r.width)),
      y: Math.max(0, Math.min(c.height, ((e.clientY - r.top) * c.height) / r.height)),
    };
  }
  function remember() {
    const c = canvas.current,
      ctx = c?.getContext("2d");
    if (c && ctx) {
      history.current.push(ctx.getImageData(0, 0, c.width, c.height));
      if (history.current.length > 5) history.current.shift();
      setUndo(history.current.length);
    }
  }
  function apply() {
    const c = canvas.current,
      ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    remember();
    const image = ctx.getImageData(0, 0, c.width, c.height);
    for (const rect of rects) redactPixels(image, rect, mode);
    ctx.putImageData(image, 0, 0);
    setRects([]);
    setDraft(null);
  }
  function enhance() {
    const c = canvas.current,
      ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    remember();
    const image = ctx.getImageData(0, 0, c.width, c.height);
    enhancePixels(image);
    ctx.putImageData(image, 0, 0);
  }
  async function restoreSelection() {
    const c = canvas.current,
      ctx = c?.getContext("2d");
    if (!c || !ctx || !rects.length || !consent || before || processing.current) return;
    processing.current = true;
    setAiBusy(true);
    try {
      const crop = restorationCrop(rects, c.width, c.height);
      const selected = rects.map((r) => ({ ...r, x: r.x - crop.x, y: r.y - crop.y }));
      const patch = document.createElement("canvas");
      patch.width = crop.width;
      patch.height = crop.height;
      const pc = patch.getContext("2d");
      const mask = document.createElement("canvas");
      mask.width = crop.width;
      mask.height = crop.height;
      const mc = mask.getContext("2d");
      if (!pc || !mc) throw new Error(t("تعذر تجهيز الصورة", "Could not prepare image"));
      pc.drawImage(c, crop.x, crop.y, crop.width, crop.height, 0, 0, crop.width, crop.height);
      const pixels = pc.getImageData(0, 0, patch.width, patch.height);
      // Remove selected serials locally BEFORE transmitting any pixels.
      redactRestorationInput(pixels, selected);
      pc.putImageData(pixels, 0, 0);
      mc.fillStyle = "black";
      mc.fillRect(0, 0, mask.width, mask.height);
      for (const r of selected)
        mc.clearRect(
          Math.floor(r.x),
          Math.floor(r.y),
          Math.ceil(r.x + r.width) - Math.floor(r.x),
          Math.ceil(r.y + r.height) - Math.floor(r.y),
        );
      const data = new FormData();
      data.set("image", await canvasBlob(patch), "crop.png");
      data.set("mask", await canvasBlob(mask), "mask.png");
      data.set("consent", "yes");
      const result = await restoration.mutateAsync({ data });
      if (!result.ok) {
        const message =
          result.reason === "credits"
            ? t("رصيد خدمة الذكاء الاصطناعي غير كافٍ", "Insufficient AI credits")
            : result.reason === "rate"
              ? t("الخدمة مشغولة؛ جرّب لاحقاً", "Service busy; try later")
              : t(
                  "لم يكتمل الترميم. بقيت الصورة والتحديد كما هما؛ قد يكون الطلب احتُسب، فلا تكرره مباشرة.",
                  "Restoration did not complete. Image and selection are unchanged; the request may have been billed. Do not retry immediately.",
                );
        toast.error(message);
        return;
      }
      const restored = new Image();
      restored.src = `data:image/png;base64,${result.image}`;
      await restored.decode();
      pc.clearRect(0, 0, patch.width, patch.height);
      pc.drawImage(restored, 0, 0, patch.width, patch.height);
      const output = pc.getImageData(0, 0, patch.width, patch.height);
      const current = ctx.getImageData(0, 0, c.width, c.height);
      // Composite exact selection pixels only; every pixel outside stays original.
      compositeRestoration(current, output, crop, rects);
      remember();
      ctx.putImageData(current, 0, 0);
      setRects([]);
      setDraft(null);
      toast.success(
        t(
          "اكتمل الترميم؛ راجع النتيجة قبل اعتمادها",
          "Restoration complete; review before approving",
        ),
      );
    } catch (error) {
      toast.error(
        error instanceof Error && error.message.startsWith("حدد")
          ? error.message
          : t(
              "تعذر إكمال الترميم؛ بقيت الصورة دون تغيير. لا تكرر الطلب مباشرة.",
              "Could not complete restoration; image unchanged. Do not retry immediately.",
            ),
      );
    } finally {
      processing.current = false;
      setAiBusy(false);
    }
  }
  async function approve() {
    const c = canvas.current;
    if (!c) return;
    if (rects.length) {
      toast.error(
        t("فعّل الحجب للمناطق المحددة أولاً", "Apply redaction to selected regions first"),
      );
      return;
    }
    setBusy(true);
    try {
      const thumbnail = document.createElement("canvas");
      thumbnail.width = Math.min(900, c.width);
      thumbnail.height = Math.round((c.height * thumbnail.width) / c.width);
      thumbnail.getContext("2d")?.drawImage(c, 0, 0, thumbnail.width, thumbnail.height);
      await onApprove(await canvasBlob(c), await canvasBlob(thumbnail, "image/webp", 0.86));
      onClose();
    } catch {
      toast.error(t("تعذر رفع الصورة، حاول مجدداً", "Could not upload image; try again"));
    } finally {
      setBusy(false);
    }
  }
  const c = canvas.current;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !locked) onClose();
      }}
    >
      <DialogContent dir={dir} className="max-h-[94dvh] w-[96vw] max-w-6xl overflow-y-auto">
        <DialogTitle>{t("استوديو صور العملات", "Banknote Image Studio")}</DialogTitle>
        <DialogDescription>{file.name}</DialogDescription>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={mode === "fill" ? "secondary" : "outline"}
            disabled={locked}
            onClick={() => setMode("fill")}
          >
            {t("ملء من المحيط", "Surrounding fill")}
          </Button>
          <Button
            type="button"
            variant={mode === "blur" ? "secondary" : "outline"}
            disabled={locked}
            onClick={() => setMode("blur")}
          >
            {t("حجب لوني ناعم", "Soft color masking")}
          </Button>
          <Button type="button" disabled={locked || !rects.length || before} onClick={apply}>
            <ScanLine />
            {t("تفعيل الحجب", "Apply redaction")} {rects.length || ""}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={locked || !ready || before}
            onClick={enhance}
          >
            <Sparkles />
            {t("تحسين الصورة", "Enhance")}
          </Button>
          <Button
            type="button"
            size="icon"
            variant="outline"
            title={t("تراجع", "Undo")}
            aria-label={t("تراجع", "Undo")}
            disabled={locked || !undo || before}
            onClick={() => {
              const image = history.current.pop();
              if (image) canvas.current?.getContext("2d")?.putImageData(image, 0, 0);
              setUndo(history.current.length);
              setRects([]);
            }}
          >
            <Undo2 />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="outline"
            title={t("إعادة الصورة", "Reset image")}
            aria-label={t("إعادة الصورة", "Reset image")}
            disabled={locked || !ready || before}
            onClick={() => {
              remember();
              const original = source.current;
              if (original) canvas.current?.getContext("2d")?.drawImage(original, 0, 0);
              setRects([]);
            }}
          >
            <RotateCcw />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="outline"
            title={t("تكبير", "Zoom in")}
            aria-label={t("تكبير", "Zoom in")}
            disabled={zoom >= 4}
            onClick={() => setZoom((z) => Math.min(4, z + 0.5))}
          >
            <ZoomIn />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="outline"
            title={t("تصغير", "Zoom out")}
            aria-label={t("تصغير", "Zoom out")}
            disabled={zoom <= 1}
            onClick={() => setZoom((z) => Math.max(1, z - 0.5))}
          >
            <ZoomOut />
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={locked || !rects.length}
            onClick={() => setRects([])}
          >
            {t("مسح التحديد", "Clear selection")}
          </Button>
        </div>
        <div className="space-y-2 rounded-md border p-3">
          <p className="text-sm text-muted-foreground">
            {t(
              "حدد الرقم كاملاً. يُحجب محلياً ثم يُرسل مقطع محيط فقط للترميم. لا تتغير المناطق خارج التحديد؛ راجع دقة النقوش قبل الرفع. المعالجة مدفوعة وقد تستغرق دقيقة أو أكثر.",
              "Select the entire serial. It is redacted locally, then only a surrounding crop is sent. Pixels outside the selection stay unchanged. Review patterns before upload. Processing is billed and may take a minute or longer.",
            )}
          </p>
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={consent}
              disabled={locked}
              onChange={(e) => setConsent(e.target.checked)}
            />
            {t(
              "أوافق على إرسال المقطع المحجوب إلى OpenAI عبر خدمة Lovable AI للترميم",
              "I agree to send the redacted crop to OpenAI through Lovable AI for restoration",
            )}
          </label>
          <Button
            type="button"
            disabled={locked || !ready || before || !rects.length || !consent}
            onClick={() => void restoreSelection()}
          >
            <Sparkles />
            {restoring
              ? t("جارٍ الترميم…", "Restoring…")
              : t("ترميم بالذكاء الاصطناعي", "AI restoration")}
          </Button>
          {restoring && (
            <p role="status" className="text-sm">
              {t(
                "جارٍ ترميم التحديد؛ اترك النافذة مفتوحة حتى اكتمال المعالجة.",
                "Restoring selection; keep this window open until processing completes.",
              )}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant={before ? "secondary" : "ghost"}
            disabled={locked}
            onClick={() => setBefore(true)}
          >
            {t("قبل", "Before")}
          </Button>
          <Button
            type="button"
            variant={!before ? "secondary" : "ghost"}
            disabled={locked}
            onClick={() => setBefore(false)}
          >
            {t("بعد", "After")}
          </Button>
          <span className="self-center text-sm text-muted-foreground">
            {Math.round(zoom * 100)}% · {c?.width || 0} × {c?.height || 0}
          </span>
        </div>
        <div className="max-h-[55dvh] overflow-auto border bg-muted" dir="ltr">
          <div className="relative min-w-full" style={{ width: `${zoom * 100}%` }}>
            <canvas
              ref={canvas}
              className={`block h-auto w-full touch-none ${before ? "invisible" : "cursor-crosshair"}`}
              aria-label={t("تحديد مناطق الحجب", "Select redaction regions")}
              onPointerDown={(e) => {
                if (before || locked || !ready) return;
                start.current = point(e);
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (start.current) setDraft(normalizedRect(start.current, point(e)));
              }}
              onPointerUp={(e) => {
                if (!start.current) return;
                const r = normalizedRect(start.current, point(e));
                if (r.width > 2 && r.height > 2) setRects((prev) => [...prev, r]);
                start.current = null;
                setDraft(null);
              }}
              onPointerCancel={() => {
                start.current = null;
                setDraft(null);
              }}
            />
            {before && (
              <img
                src={url}
                alt={t("الصورة الأصلية", "Original image")}
                className="absolute inset-0 h-auto w-full"
              />
            )}
            {!before &&
              c &&
              [...rects, ...(draft ? [draft] : [])].map((r, i) => (
                <div
                  key={i}
                  className="pointer-events-none absolute border-2 border-destructive bg-destructive/15"
                  style={{
                    left: `${(r.x / c.width) * 100}%`,
                    top: `${(r.y / c.height) * 100}%`,
                    width: `${(r.width / c.width) * 100}%`,
                    height: `${(r.height / c.height) * 100}%`,
                  }}
                />
              ))}
          </div>
        </div>
        <Button type="button" disabled={locked || !ready || before} onClick={() => void approve()}>
          <Upload />
          {busy ? t("جارٍ الرفع…", "Uploading…") : t("اعتماد ورفع الصورة", "Approve & Upload")}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
