import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import type { Continent } from "@/lib/geography";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { MediaField } from "./media-field";
export function ContinentForm({
  continent,
  onClose,
}: {
  continent: Continent | null;
  onClose: () => void;
}) {
  const { dir, t, pick } = useLang();
  const [values, setValues] = useState(
    continent
      ? {
          name_ar: continent.name_ar,
          name_en: continent.name_en || "",
          code: continent.code || "",
          sort: continent.sort,
          image: continent.image || "",
          show_as_continent: continent.show_as_continent,
        }
      : { name_ar: "", name_en: "", code: "", sort: 1, image: "", show_as_continent: false },
  );
  const [busy, setBusy] = useState(false);
  const cache = useQueryClient();
  async function save() {
    if (!values.name_ar.trim()) {
      toast.error(t("أدخل اسم القارة بالعربية", "Enter the continent name in Arabic"));
      return;
    }
    setBusy(true);
    try {
      const payload = { ...values, name_ar: values.name_ar.trim() };
      const result = continent
        ? await supabase
            .from("continents")
            .update(payload)
            .eq("id", continent.id)
            .select("id")
            .single()
        : await supabase.from("continents").insert(payload).select("id").single();
      if (result.error) throw result.error;
      await cache.invalidateQueries({ queryKey: ["geography"] });
      toast.success(
        continent
          ? t("تم تحديث القارة", "Continent updated")
          : t("تمت إضافة القارة", "Continent added"),
      );
      onClose();
    } catch {
      toast.error(t("تعذر حفظ القارة، حاول مجدداً", "Could not save continent, please try again"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v && !busy) onClose();
      }}
    >
      <DialogContent dir={dir} className="max-h-[90dvh] overflow-y-auto">
        <DialogTitle className="text-start">
          {continent ? t("تعديل القارة", "Edit Continent") : t("إضافة قارة", "Add Continent")}
        </DialogTitle>
        <DialogDescription className="text-start">
          {continent
            ? pick(continent.name_ar, continent.name_en)
            : t("بيانات القارة أو التجمع", "Continent or group details")}
        </DialogDescription>
        <div className="grid gap-4 sm:grid-cols-2">
          {(["name_ar", "name_en", "code"] as const).map((k, i) => (
            <label key={k} className="grid gap-2 text-sm">
              {[t("الاسم بالعربية *", "Arabic Name *"), t("الاسم بالإنجليزية", "English Name"), t("الرمز", "Code")][i]}
              <Input
                dir={k === "name_ar" ? "rtl" : "ltr"}
                value={values[k]}
                placeholder={["آسيا", "Asia", "AS"][i]}
                onChange={(e) => setValues((v) => ({ ...v, [k]: e.target.value }))}
              />
            </label>
          ))}
          <label className="grid gap-2 text-sm">
            {t("ترتيب العرض", "Display Order")}
            <Input
              type="number"
              min="0"
              step="1"
              value={values.sort}
              onChange={(e) =>
                setValues((v) => ({ ...v, sort: Math.max(0, Math.trunc(Number(e.target.value))) }))
              }
            />
          </label>
        </div>
        <MediaField
          label={t("صورة القارة", "Continent Image")}
          value={values.image}
          onChange={(image) => setValues((v) => ({ ...v, image }))}
        />
        <label className="flex justify-between border-t py-3">
          {t("عرض كقارة", "Show as Continent")}
          <Switch
            dir="ltr"
            checked={values.show_as_continent}
            onCheckedChange={(show_as_continent) => setValues((v) => ({ ...v, show_as_continent }))}
          />
        </label>
        <div className="flex justify-end gap-3">
          <Button variant="outline" disabled={busy} onClick={onClose}>
            {t("إلغاء", "Cancel")}
          </Button>
          <Button disabled={busy} onClick={() => void save()}>
            <Save />
            {busy ? t("جارٍ الحفظ…", "Saving…") : t("حفظ القارة", "Save Continent")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
