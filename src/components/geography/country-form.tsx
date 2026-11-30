import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import type { TablesInsert, Json } from "@/integrations/supabase/types";
import { sortSuggestion, validCountryCode, type Country, type Geography } from "@/lib/geography";
import { MediaField } from "./media-field";
type Values = TablesInsert<"countries">;
const blank: Values = {
  name_ar: "",
  name_en: "",
  code: "",
  show_in_user_view: true,
  status: 1,
  shipping_status: 1,
};
export function CountryForm({
  country,
  data,
  onClose,
}: {
  country: Country | null;
  data: Geography;
  onClose: () => void;
}) {
  const [values, setValues] = useState<Values>(country ? { ...country } : blank);
  const [selected, setSelected] = useState<number[]>(
    data.links.filter((l) => l.country_id === country?.id).map((l) => l.continent_id),
  );
  const [manual, setManual] = useState({ ar: !!country, en: !!country });
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState("basic");
  const cache = useQueryClient();
  function field(key: keyof Values) {
    const v = values[key];
    return typeof v === "string" ? v : "";
  }
  function change(key: keyof Values, value: string) {
    setValues((v) => ({ ...v, [key]: value }));
  }
  function name(value: string, lang: "ar" | "en") {
    setValues((v) => ({
      ...v,
      [`name_${lang}`]: value,
      ...(!manual[lang] ? { [`search_sort_name_${lang}`]: sortSuggestion(value, lang) } : {}),
    }));
  }
  function text(key: keyof Values, label: string, placeholder = "", type = "text") {
    return (
      <label className="grid gap-2 text-sm">
        {label}
        <Input
          value={field(key)}
          placeholder={placeholder}
          type={type}
          dir={
            key.endsWith("_en") || key.includes("url") || key === "currency_code" || key === "code"
              ? "ltr"
              : "rtl"
          }
          onChange={(e) =>
            change(
              key,
              key === "code" || key === "currency_code"
                ? e.target.value.toUpperCase()
                : e.target.value,
            )
          }
        />
      </label>
    );
  }
  async function save() {
    if (!values.name_ar.trim() || !validCountryCode(values.code)) {
      setTab("basic");
      toast.error("أدخل الاسم بالعربية ورمز البلد بثلاثة أحرف إنجليزية");
      return;
    }
    for (const k of ["banknote_website_url", "government_website_url"] as const) {
      const value = field(k);
      if (value) {
        try {
          const url = new URL(value);
          if (!["https:", "http:"].includes(url.protocol)) throw new Error();
        } catch {
          setTab("media");
          toast.error("أدخل رابطاً صحيحاً يبدأ بـ https:// أو http://");
          return;
        }
      }
    }
    setBusy(true);
    try {
      const payload: Record<string, Json> = {};
      for (const [key, value] of Object.entries(values)) {
        if (["id", "created_at", "updated_at", "deleted_at"].includes(key)) continue;
        payload[key] = value === "" ? null : (value as Json);
      }
      payload["name_ar"] = values.name_ar.trim();
      payload["code"] = values.code;
      const { error } = await supabase.rpc("save_country", {
        p_country: payload,
        p_continents: selected,
        ...(country ? { p_id: country.id } : {}),
      });
      if (error) throw error;
      await cache.invalidateQueries({ queryKey: ["geography"] });
      toast.success(country ? "تم تحديث البلد" : "تمت إضافة البلد");
      onClose();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "تعذر الحفظ؛ تحقق من عدم تكرار رمز البلد وحاول مجدداً",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent dir="rtl" className="max-h-[90dvh] max-w-3xl overflow-y-auto p-0">
        <div className="border-b p-6">
          <DialogTitle className="pl-6 text-right">
            {country ? "تعديل البلد" : "إضافة بلد"}
          </DialogTitle>
          <DialogDescription className="mt-2 text-right">
            {country?.name_ar || "بيانات البلد والعملة والوسائط"}
          </DialogDescription>
        </div>
        <Tabs value={tab} onValueChange={setTab} dir="rtl" className="px-5">
          <TabsList className="grid h-auto w-full grid-cols-2 gap-1 md:grid-cols-4">
            <TabsTrigger value="basic">البيانات الأساسية</TabsTrigger>
            <TabsTrigger value="currency">العملة والفئات</TabsTrigger>
            <TabsTrigger value="groups">القارات والتصنيفات</TabsTrigger>
            <TabsTrigger value="media">الوسائط والروابط</TabsTrigger>
          </TabsList>
          <TabsContent value="basic" className="space-y-5 py-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="grid gap-2 text-sm">
                الاسم بالعربية *
                <Input
                  value={values.name_ar}
                  placeholder="الإمارات العربية المتحدة"
                  onChange={(e) => name(e.target.value, "ar")}
                />
              </label>
              <label className="grid gap-2 text-sm">
                الاسم بالإنجليزية
                <Input
                  dir="ltr"
                  value={field("name_en")}
                  placeholder="United Arab Emirates"
                  onChange={(e) => name(e.target.value, "en")}
                />
              </label>
              <label className="grid gap-2 text-sm">
                اسم البلد للبحث والترتيب (عربي)
                <Input
                  value={field("search_sort_name_ar")}
                  onChange={(e) => {
                    setManual((v) => ({ ...v, ar: true }));
                    change("search_sort_name_ar", e.target.value);
                  }}
                />
              </label>
              <label className="grid gap-2 text-sm">
                اسم البلد للبحث والترتيب (إنجليزي)
                <Input
                  dir="ltr"
                  value={field("search_sort_name_en")}
                  onChange={(e) => {
                    setManual((v) => ({ ...v, en: true }));
                    change("search_sort_name_en", e.target.value);
                  }}
                />
              </label>
              {text("political_name_ar", "الاسم السياسي (عربي)")}
              {text("political_name_en", "Political Name (English)")}
              {text("capital_ar", "اسم العاصمة (عربي)")}
              {text("capital_en", "Capital Name (English)")}
              {text("code", "رمز البلد *", "ARE")}
              <label className="grid gap-2 text-sm">
                اليوم الوطني
                <Input
                  type="date"
                  value={field("national_day")}
                  onChange={(e) => change("national_day", e.target.value)}
                />
              </label>
              <label className="grid gap-2 text-sm">
                نبذة (عربي)
                <Textarea
                  value={field("about_ar")}
                  onChange={(e) => change("about_ar", e.target.value)}
                />
              </label>
              <label className="grid gap-2 text-sm">
                About (English)
                <Textarea
                  dir="ltr"
                  value={field("about_en")}
                  onChange={(e) => change("about_en", e.target.value)}
                />
              </label>
            </div>
          </TabsContent>
          <TabsContent value="currency" className="space-y-5 py-5">
            <div className="grid gap-5 sm:grid-cols-2">
              {text("currency_name_ar", "اسم العملة (عربي)")}
              {text("currency_name_en", "Currency Name (English)")}
              {text("currency_breaks_ar", "فئات / أجزاء العملة (عربي)")}
              {text("currency_breaks_en", "Currency Breaks (English)")}
              {text("currency_code", "رمز العملة", "AED")}
            </div>
            <MediaField
              label="أيقونة العملة"
              compact
              value={field("currency_icon")}
              onChange={(v) => change("currency_icon", v)}
            />
            <div className="flex items-center gap-3 border-t pt-4">
              <span>100</span>
              {field("currency_icon") ? (
                <img
                  alt="أيقونة العملة"
                  src={field("currency_icon")}
                  className="h-[1.3em] w-auto object-contain"
                />
              ) : (
                <span>{field("currency_code") || "—"}</span>
              )}
            </div>
          </TabsContent>
          <TabsContent value="groups" className="space-y-5 py-5">
            <div className="grid gap-3 sm:grid-cols-2">
              {data.continents.map((c) => (
                <label key={c.id} className="flex items-center gap-3 rounded-md border p-4">
                  <Checkbox
                    checked={selected.includes(c.id)}
                    onCheckedChange={(checked) =>
                      setSelected((v) => (checked ? [...v, c.id] : v.filter((id) => id !== c.id)))
                    }
                  />
                  <span>
                    {c.name_ar}
                    <small className="block text-muted-foreground">{c.name_en}</small>
                  </span>
                </label>
              ))}
            </div>
            <div className="flex items-center justify-between border-t py-4">
              <span>عرض البلد في صفحة المستخدم</span>
              <Switch
                dir="ltr"
                checked={!!values.show_in_user_view}
                onCheckedChange={(v) => setValues((s) => ({ ...s, show_in_user_view: v }))}
              />
            </div>
            <div className="flex items-center justify-between">
              <span>البلد نشط</span>
              <Switch
                dir="ltr"
                checked={values.status === 1}
                onCheckedChange={(v) => setValues((s) => ({ ...s, status: v ? 1 : 0 }))}
              />
            </div>
            <div className="flex items-center justify-between">
              <span>الشحن متاح</span>
              <Switch
                dir="ltr"
                checked={values.shipping_status === 1}
                onCheckedChange={(v) => setValues((s) => ({ ...s, shipping_status: v ? 1 : 0 }))}
              />
            </div>
          </TabsContent>
          <TabsContent value="media" className="space-y-5 py-5">
            <div className="grid gap-5 sm:grid-cols-2">
              {text("banknote_website_url", "موقع العملات الورقية", "https://", "url")}
              {text("government_website_url", "الموقع الحكومي", "https://", "url")}
              {(["flag_image", "animated_flag", "emblem", "map_image"] as const).map((k, i) => (
                <MediaField
                  key={k}
                  label={["صورة العلم", "العلم المتحرك", "الشعار الرسمي", "صورة الخريطة"][i] || k}
                  value={field(k)}
                  onChange={(v) => change(k, v)}
                />
              ))}
            </div>
            <MediaField
              label="النشيد الوطني الصوتي"
              audio
              value={field("national_anthem_audio")}
              onChange={(v) => change("national_anthem_audio", v)}
            />
          </TabsContent>
        </Tabs>
        <div className="sticky bottom-0 flex justify-end gap-3 border-t bg-background p-5">
          <Button variant="outline" disabled={busy} onClick={onClose}>
            إلغاء
          </Button>
          <Button disabled={busy} onClick={() => void save()}>
            <Save />
            {busy ? "جارٍ الحفظ…" : "حفظ البلد"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
