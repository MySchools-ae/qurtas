import { useRef, useState } from "react";
import { Upload, Trash2, ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useLang } from "@/lib/i18n";
import { ImageStudio } from "./image-studio";
import type { NoteImage } from "@/lib/qurtapedia";
export async function uploadMedia(blob: Blob, extension: string) {
  if (blob.size > 20 * 1024 * 1024) throw new Error("20MB");
  const path = `${crypto.randomUUID()}.${extension}`;
  const result = await supabase.storage
    .from("qurtapedia-media")
    .upload(path, blob, { contentType: blob.type });
  if (result.error) throw result.error;
  return supabase.storage.from("qurtapedia-media").getPublicUrl(path).data.publicUrl;
}
export function StudioUpload({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (url: string, thumbnail: string) => void;
}) {
  const { t } = useLang();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  return (
    <div className="min-w-0 space-y-3">
      <h3 className="font-semibold">{label}</h3>
      {value && (
        <img src={value} alt={label} className="h-44 w-full border bg-muted object-contain" />
      )}
      <input
        type="file"
        ref={input}
        className="hidden"
        aria-label={label}
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          if (
            f.size > 20 * 1024 * 1024 ||
            !["image/png", "image/jpeg", "image/webp"].includes(f.type)
          ) {
            toast.error(
              t(
                "اختر صورة PNG أو JPEG أو WebP حتى 20 ميجابايت",
                "Choose PNG, JPEG or WebP up to 20 MB",
              ),
            );
            return;
          }
          setFile(f);
        }}
      />
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={() => input.current?.click()}>
          <ImagePlus />
          {value ? t("تغيير الصورة", "Change image") : t("رفع صورة", "Upload image")}
        </Button>
        {value && (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label={t(`إزالة ${label}`, `Remove ${label}`)}
            title={t("إزالة", "Remove")}
            onClick={() => onChange("", "")}
          >
            <Trash2 />
          </Button>
        )}
      </div>
      {file && (
        <ImageStudio
          file={file}
          onClose={() => setFile(null)}
          onApprove={async (blob, thumb) => {
            const url = await uploadMedia(blob, "png");
            try {
              const thumbnail = await uploadMedia(thumb, "webp");
              onChange(url, thumbnail);
            } catch {
              onChange(url, url);
            }
          }}
        />
      )}
    </div>
  );
}
export function ExtraImages({
  images,
  onChange,
}: {
  images: NoteImage[];
  onChange: (images: NoteImage[]) => void;
}) {
  const { t } = useLang();
  return (
    <div className="space-y-4">
      <h3 className="font-semibold">{t("صور إضافية", "Additional Images")}</h3>
      <div className="grid gap-5 sm:grid-cols-2">
        {images.map((image, index) => (
          <div key={image.url} className="space-y-2 border-b pb-4">
            <img
              className="h-36 w-full bg-muted object-contain"
              src={image.thumbnail || image.url}
              alt={image.label_ar || image.label_en}
            />
            <Input
              aria-label={t(
                `عنوان الصورة ${index + 1} بالعربية`,
                `Image ${index + 1} Arabic caption`,
              )}
              dir="rtl"
              placeholder="عنوان الصورة بالعربية"
              value={image.label_ar}
              onChange={(e) =>
                onChange(
                  images.map((v, i) => (i === index ? { ...v, label_ar: e.target.value } : v)),
                )
              }
            />
            <Input
              aria-label={t(
                `عنوان الصورة ${index + 1} بالإنجليزية`,
                `Image ${index + 1} English caption`,
              )}
              dir="ltr"
              placeholder="English caption"
              value={image.label_en}
              onChange={(e) =>
                onChange(
                  images.map((v, i) => (i === index ? { ...v, label_en: e.target.value } : v)),
                )
              }
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              title={t("إزالة الصورة", "Remove image")}
              aria-label={t(`إزالة الصورة ${index + 1}`, `Remove image ${index + 1}`)}
              onClick={() => onChange(images.filter((_, i) => i !== index))}
            >
              <Trash2 />
            </Button>
          </div>
        ))}
      </div>
      <StudioUpload
        label={t("إضافة صورة أخرى", "Add another image")}
        value=""
        onChange={(url, thumbnail) => {
          if (url) onChange([...images, { url, thumbnail, label_ar: "", label_en: "" }]);
        }}
      />
    </div>
  );
}
export function PdfUpload({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const { t } = useLang();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <input
        ref={input}
        type="file"
        className="hidden"
        accept="application/pdf"
        aria-label={t("ملف المواصفات PDF", "PDF specification")}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          if (file.type !== "application/pdf" || file.size > 20 * 1024 * 1024) {
            toast.error(t("اختر PDF حتى 20 ميجابايت", "Choose PDF up to 20 MB"));
            return;
          }
          setBusy(true);
          try {
            onChange(await uploadMedia(file, "pdf"));
          } catch {
            toast.error(t("تعذر رفع الملف", "Could not upload file"));
          } finally {
            setBusy(false);
          }
        }}
      />
      <Button
        type="button"
        variant="outline"
        disabled={busy}
        onClick={() => input.current?.click()}
      >
        <Upload />
        {busy ? t("جارٍ الرفع…", "Uploading…") : t("رفع مواصفات PDF", "Upload PDF")}
      </Button>
      {value && (
        <>
          <a href={value} target="_blank" rel="noreferrer" className="text-primary underline">
            {t("عرض الملف", "View PDF")}
          </a>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            title={t("إزالة الملف", "Remove PDF")}
            aria-label={t("إزالة ملف PDF", "Remove PDF")}
            onClick={() => onChange("")}
          >
            <Trash2 />
          </Button>
        </>
      )}
    </div>
  );
}
