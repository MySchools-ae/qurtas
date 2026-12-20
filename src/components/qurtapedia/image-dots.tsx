import { useLang } from "@/lib/i18n";

export type ViewerImage = { url: string; label: string };

export function ImageDots({ images, index, onSelect }: {
  images: ViewerImage[];
  index: number;
  onSelect: (index: number) => void;
}) {
  const { t } = useLang();
  if (images.length < 2) return null;
  return (
    <div className="flex flex-wrap items-center justify-center" role="group" aria-label={t("اختيار صورة العملة", "Select banknote image")}>
      {images.map((image, i) => (
        <button key={`${image.url}-${i}`} type="button"
          className="flex size-8 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-gold"
          aria-label={t(`عرض ${image.label}`, `Show ${image.label}`)}
          aria-pressed={i === index} onClick={() => onSelect(i)}>
          <span className={`size-2 rounded-full border border-gold ${i === index ? "bg-gold" : "bg-transparent"}`} />
        </button>
      ))}
    </div>
  );
}