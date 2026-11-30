import { useRef, useState } from "react";
import { Upload, X, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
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
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  async function upload(file: File) {
    if (file.size > 20 * 1024 * 1024) {
      toast.error("الحد الأقصى للملف 20 ميجابايت");
      return;
    }
    if (!(audio ? file.type.startsWith("audio/") : file.type.startsWith("image/"))) {
      toast.error("نوع الملف غير مناسب");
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
      toast.error("تعذر رفع الملف، تحقق من صلاحية المسؤول وحاول مجدداً");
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
          {busy ? "جارٍ الرفع…" : value ? "تغيير الملف" : "رفع ملف"}
        </Button>
        {value && (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            title="إزالة الملف"
            aria-label={`إزالة ${label}`}
            onClick={() => onChange("")}
          >
            <X />
          </Button>
        )}
      </div>
    </div>
  );
}
