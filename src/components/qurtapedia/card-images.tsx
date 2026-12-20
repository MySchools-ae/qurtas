import { useState } from "react";
import { Image } from "lucide-react";
import { noteImages, type Banknote } from "@/lib/qurtapedia";
import { useLang } from "@/lib/i18n";
import { ImageDots } from "./image-dots";
import { ImageViewer } from "./image-viewer";

export function CardImages({ note, active = true, onActivate = () => {} }: { note: Pick<Banknote, "q_id" | "front_face" | "back_face" | "additional_images">; active?: boolean; onActivate?: () => void }) {
  const { t, pick } = useLang();
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const images = [
    ...(note.front_face ? [{ url: note.front_face, label: t("الوجه الأمامي", "Front Face") }] : []),
    ...(note.back_face ? [{ url: note.back_face, label: t("الوجه الخلفي", "Back Face") }] : []),
    ...noteImages(note.additional_images).map((image) => ({ url: image.url, label: pick(image.label_ar, image.label_en) || t("صورة إضافية", "Additional image") })),
  ];
  const visibleIndex = active ? index : 0;
  const image = images[visibleIndex];
  return (
    <>
      <div className="relative bg-muted">
      {image ? (
        <button type="button" className="block w-full bg-muted focus-visible:outline-2 focus-visible:outline-gold"
          aria-label={t(`تكبير صور ${note.q_id}`, `Enlarge ${note.q_id} images`)} onClick={() => { setIndex(visibleIndex); onActivate(); setOpen(true); }}>
          <img src={image.url} alt={image.label} loading="lazy" className="aspect-[2/1] w-full object-contain px-3 pt-3 pb-6" />
        </button>
      ) : <div className="flex aspect-[2/1] items-center justify-center bg-muted"><Image className="size-10 text-muted-foreground" /></div>}
      <div className="absolute inset-x-0 bottom-0">
        <ImageDots images={images} index={visibleIndex} onSelect={(next) => { onActivate(); setIndex(next); }} />
      </div>
      </div>
      {open && <ImageViewer images={images} initialIndex={visibleIndex} onClose={() => { setOpen(false); setIndex(0); }} />}
    </>
  );
}