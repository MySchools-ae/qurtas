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
import { MediaField } from "./media-field";
export function ContinentForm({
  continent,
  onClose,
}: {
  continent: Continent | null;
  onClose: () => void;
}) {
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
      toast.error("أدخل اسم القارة بالعربية");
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
      toast.success(continent ? "تم تحديث القارة" : "تمت إضافة القارة");
      onClose();
    } catch {
      toast.error("تعذر حفظ القارة، حاول مجدداً");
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
      <DialogContent dir="rtl" className="max-h-[90dvh] overflow-y-auto">
        <DialogTitle className="text-right">
          {continent ? "تعديل القارة" : "إضافة قارة"}
        </DialogTitle>
        <DialogDescription className="text-right">
          {continent?.name_ar || "بيانات القارة أو التجمع"}
        </DialogDescription>
        <div className="grid gap-4 sm:grid-cols-2">
          {(["name_ar", "name_en", "code"] as const).map((k, i) => (
            <label key={k} className="grid gap-2 text-sm">
              {["الاسم بالعربية *", "الاسم بالإنجليزية", "الرمز"][i]}
              <Input
                dir={k === "name_ar" ? "rtl" : "ltr"}
                value={values[k]}
                placeholder={["آسيا", "Asia", "AS"][i]}
                onChange={(e) => setValues((v) => ({ ...v, [k]: e.target.value }))}
              />
            </label>
          ))}
          <label className="grid gap-2 text-sm">
            ترتيب العرض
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
          label="صورة القارة"
          value={values.image}
          onChange={(image) => setValues((v) => ({ ...v, image }))}
        />
        <label className="flex justify-between border-t py-3">
          عرض كقارة
          <Switch
            dir="ltr"
            checked={values.show_as_continent}
            onCheckedChange={(show_as_continent) => setValues((v) => ({ ...v, show_as_continent }))}
          />
        </label>
        <div className="flex justify-end gap-3">
          <Button variant="outline" disabled={busy} onClick={onClose}>
            إلغاء
          </Button>
          <Button disabled={busy} onClick={() => void save()}>
            <Save />
            {busy ? "جارٍ الحفظ…" : "حفظ القارة"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
