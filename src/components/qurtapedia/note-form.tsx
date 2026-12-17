import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Save, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DateInput } from "@/components/ui/date-input";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useLang } from "@/lib/i18n";
import { displayBanknoteIssueDate, resolveBanknoteIssueDate } from "@/lib/date";
import type { Country } from "@/lib/geography";
import {
  buildQId,
  banknoteName,
  updateNoteFormField,
  DEFAULT_ISSUE_TYPE,
  DEFAULT_MATERIAL_AR,
  DEFAULT_MATERIAL_EN,
  issueTypeOptions,
  noteImages,
  noteSchema,
  videoEmbed,
  type Banknote,
} from "@/lib/qurtapedia";
import { saveNote } from "@/lib/qurtapedia.functions";
import { toast } from "sonner";
import { BilingualField } from "./bilingual-field";
import { StudioUpload, ExtraImages, PdfUpload } from "./media";
import { CountryPicker } from "./country-picker";
import type { SouqHeadline } from "@/lib/souq";
import { splitKeywords } from "@/lib/site-search";
export function NoteForm({
  note,
  countries,
  headlines,
  onSaved,
  onCancel,
}: {
  note: Banknote | null;
  countries: Country[];
  headlines: SouqHeadline[];
  onSaved: () => void;
  onCancel: () => void;
}) {
  const { dir, t, lang } = useLang();
  const save = useServerFn(saveNote);
  const [values, setValues] = useState<Record<string, string>>(() => {
    const result: Record<string, string> = note
      ? {}
      : {
          material_ar: DEFAULT_MATERIAL_AR,
          material_en: DEFAULT_MATERIAL_EN,
          issue_type: DEFAULT_ISSUE_TYPE,
        };
    if (note) {
      for (const [key, value] of Object.entries(note))
        if (typeof value === "string" || typeof value === "number") result[key] = String(value);
      result["date_released_input"] = displayBanknoteIssueDate(note);
      for (const lang of ["ar", "en"] as const) {
        if (!result[`name_${lang}`]?.trim()) {
          result[`name_${lang}`] = banknoteName(result["denomination"] || "", result[`unit_${lang}`] || "");
        }
      }
    }
    return result;
  });
  const [manual, setManual] = useState(
    !!note &&
      note.q_id !==
        buildQId(note.country_code, String(note.year_released), note.denomination, note.pick_id),
  );
  const [published, setPublished] = useState(note?.published ?? true),
    [featured, setFeatured] = useState(note?.featured ?? false),
    [images, setImages] = useState(() => noteImages(note?.additional_images)),
    [busy, setBusy] = useState(false),
    [tab, setTab] = useState("basic");
  const get = (key: string) => values[key] || "";
  const keywords = splitKeywords(get("tags"));
  const set = (key: string, value: string) => setValues((prev) => updateNoteFormField(prev, key, value));
  const generated = buildQId(
    get("country_code"),
    get("year_released"),
    get("denomination"),
    get("pick_id"),
  );
  const qid = manual ? get("q_id") : generated;
  const embed = videoEmbed(get("video_provider"), get("video_link"));
  const parsedYear = Number(get("year_released"));
  function field(key: string, label: string, type = "text", required = false, dir?: "rtl" | "ltr") {
    return (
      <div className="min-w-0 space-y-2">
        <label htmlFor={`note-${key}`} className="text-sm font-medium">
          {label}
          {required ? " *" : ""}
        </label>
        <Input
          id={`note-${key}`}
          type={type}
          dir={dir}
          value={get(key)}
          onChange={(e) =>
            set(key, key === "country_code" ? e.target.value.toUpperCase() : e.target.value)
          }
          required={required}
          maxLength={key === "country_code" ? 8 : undefined}
        />
      </div>
    );
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const yearReleased = Number(get("year_released"));
    const dateInput = get("date_released_input");
    const resolvedDate = resolveBanknoteIssueDate(dateInput, yearReleased);
    if (dateInput.trim() && !resolvedDate) {
      toast.error(
        t(
          "أدخل تاريخ الإصدار بصيغة dd/mm/yyyy أو اتركه فارغاً لنسخ سنة الإصدار",
          "Enter Issue Date in dd/mm/yyyy format or leave empty to copy Issue Year",
        ),
      );
      setTab("basic");
      return;
    }
    if (!dateInput.trim() && resolvedDate) {
      set("date_released_input", resolvedDate.date_released_text);
    }
    const { date_released_input: _ignored, ...restValues } = values;
    const raw: Record<string, unknown> = {
      ...restValues,
      country_id: Number(get("country_id")),
      year_released: yearReleased,
      q_id: qid,
      pick_id: get("pick_id"),
      country_code: get("country_code"),
      denomination: get("denomination"),
      slug: get("slug") || qid.toLowerCase(),
      date_released: resolvedDate?.date_released ?? null,
      date_released_text: resolvedDate?.date_released_text ?? null,
      published,
      featured,
      additional_images: images,
      tags: get("tags"),
    };
    if (note) raw["id"] = note.id;
    const parsed = noteSchema.safeParse(raw);
    if (!parsed.success) {
      toast.error(
        t(
          "راجع الحقول المطلوبة والروابط ورمز الدولة والسنة",
          "Check required fields, links, country code and year",
        ),
      );
      setTab("basic");
      return;
    }
    setBusy(true);
    try {
      await save({ data: parsed.data });
      toast.success(t("تم حفظ العملة", "Banknote saved"));
      onSaved();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("تعذر الحفظ", "Could not save"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={(e) => void submit(e)} className="min-w-0 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-5">
        <h1 className="text-2xl font-bold">
          {note ? t("تعديل العملة", "Edit Banknote") : t("إضافة عملة ورقية", "Add Banknote")}
        </h1>
        <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
          {t("العودة للسجل", "Back to directory")}
        </Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-y bg-muted p-4">
        <div className="min-w-0 flex-1">
          <span className="text-xs text-muted-foreground">Q-ID</span>
          <Input
            aria-label="Q-ID"
            dir="ltr"
            className="mt-1 font-semibold"
            value={qid}
            readOnly={!manual}
            onChange={(e) => set("q_id", e.target.value)}
          />
        </div>
        <label className="relative flex items-center gap-2 overflow-hidden text-sm">
          <Switch
            dir="ltr"
            checked={manual}
            onCheckedChange={(v) => {
              set("q_id", generated);
              setManual(v);
            }}
          />
          {t("تعديل يدوي", "Manual override")}
        </label>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          title={t("إعادة التوليد التلقائي", "Restore automatic ID")}
          aria-label={t("إعادة التوليد التلقائي", "Restore automatic ID")}
          onClick={() => setManual(false)}
        >
          <RotateCcw />
        </Button>
      </div>
      <Tabs dir={dir} value={tab} onValueChange={setTab}>
        <TabsList className="mb-6 flex h-auto flex-wrap justify-start gap-1 bg-muted p-1">
          {[
            ["basic", t("المواصفات", "Specifications")],
            ["security", t("التصميم والأمان", "Design & Security")],
            ["images", t("الصور", "Images")],
            ["video", t("الفيديو", "Video")],
            ["article", t("المقال", "Article")],
            ["seo", t("PDF والظهور", "PDF & SEO")],
          ].map(([key, label]) => (
            <TabsTrigger key={key} value={key || ""}>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="basic" className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="note-country">
                {t("البلد", "Country")} *
              </label>
              <CountryPicker
                countries={countries}
                value={get("country_id")}
                onChange={(country) => {
                  setValues((v) => ({
                    ...v,
                    country_id: String(country.id),
                    country_code: country.code,
                  }));
                }}
              />
            </div>
            {field("country_code", t("رمز البلد", "Country Code"), "text", true, "ltr")}
            {field("year_released", t("سنة الإصدار", "Issue Year"), "number", true, "ltr")}
            <div className="min-w-0 space-y-2">
              <label htmlFor="note-date_released" className="text-sm font-medium">
                {t("تاريخ الإصدار", "Issue Date")}
              </label>
              <DateInput
                id="note-date_released"
                value={get("date_released_input")}
                onChange={(v) => set("date_released_input", v)}
                {...(parsedYear ? { defaultYear: parsedYear } : {})}
              />
            </div>
            {field("pick_id", "Pick ID", "text", true, "ltr")}
            {field("denomination", t("الفئة", "Denomination"), "text", true, "ltr")}
            {field(
              "unit_ar",
              t("وحدة العملة بالعربية", "Arabic Currency Unit"),
              "text",
              false,
              "rtl",
            )}
            {field(
              "unit_en",
              t("وحدة العملة بالإنجليزية", "English Currency Unit"),
              "text",
              false,
              "ltr",
            )}
            {field("name_ar", t("اسم العملة بالعربية", "Arabic Name"), "text", false, "rtl")}
            {field("name_en", t("اسم العملة بالإنجليزية", "English Name"), "text", false, "ltr")}
            {field("material_ar", t("الخامة بالعربية", "Arabic Material"), "text", false, "rtl")}
            {field(
              "material_en",
              t("الخامة بالإنجليزية", "English Material"),
              "text",
              false,
              "ltr",
            )}
            {field("dimensions", t("الأبعاد بالسنتيمتر", "Dimensions (cm)"), "text", false, "ltr")}
            {field("printer", t("دار الطباعة بالعربية", "Arabic Printer"), "text", false, "rtl")}
            {field(
              "printer_en",
              t("دار الطباعة بالإنجليزية", "English Printer"),
              "text",
              false,
              "ltr",
            )}
            <div className="space-y-2">
              <label className="text-sm" htmlFor="note-issue-type">
                {t("نوع الإصدار", "Issue Type")}
              </label>
              <select
                id="note-issue-type"
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={get("issue_type")}
                onChange={(e) => set("issue_type", e.target.value)}
              >
                <option value="">—</option>
                {issueTypeOptions(headlines, get("issue_type"), lang).map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            {field(
              "signatures_ar",
              t("التواقيع بالعربية", "Arabic Signatures"),
              "text",
              false,
              "rtl",
            )}
            {field(
              "signatures_en",
              t("التواقيع بالإنجليزية", "English Signatures"),
              "text",
              false,
              "ltr",
            )}
            <div className="min-w-0 space-y-2 sm:col-span-2 lg:col-span-3">
              <label htmlFor="note-tags" className="text-sm font-medium">
                {t("كلمات مفتاحية للبحث", "Search keywords")}
              </label>
              <Textarea
                id="note-tags"
                dir="auto"
                maxLength={500}
                placeholder={t("مثال: صقر، قلعة، شارقة، United Arab Emirates", "e.g. falcon, fort, Sharjah, الإمارات")}
                value={get("tags")}
                onChange={(e) => set("tags", e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                {t("افصل بين الكلمات بفاصلة. يعتمد عليها بحث الموقع ولا تظهر للزوار كوصف.", "Separate keywords with commas. Site search uses them; visitors do not see them as a description.")}
              </p>
              {keywords.length > 0 && (
                <ul data-testid="keyword-chips" className="flex flex-wrap gap-2">
                  {keywords.map((keyword) => (
                    <li key={keyword} dir="auto" className="rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-xs">
                      {keyword}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-6">
            <label className="relative flex items-center gap-3 overflow-hidden text-sm">
              <Switch dir="ltr" checked={published} onCheckedChange={setPublished} />
              {t("عرض في الموسوعة", "Published")}
            </label>
            <label className="relative flex items-center gap-3 overflow-hidden text-sm">
              <Switch dir="ltr" checked={featured} onCheckedChange={setFeatured} />
              {t("عملة مميزة", "Featured")}
            </label>
          </div>
        </TabsContent>
        <TabsContent value="security" className="space-y-6">
          {[
            ["front_info", t("تفاصيل الوجه الأمامي", "Front Info")],
            ["back_info", t("تفاصيل الوجه الخلفي", "Back Info")],
            ["watermark", t("العلامة المائية وعناصر الأمان", "Watermark & Security")],
          ].map(([key, label]) => (
            <BilingualField
              key={key}
              label={label || ""}
              ar={get(`${key}_ar`)}
              en={get(`${key}_en`)}
              onChange={(lang, text) => set(`${key}_${lang}`, text)}
            />
          ))}
        </TabsContent>
        <TabsContent value="images" className="space-y-8">
          <div className="grid gap-6 sm:grid-cols-2">
            <StudioUpload
              label={t("الوجه الأمامي", "Front Face")}
              value={get("front_face")}
              onChange={(url) => set("front_face", url)}
            />
            <StudioUpload
              label={t("الوجه الخلفي", "Back Face")}
              value={get("back_face")}
              onChange={(url) => set("back_face", url)}
            />
          </div>
          <ExtraImages images={images} onChange={setImages} />
        </TabsContent>
        <TabsContent value="video" className="space-y-4">
          <label className="block text-sm" htmlFor="note-video-provider">
            {t("مزود الفيديو", "Video Provider")}
          </label>
          <select
            id="note-video-provider"
            className="h-10 rounded-md border bg-background px-3"
            value={get("video_provider")}
            onChange={(e) => set("video_provider", e.target.value)}
          >
            <option value="">—</option>
            <option>YouTube</option>
            <option>Vimeo</option>
          </select>
          {field("video_link", t("رابط الفيديو", "Video URL"), "url", false, "ltr")}
          {get("video_link") && !embed && (
            <p className="text-sm text-destructive">
              {t("رابط YouTube أو Vimeo غير صالح", "Invalid YouTube or Vimeo URL")}
            </p>
          )}
          {embed && (
            <iframe
              src={embed}
              title={t("معاينة الفيديو", "Video Preview")}
              className="aspect-video w-full max-w-3xl border"
              allowFullScreen
            />
          )}
        </TabsContent>
        <TabsContent value="article">
          <BilingualField
            label={t("المقال والوصف التاريخي", "Historical Article")}
            rich
            ar={get("description_ar")}
            en={get("description_en")}
            onChange={(lang, text) => set(`description_${lang}`, text)}
          />
        </TabsContent>
        <TabsContent value="seo" className="space-y-6">
          <PdfUpload
            value={get("pdf_specification")}
            onChange={(v) => set("pdf_specification", v)}
          />
          <details className="border-y py-4">
            <summary className="cursor-pointer font-medium">
              {t("إعدادات الظهور والبحث", "Search & Sharing Settings")}
            </summary>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {field(
                "slug",
                t("الرابط المختصر (تلقائي عند تركه فارغاً)", "Slug (automatic when empty)"),
                "text",
                false,
                "ltr",
              )}
              {field("meta_title", t("عنوان محركات البحث", "Search Title"))}
              <div className="space-y-2">
                <label className="text-sm" htmlFor="note-meta-description">
                  {t("وصف محركات البحث", "Search Description")}
                </label>
                <Textarea
                  id="note-meta-description"
                  value={get("meta_description")}
                  onChange={(e) => set("meta_description", e.target.value)}
                />
              </div>
              <StudioUpload
                label={t("صورة المشاركة", "Sharing Image")}
                value={get("meta_img")}
                onChange={(v) => set("meta_img", v)}
              />
            </div>
          </details>
        </TabsContent>
      </Tabs>
      <div className="sticky bottom-0 flex gap-3 border-t bg-background py-4">
        <Button type="submit" disabled={busy}>
          <Save />
          {busy ? t("جارٍ الحفظ…", "Saving…") : t("حفظ العملة", "Save Banknote")}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
          {t("إلغاء", "Cancel")}
        </Button>
      </div>
    </form>
  );
}
