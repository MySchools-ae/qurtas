import { useState } from "react";
import { Image } from "lucide-react";
import { noteImages, type Banknote } from "@/lib/qurtapedia";
import { useLang } from "@/lib/i18n";
import { ImageDots } from "./image-dots";
import { ImageViewer } from "./image-viewer";

export function CardImages({ note }: { note: Pick<Banknote, "q_id" | "front_face" | "back_face" | "additional_images"> }) {
  const { t, pick } = useLang();
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const images = [
    ...(note.front_face ? [{ url: note.front_face, label: t("الوجه الأمامي", "Front Face") }] : []),
    ...(note.back_face ? [{ url: note.back_face, label: t("الوجه الخلفي", "Back Face") }] : []),
    ...noteImages(note.additional_images).map((image) => ({ url: image.url, label: pick(image.label_ar, image.label_en) || t("صورة إضافية", "Additional image") })),
  ];
  const image = images[index];
  return (
    <>
      {image ? (
        <button type="button" className="block w-full bg-muted focus-visible:outline-2 focus-visible:outline-gold"
          aria-label={t(`تكبير صور ${note.q_id}`, `Enlarge ${note.q_id} images`)} onClick={() => setOpen(true)}>
          <img src={image.url} alt={image.label} loading="lazy" className="aspect-[2/1] w-full object-contain p-3" />
        </button>
      ) : <div className="flex aspect-[2/1] items-center justify-center bg-muted"><Image className="size-10 text-muted-foreground" /></div>}
      <ImageDots images={images} index={index} onSelect={setIndex} />
      {open && <ImageViewer images={images} initialIndex={index} onClose={() => setOpen(false)} />}
    </>
  );
}