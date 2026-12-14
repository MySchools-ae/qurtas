import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DateInput } from "@/components/ui/date-input";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import type { TablesInsert, Json } from "@/integrations/supabase/types";
import {
  COUNTRY_CODE_MAX_LENGTH,
  sortSuggestion,
  validCountryCode,
  wikipediaLabel, type Country, type Geography } from "@/lib/geography";
import { formatIsoToDmy, parseDmyToIso } from "@/lib/date";
import { useLang } from "@/lib/i18n";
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
  const { dir, t, pick } = useLang();
  const [values, setValues] = useState<Values>(country ? { ...country } : blank);
  const [nationalDay, setNationalDay] = useState(() => formatIsoToDmy(country?.national_day));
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
          maxLength={key === "code" ? COUNTRY_CODE_MAX_LENGTH : undefined}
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
      toast.error(
        t(
          "أدخل الاسم بالعربية ورمز البلد من 2 إلى 8 أحرف إنجليزية",
          "Enter the Arabic name and a 2 to 8-letter English country code",
        ),
      );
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
          toast.error(
            t(
              "أدخل رابطاً صحيحاً يبدأ بـ https:// أو http://",
              "Enter a valid URL starting with https:// or http://",
            ),
          );
          return;
        }
      }
    }
    let nationalDayIso: string | null = null;
    if (nationalDay.trim()) {
      nationalDayIso = parseDmyToIso(nationalDay);
      if (!nationalDayIso) {
        setTab("basic");
        toast.error(
          t(
            "أدخل اليوم الوطني بصيغة dd/mm/yyyy",
            "Enter National Day in dd/mm/yyyy format",
          ),
        );
        return;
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
      payload["national_day"] = nationalDayIso;
      const { error } = await supabase.rpc("save_country", {
        p_country: payload,
        p_continents: selected,
        ...(country ? { p_id: country.id } : {}),
      });
      if (error) throw error;
      await cache.invalidateQueries({ queryKey: ["geography"] });
      toast.success(
        country ? t("تم تحديث البلد", "Country updated") : t("تمت إضافة البلد", "Country added"),
      );
      onClose();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t(
              "تعذر الحفظ؛ تحقق من عدم تكرار رمز البلد وحاول مجدداً",
              "Could not save; verify the country code is unique and try again",
            ),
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
      <DialogContent dir={dir} className="max-h-[90dvh] max-w-3xl overflow-y-auto p-0">
        <div className="border-b p-6">
          <DialogTitle className="pe-6 text-start">
            {country ? t("تعديل البلد", "Edit Country") : t("إضافة بلد", "Add Country")}
          </DialogTitle>
          <DialogDescription className="mt-2 text-start">
            {country
              ? pick(country.name_ar, country.name_en)
              : t("بيانات البلد والعملة والوسائط", "Country details, currency, and media")}
          </DialogDescription>
        </div>
        <Tabs value={tab} onValueChange={setTab} dir={dir} className="px-5">
          <TabsList className="grid h-auto w-full grid-cols-2 gap-1 md:grid-cols-4">
            <TabsTrigger value="basic">{t("البيانات الأساسية", "Basic Info")}</TabsTrigger>
            <TabsTrigger value="currency">{t("العملة والفئات", "Currency")}</TabsTrigger>
            <TabsTrigger value="groups">{t("القارات والتصنيفات", "Continents")}</TabsTrigger>
            <TabsTrigger value="media">{t("الوسائط والروابط", "Media & Links")}</TabsTrigger>
          </TabsList>
          <TabsContent value="basic" className="space-y-5 py-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="grid gap-2 text-sm">
                {t("الاسم بالعربية *", "Arabic Name *")}
                <Input
                  value={values.name_ar}
                  placeholder="الإمارات العربية المتحدة"
                  onChange={(e) => name(e.target.value, "ar")}
                />
              </label>
              <label className="grid gap-2 text-sm">
                {t("الاسم بالإنجليزية", "English Name")}
                <Input
                  dir="ltr"
                  value={field("name_en")}
                  placeholder="United Arab Emirates"
                  onChange={(e) => name(e.target.value, "en")}
                />
              </label>
              <label className="grid gap-2 text-sm">
                {t("اسم البلد للبحث والترتيب (عربي)", "Search & Sort Name (Arabic)")}
                <Input
                  value={field("search_sort_name_ar")}
                  onChange={(e) => {
                    setManual((v) => ({ ...v, ar: true }));
                    change("search_sort_name_ar", e.target.value);
                  }}
                />
              </label>
              <label className="grid gap-2 text-sm">
                {t("اسم البلد للبحث والترتيب (إنجليزي)", "Search & Sort Name (English)")}
                <Input
                  dir="ltr"
                  value={field("search_sort_name_en")}
                  onChange={(e) => {
                    setManual((v) => ({ ...v, en: true }));
                    change("search_sort_name_en", e.target.value);
                  }}
                />
              </label>
              {text("political_name_ar", t("الاسم السياسي (عربي)", "Political Name (Arabic)"))}
              {text("political_name_en", "Political Name (English)")}
              {text("capital_ar", t("اسم العاصمة (عربي)", "Capital Name (Arabic)"))}
              {text("capital_en", "Capital Name (English)")}
              {text("code", t("رمز البلد *", "Country Code *"), "ARE")}
              <div className="grid gap-2 text-sm">
                <label htmlFor="country-national-day">{t("اليوم الوطني", "National Day")}</label>
                <DateInput
                  id="country-national-day"
                  value={nationalDay}
                  onChange={setNationalDay}
                />
              </div>
              <label className="grid gap-2 text-sm">
                <span className="font-medium text-link">
                  {wikipediaLabel(field("name_ar"), "ar")}
                </span>
                <Input
                  type="url"
                  dir="ltr"
                  placeholder="https://ar.wikipedia.org/wiki/..."
                  value={field("about_ar")}
                  onChange={(e) => change("about_ar", e.target.value)}
                />
              </label>
              <label className="grid gap-2 text-sm">
                <span className="font-medium text-link">
                  {wikipediaLabel(field("name_en"), "en")}
                </span>
                <Input
                  type="url"
                  dir="ltr"
                  placeholder="https://en.wikipedia.org/wiki/..."
                  value={field("about_en")}
                  onChange={(e) => change("about_en", e.target.value)}
                />
              </label>
            </div>
          </TabsContent>
          <TabsContent value="currency" className="space-y-5 py-5">
            <div className="grid gap-5 sm:grid-cols-2">
              {text("currency_name_ar", t("اسم العملة (عربي)", "Currency Name (Arabic)"))}
              {text("currency_name_en", "Currency Name (English)")}
              {text("currency_breaks_ar", t("فئات / أجزاء العملة (عربي)", "Currency Breaks (Arabic)"))}
              {text("currency_breaks_en", "Currency Breaks (English)")}
              {text("currency_code", t("رمز العملة", "Currency Code"), "AED")}
            </div>
            <MediaField
              label={t("أيقونة العملة", "Currency Icon")}
              compact
              value={field("currency_icon")}
              onChange={(v) => change("currency_icon", v)}
            />
            <div className="flex items-center gap-3 border-t pt-4">
              <span>100</span>
              {field("currency_icon") ? (
                <img
                  alt={t("أيقونة العملة", "Currency icon")}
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
                    {pick(c.name_ar, c.name_en)}
                    <small className="block text-muted-foreground">
                      {dir === "rtl" ? c.name_en : c.name_ar}
                    </small>
                  </span>
                </label>
              ))}
            </div>
            <div className="flex items-center justify-between border-t py-4">
              <span>{t("عرض البلد في صفحة المستخدم", "Show country on public view")}</span>
              <Switch
                dir="ltr"
                checked={!!values.show_in_user_view}
                onCheckedChange={(v) => setValues((s) => ({ ...s, show_in_user_view: v }))}
              />
            </div>
            <div className="flex items-center justify-between">
              <span>{t("البلد نشط", "Country active")}</span>
              <Switch
                dir="ltr"
                checked={values.status === 1}
                onCheckedChange={(v) => setValues((s) => ({ ...s, status: v ? 1 : 0 }))}
              />
            </div>
            <div className="flex items-center justify-between">
              <span>{t("الشحن متاح", "Shipping available")}</span>
              <Switch
                dir="ltr"
                checked={values.shipping_status === 1}
                onCheckedChange={(v) => setValues((s) => ({ ...s, shipping_status: v ? 1 : 0 }))}
              />
            </div>
          </TabsContent>
          <TabsContent value="media" className="space-y-5 py-5">
            <div className="grid gap-5 sm:grid-cols-2">
              {text("banknote_website_url", t("موقع العملات الورقية", "Banknotes Website"), "https://", "url")}
              {text("government_website_url", t("الموقع الحكومي", "Government Website"), "https://", "url")}
              {(["flag_image", "animated_flag", "emblem", "map_image"] as const).map((k, i) => (
                <MediaField
                  key={k}
                  label={
                    [
                      t("صورة العلم", "Flag Image"),
                      t("العلم المتحرك", "Animated Flag"),
                      t("الشعار الرسمي", "Official Emblem"),
                      t("صورة الخريطة", "Map Image"),
                    ][i] || k
                  }
                  value={field(k)}
                  onChange={(v) => change(k, v)}
                />
              ))}
            </div>
            <MediaField
              label={t("النشيد الوطني الصوتي", "National Anthem Audio")}
              audio
              value={field("national_anthem_audio")}
              onChange={(v) => change("national_anthem_audio", v)}
            />
          </TabsContent>
        </Tabs>
        <div className="sticky bottom-0 flex justify-end gap-3 border-t bg-background p-5">
          <Button variant="outline" disabled={busy} onClick={onClose}>
            {t("إلغاء", "Cancel")}
          </Button>
          <Button disabled={busy} onClick={() => void save()}>
            <Save />
            {busy ? t("جارٍ الحفظ…", "Saving…") : t("حفظ البلد", "Save Country")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
