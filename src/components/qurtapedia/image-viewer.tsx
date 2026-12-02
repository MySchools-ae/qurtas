import { useState } from "react";
import { ZoomIn, ZoomOut } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";
export function ImageViewer({
  url,
  label,
  onClose,
}: {
  url: string;
  label: string;
  onClose: () => void;
}) {
  const { t } = useLang();
  const [zoom, setZoom] = useState(1);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="w-[96vw] max-w-6xl">
        <DialogTitle>{label}</DialogTitle>
        <DialogDescription>{Math.round(zoom * 100)}%</DialogDescription>
        <div className="flex gap-2">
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
            disabled={zoom <= 1}
            onClick={() => setZoom((z) => Math.max(1, z - 0.5))}
          >
            <ZoomOut />
          </Button>
        </div>
        <div className="max-h-[65dvh] overflow-auto border bg-muted" dir="ltr">
          <img
            alt={label}
            src={url}
            className="h-auto max-w-none"
            style={{ width: `${zoom * 100}%` }}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
