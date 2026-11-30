import { useRef, useState } from "react";
import { Upload, X, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useLang } from "@/lib/i18n";
export function MediaField({
  label,
  value,
  onChange,
  audio = false,
  compact = false,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  audio?: boolean;
  compact?: boolean;
}) {
  const { t } = useLang();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  async function upload(file: File) {
    if (file.size > 20 * 1024 * 1024) {
      toast.error(t("الحد الأقصى للملف 20 ميجابايت", "Maximum file size is 20 MB"));
      return;
    }
    if (!(audio ? file.type.startsWith("audio/") : file.type.startsWith("image/"))) {
      toast.error(t("نوع الملف غير مناسب", "Unsupported file type"));
      return;
    }
    setBusy(true);
    try {
      const path = `${crypto.randomUUID()}.${file.name.split(".").pop()?.toLowerCase() || "file"}`;
      const { error } = await supabase.storage.from("geography-media").upload(path, file);
      if (error) throw error;
      const { data } = supabase.storage.from("geography-media").getPublicUrl(path);
      onChange(data.publicUrl);
    } catch {
      toast.error(
        t(
          "تعذر رفع الملف، تحقق من صلاحية المسؤول وحاول مجدداً",
          "Could not upload file; check admin access and try again",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium">{label}</label>
      <div className="flex min-h-24 items-center gap-3 rounded-md border border-dashed border-input p-3">
        {value ? (
          audio ? (
            <audio src={value} controls className="w-full min-w-0" />
          ) : (
            <img
              src={value}
              alt={label}
              className={compact ? "h-[1.3em] w-auto object-contain" : "h-16 w-24 object-contain"}
            />
          )
        ) : (
          <ImageIcon className="size-8 text-muted-foreground" />
        )}
        <input
          ref={input}
          type="file"
          aria-label={label}
          accept={audio ? "audio/*" : "image/*"}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void upload(f);
            e.target.value = "";
          }}
        />
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          <Upload />
          {busy
            ? t("جارٍ الرفع…", "Uploading…")
            : value
              ? t("تغيير الملف", "Change File")
              : t("رفع ملف", "Upload File")}
        </Button>
        {value && (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            title={t("إزالة الملف", "Remove file")}
            aria-label={t(`إزالة ${label}`, `Remove ${label}`)}
            onClick={() => onChange("")}
          >
            <X />
          </Button>
        )}
      </div>
    </div>
  );
}
