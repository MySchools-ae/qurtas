import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Languages, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useLang } from "@/lib/i18n";
import { translateNote } from "@/lib/qurtapedia.functions";
import { toast } from "sonner";
import { RichEditor } from "./rich-editor";
export function BilingualField({
  label,
  ar,
  en,
  onChange,
  rich = false,
}: {
  label: string;
  ar: string;
  en: string;
  onChange: (lang: "ar" | "en", text: string) => void;
  rich?: boolean;
}) {
  const { isAr, t } = useLang();
  const translate = useServerFn(translateNote);
  const [busy, setBusy] = useState(false);
  async function run(target: "ar" | "en") {
    const source = target === "en" ? ar : en;
    if (!source.trim()) return;
    if (
      (target === "en" ? en : ar).trim() &&
      !window.confirm(
        t("استبدال النص الحالي بالترجمة؟", "Replace the current text with the translation?"),
      )
    )
      return;
    setBusy(true);
    try {
      const result = await translate({ data: { text: source, target } });
      onChange(target, result.text);
      toast.success(t("تمت الترجمة، يمكنك تعديلها", "Translated; you can edit the result"));
    } catch {
      toast.error(
        t(
          "تعذرت الترجمة، بقي النص محفوظاً في النموذج",
          "Translation failed; your text is preserved",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-3 border-b pb-6">
      <h3 className="font-semibold">{label}</h3>
      <div className="grid min-w-0 gap-4 md:grid-cols-2">
        {(["ar", "en"] as const).map((lang) => (
          <div key={lang} className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-sm">
                {label} · {lang === "ar" ? "العربية" : "English"}
              </label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy || !(lang === "ar" ? ar : en).trim()}
                onClick={() => void run(lang === "ar" ? "en" : "ar")}
              >
                {busy ? <Loader2 className="animate-spin" /> : <Languages />}
                {t("ترجمة ذكية", "Smart Translate")}{" "}
                {isAr ? (lang === "ar" ? "← EN" : "← AR") : lang === "ar" ? "→ EN" : "→ AR"}
              </Button>
            </div>
            {rich ? (
              <RichEditor
                label={`${label} ${lang}`}
                dir={lang === "ar" ? "rtl" : "ltr"}
                value={lang === "ar" ? ar : en}
                onChange={(text) => onChange(lang, text)}
              />
            ) : (
              <Textarea
                aria-label={`${label} ${lang}`}
                dir={lang === "ar" ? "rtl" : "ltr"}
                className="min-h-36"
                value={lang === "ar" ? ar : en}
                onChange={(e) => onChange(lang, e.target.value)}
                disabled={busy}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
