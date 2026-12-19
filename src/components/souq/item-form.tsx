import { useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Save, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { DateInput } from "@/components/ui/date-input";
import { StudioUpload, ExtraImages } from "@/components/qurtapedia/media";
import { noteImages, type Banknote } from "@/lib/qurtapedia";
import { formatIsoToDmy, parseDmyToIso } from "@/lib/date";
import {
  souqSchema,
  type SouqInput,
  type SouqItem,
  type SouqHeadline,
  type SouqGrade,
  type SouqCondition,
  salePrice,
  profitMargin,
  sortHeadlinesByName,
  initialHeadlineId,
} from "@/lib/souq";
import type { Tables } from "@/integrations/supabase/types";
import { splitKeywords } from "@/lib/site-search";
import { saveSouqItem } from "@/lib/souq.functions";
import { useLang } from "@/lib/i18n";
import { ConditionIcon } from "./condition-icon";
import { GradeSelect } from "./grade-select";
import { BanknoteSelect } from "./banknote-select";
export function ItemForm({
  item,
  notes,
  headlines,
  grades,
  conditions,
  details,
  onSaved,
  onCancel,
}: {
  item: SouqItem | null;
  notes: Banknote[];
  headlines: SouqHeadline[];
  grades: SouqGrade[];
  conditions: SouqCondition[];
  details: Tables<"souq_private"> | undefined;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const { t, pick, lang } = useLang();
  const save = useServerFn(saveSouqItem);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [value, setValue] = useState<SouqInput>(() => ({
    ...(item ? { id: item.id } : {}),
    qurtapedia_id: item?.qurtapedia_id ?? 0,
    order_code: item?.order_code ?? `SQ-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    headline_id: initialHeadlineId(item?.headline_id, headlines),
    grade_id: item?.grade_id ?? null,
    condition_ids: item?.condition_ids ?? [],
    prefix: item?.prefix ?? "",
    serial: item?.serial ?? "",
    serial_color: item?.serial_color ?? "default",
    front_face: item?.front_face ?? "",
    back_face: item?.back_face ?? "",
    additional_images: noteImages(item?.additional_images),
    description_ar: item?.description_ar ?? "",
    description_en: item?.description_en ?? "",
    unit_price: item?.unit_price ?? 0,
    purchase_price: details?.purchase_price ?? null,
    purchase_date: details?.purchase_date ?? null,
    buyer_member_id: details?.buyer_member_id ?? "",
    discount: item?.discount ?? 0,
    discount_type: item?.discount_type === "amount" ? "amount" : "percent",
    discount_start: item?.discount_start ?? null,
    discount_end: item?.discount_end ?? null,
    stock: item?.stock ?? 1,
    sold: item?.sold ?? false,
    published: item?.published ?? false,
    featured: item?.featured ?? false,
    is_demo: item?.is_demo ?? false,
  }));
  const [start, setStart] = useState(formatIsoToDmy(item?.discount_start)),
    [end, setEnd] = useState(formatIsoToDmy(item?.discount_end)),
    [bought, setBought] = useState(formatIsoToDmy(details?.purchase_date));
  function change<K extends keyof SouqInput>(key: K, v: SouqInput[K]) {
    setValue((s) => ({ ...s, [key]: v }));
  }
  const field = (label: string, child: ReactNode) => (
    <label className="block min-w-0 space-y-2">
      <span className="block text-sm font-medium">{label}</span>
      {child}
    </label>
  );
  const selected = notes.find((n) => n.id === value.qurtapedia_id);
  const amount = (n: number) =>
    new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(n);
  const money = (n: number) => `${amount(n)} ${t("د.إ", "AED")}`;
  const finalPrice = salePrice({
    unit_price: value.unit_price,
    discount: value.discount,
    discount_type: value.discount_type,
    discount_start: null,
    discount_end: null,
  });
  const margin = profitMargin(finalPrice, value.purchase_price);
  const keywords = splitKeywords(value.description_ar);
  async function submit() {
    setError("");
    if (
      (start && !parseDmyToIso(start)) ||
      (end && !parseDmyToIso(end)) ||
      (bought && !parseDmyToIso(bought))
    ) {
      setError(t("أدخل التاريخ بصيغة dd/mm/yyyy", "Enter dates as dd/mm/yyyy"));
      return;
    }
    const result = souqSchema.safeParse({
      ...value,
      discount_start: start ? parseDmyToIso(start) : null,
      discount_end: end ? parseDmyToIso(end) : null,
      purchase_date: bought ? parseDmyToIso(bought) : null,
    });
    if (!result.success) {
      setError(result.error.issues.map((i) => i.message).join(" · "));
      return;
    }
    setBusy(true);
    try {
      await save({ data: result.data });
      toast.success(t("تم حفظ القطعة", "Item saved"));
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("تعذر الحفظ", "Save failed"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      className="space-y-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">
          {item
            ? t("تعديل قطعة السوق", "Edit market item")
            : t("إضافة قطعة للسوق", "Add market item")}
        </h1>
        <Button type="button" variant="outline" onClick={onCancel}>
          <ArrowRight />
          {t("رجوع", "Back")}
        </Button>
      </div>
      {error && (
        <p
          role="alert"
          className="border-s-4 border-destructive bg-destructive/10 p-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      <section className="grid gap-5 border-b pb-7 md:grid-cols-2">
        {field(
          t("العملة من الموسوعة", "Encyclopedia banknote"),
          <BanknoteSelect
            notes={notes}
            value={value.qurtapedia_id}
            onChange={(id) => {
              const n = notes.find((n) => n.id === id);
              if (n)
                setValue((v) => ({
                  ...v,
                  qurtapedia_id: n.id,
                  front_face: n.front_face ?? "",
                  back_face: n.back_face ?? "",
                }));
            }}
          />,
        )}
        {field(
          t("رمز قطعة السوق", "Market item code"),
          <Input
            required
            aria-label={t("رمز قطعة السوق", "Market item code")}
            dir="ltr"
            value={value.order_code}
            onChange={(e) => change("order_code", e.target.value)}
          />,
        )}
        {selected && (
          <p className="text-sm text-muted-foreground md:col-span-2">
            Pick {selected.pick_id} · {selected.year_released} · {selected.denomination}{" "}
            {pick(selected.unit_ar, selected.unit_en)}
            {!selected.published && (
              <span className="ms-3 text-destructive">
                {t(
                  "العملة في الموسوعة غير منشورة؛ لن تظهر القطعة للزوار",
                  "Encyclopedia banknote is unpublished; item will not be public",
                )}
              </span>
            )}
          </p>
        )}
        {field(
          t("عنوان البطاقة", "Card headline"),
          <select
            className="filter-control w-full"
            aria-label={t("عنوان البطاقة", "Card headline")}
            value={value.headline_id ?? ""}
            onChange={(e) => change("headline_id", e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">—</option>
            {sortHeadlinesByName(headlines, lang).map((h) => (
              <option key={h.id} value={h.id}>
                {pick(h.name_ar, h.name_en)}
              </option>
            ))}
          </select>,
        )}
        {field(
          t("درجة الكفاءة", "Grade"),
          <GradeSelect
            grades={grades}
            value={value.grade_id}
            onChange={(id) => change("grade_id", id)}
            ariaLabel={t("درجة الكفاءة", "Grade")}
            placeholder="—"
          />,
        )}
        {field(
          t("البادئة", "Prefix"),
          <Input
            aria-label={t("البادئة", "Prefix")}
            dir="ltr"
            style={{ unicodeBidi: "bidi-override" }}
            maxLength={100}
            value={value.prefix ?? ""}
            onChange={(e) => change("prefix", e.target.value)}
          />,
        )}
        {field(
          t("الرقم التسلسلي", "Serial number"),
          <Input
            aria-label={t("الرقم التسلسلي", "Serial number")}
            dir="ltr"
            value={value.serial}
            onChange={(e) => change("serial", e.target.value)}
          />,
        )}
        {field(
          t("لون الرقم التسلسلي", "Serial color"),
          <div className="flex flex-wrap items-center gap-3">
            {(["default", "red", "blue", "green", "gold"] as const).map((color, i) => (
              <Button
                key={color}
                type="button"
                size="icon"
                variant={value.serial_color === color ? "secondary" : "outline"}
                title={
                  [
                    t("أسود", "Black"),
                    t("أحمر", "Red"),
                    t("أزرق", "Blue"),
                    t("أخضر", "Green"),
                    t("ذهبي", "Gold"),
                  ][i]
                }
                aria-label={`serial-${color}`}
                aria-pressed={value.serial_color === color}
                onClick={() => change("serial_color", color)}
              >
                <span className={`serial-${color} text-xl`}>●</span>
              </Button>
            ))}
            <input
              type="color"
              className="size-10 cursor-pointer rounded-md border"
              aria-label={t("لون مخصص للرقم التسلسلي", "Custom serial color")}
              title={t("لون مخصص", "Custom color")}
              value={/^#[0-9a-fA-F]{6}$/.test(value.serial_color) ? value.serial_color : "#000000"}
              onChange={(e) => change("serial_color", e.target.value)}
            />
          </div>,
        )}
        <fieldset className="md:col-span-2">
          <legend className="mb-3 flex w-full flex-wrap items-center justify-between gap-2 text-sm font-medium">
            <span>{t("رموز حالة العملة", "Condition tags")}</span>
            <span
              data-testid="condition-count"
              className="rounded-full bg-muted px-3 py-1 text-xs font-normal text-muted-foreground"
            >
              {t(
                `تم تحديد ${value.condition_ids.length} من ${conditions.length}`,
                `${value.condition_ids.length} of ${conditions.length} selected`,
              )}
            </span>
          </legend>
          <div
            data-testid="condition-grid"
            className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4"
          >
            {conditions.map((c) => (
              <label
                key={c.id}
                className="grid min-h-16 cursor-pointer grid-cols-[auto_auto_minmax(0,1fr)] items-center gap-3 rounded-lg border bg-card px-3 py-2 text-sm transition-colors hover:bg-muted/60 has-[:checked]:border-gold has-[:checked]:bg-gold/10 has-[:checked]:font-semibold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
              >
                <input
                  type="checkbox"
                  className="size-4 shrink-0 cursor-pointer accent-gold"
                  checked={value.condition_ids.includes(c.id)}
                  onChange={(e) =>
                    change(
                      "condition_ids",
                      e.target.checked
                        ? [...value.condition_ids, c.id]
                        : value.condition_ids.filter((id) => id !== c.id),
                    )
                  }
                />
                <ConditionIcon icon={c.icon} className="size-10 shrink-0" />
                <span className="min-w-0 leading-snug">{pick(c.name_ar, c.name_en)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </section>
      <section className="grid gap-5 border-b pb-7 md:grid-cols-2">
        <StudioUpload
          label={t("الوجه الأمامي للقطعة", "Item front image")}
          value={value.front_face}
          onChange={(url) => change("front_face", url)}
        />
        <StudioUpload
          label={t("الوجه الخلفي للقطعة", "Item back image")}
          value={value.back_face}
          onChange={(url) => change("back_face", url)}
        />
        <div className="md:col-span-2">
          <ExtraImages
            images={value.additional_images}
            onChange={(v) => change("additional_images", v)}
          />
        </div>
      </section>
      <section
        data-testid="finance-card"
        aria-label={t("البيانات المالية والبيع", "Pricing and sale details")}
        className="rounded-xl border border-finance-border bg-finance p-5"
      >
        <h2 className="mb-4 text-sm font-bold text-finance-ink">
          {t("البيانات المالية والبيع", "Pricing and sale details")}
        </h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 [&_input]:bg-card">
          {field(
            t("سعر البيع بالدرهم", "Sale price in AED"),
            <Input
              required
              type="number"
              min="0"
              step="0.01"
              className="bg-card"
              aria-label={t("سعر البيع بالدرهم", "Sale price in AED")}
              value={value.unit_price}
              onChange={(e) => change("unit_price", Number(e.target.value))}
            />,
          )}
          {field(
            t("سعر الشراء — خاص بالمسؤول", "Purchase cost — admin only"),
            <Input
              type="number"
              min="0"
              step="0.01"
              className="bg-card"
              aria-label={t("سعر الشراء", "Purchase cost")}
              value={value.purchase_price ?? ""}
              onChange={(e) =>
                change("purchase_price", e.target.value ? Number(e.target.value) : null)
              }
            />,
          )}
          {field(
            t("تاريخ الشراء", "Purchase date"),
            <DateInput
              ariaLabel={t("تاريخ الشراء", "Purchase date")}
              value={bought}
              onChange={setBought}
            />,
          )}
          {field(
            t("رقم عضوية المشتري", "Buyer membership no."),
            <Input
              dir="ltr"
              maxLength={50}
              className="bg-card"
              aria-label={t("رقم عضوية المشتري", "Buyer membership no.")}
              title={t(
                "اكتب رقم عضوية مسجّل (مثل 9715001) مع تحديد «تم البيع» لتُحتسب القطعة في مشتريات العضو ونقاطه.",
                "Enter a registered membership number (e.g. 9715001) and mark the item sold to credit the member's purchases and points.",
              )}
              value={value.buyer_member_id}
              onChange={(e) => change("buyer_member_id", e.target.value)}
            />,
          )}
        </div>
        {margin && (
          <p data-testid="profit-margin" className={`mt-4 text-sm font-semibold ${margin.amount < 0 ? "text-destructive" : "text-finance-ink"}`}>
            {margin.amount >= 0
              ? t("هامش الربح المتوقع", "Expected margin")
              : t("خسارة متوقعة", "Expected loss")}
            : {money(Math.abs(margin.amount))}
            {margin.percent !== null && ` (${Math.abs(margin.percent).toFixed(1)}%)`}
          </p>
        )}
      </section>
      <section
        data-testid="discount-card"
        aria-label={t("الخصم", "Discount")}
        className="rounded-xl border border-discount-border bg-discount p-5"
      >
        <h2 className="mb-4 text-sm font-bold text-discount-ink">{t("الخصم", "Discount")}</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 [&_input]:bg-card">
          {field(
            t("الخصم", "Discount"),
            <Input
              type="number"
              min="0"
              step="0.01"
              className="bg-card"
              aria-label={t("الخصم", "Discount")}
              value={value.discount}
              onChange={(e) => change("discount", Number(e.target.value))}
            />,
          )}
          {field(
            t("نوع الخصم", "Discount type"),
            <select
              className="filter-control w-full"
              aria-label={t("نوع الخصم", "Discount type")}
              value={value.discount_type}
              onChange={(e) =>
                change("discount_type", e.target.value === "amount" ? "amount" : "percent")
              }
            >
              <option value="percent">%</option>
              <option value="amount">AED</option>
            </select>,
          )}
          {field(
            t("بداية الخصم", "Discount starts"),
            <DateInput
              ariaLabel={t("بداية الخصم", "Discount starts")}
              value={start}
              onChange={setStart}
            />,
          )}
          {field(
            t("نهاية الخصم", "Discount ends"),
            <DateInput
              ariaLabel={t("نهاية الخصم", "Discount ends")}
              value={end}
              onChange={setEnd}
            />,
          )}
        </div>
        {value.discount > 0 && (
          <p data-testid="final-price" className="mt-4 text-sm font-semibold text-discount-ink">
            {t("سعر البيع النهائي للزبون", "Final customer price")}: {money(finalPrice)}{" "}
            <span className="font-normal">
              ({t("وفّر", "saves")} {money(Math.max(0, value.unit_price - finalPrice))})
            </span>
          </p>
        )}
      </section>
      <section className="grid gap-5 border-b pb-7 md:grid-cols-2">
        {field(
          t("المخزون", "Stock"),
          <Input
            type="number"
            min="0"
            required
            aria-label={t("المخزون", "Stock")}
            value={value.stock}
            onChange={(e) => change("stock", Number(e.target.value))}
          />,
        )}
        <div className="hidden md:block" />
        <div className="min-w-0 space-y-2">
          {field(
            t("كلمات مفتاحية للبحث", "Search keywords"),
            <Textarea
              aria-label={t("كلمات مفتاحية للبحث", "Search keywords")}
              dir="auto"
              placeholder={t(
                "مثال: صقر، قلعة، شارقة، United Arab Emirates",
                "e.g. falcon, fort, Sharjah, الإمارات",
              )}
              value={value.description_ar}
              onChange={(e) => change("description_ar", e.target.value)}
            />,
          )}
          <p className="text-xs text-muted-foreground">
            {t(
              "افصل بين الكلمات بفاصلة. يعتمد عليها بحث الموقع ولا تظهر للزوار كوصف.",
              "Separate keywords with commas. Site search uses them; visitors do not see them as a description.",
            )}
          </p>
          {keywords.length > 0 && (
            <ul data-testid="keyword-chips" className="flex flex-wrap gap-2">
              {keywords.map((k) => (
                <li key={k} className="rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-xs">
                  {k}
                </li>
              ))}
            </ul>
          )}
        </div>
        {field(
          t("وصف القطعة بالإنجليزية", "English item description"),
          <Textarea
            aria-label={t("وصف القطعة بالإنجليزية", "English item description")}
            dir="ltr"
            value={value.description_en}
            onChange={(e) => change("description_en", e.target.value)}
          />,
        )}
      </section>
      <div className="flex flex-wrap gap-6">
        {(["published", "sold", "featured", "is_demo"] as const).map((k, i) => (
          <label key={k} className="flex items-center gap-2 text-sm">
            <Switch checked={value[k]} onCheckedChange={(v) => change(k, v)} />
            {
              [
                t("منشورة", "Published"),
                t("تم البيع", "Sold"),
                t("مميزة", "Featured"),
                t("نموذج عرض غير قابل للشراء", "Display sample, not for sale"),
              ][i]
            }
          </label>
        ))}
      </div>
      <Button type="submit" disabled={busy}>
        <Save />
        {busy ? t("جارٍ الحفظ…", "Saving…") : t("حفظ القطعة", "Save item")}
      </Button>
    </form>
  );
}
