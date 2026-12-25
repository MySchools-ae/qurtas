import { useState } from "react";
import { getRouteApi } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Eye,
  Save,
  Languages,
  Mail,
  FileText,
  RotateCcw,
  ShieldCheck,
  LockKeyhole,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Shell } from "@/components/geography/shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useLang } from "@/lib/i18n";
import { adminPoliciesOptions } from "@/lib/site-policies.queries";
import { siteMediaOptions } from "@/lib/site-media.queries";
import {
  policyChanged,
  policyDate,
  policyTranslationInput,
  type SitePolicy,
} from "@/lib/site-policies";
import { saveSitePolicy, translateSitePolicy } from "@/lib/site-policies.functions";
import { PolicyEditor } from "./policy-editor";
import { PolicyContent } from "./policy-content";
import { MediaTabs } from "./media-tabs";

const route = getRouteApi("/_authenticated/media-library");
const icons = { terms: FileText, returns: RotateCcw, support: ShieldCheck, privacy: LockKeyhole };
export function PoliciesManager() {
  const { t } = useLang();
  const { data } = useSuspenseQuery(adminPoliciesOptions);
  const media = useSuspenseQuery(siteMediaOptions).data;
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const selected = data.policies.find((policy) => policy.slug === (search.policy ?? "terms"));
  return (
    <Shell active="media">
      <h1 className="mb-6 text-3xl font-bold">
        {t("مكتبة الوسائط والهوية", "Media & Assets Manager")}
      </h1>
      <MediaTabs tab="policies" />
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gold">{t("سياسات الموقع", "Site policies")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {t(
            "حرّر السياسات باللغتين، وراجع المعاينة قبل حفظها للزوار. لا يرسل الحفظ أي بريد.",
            "Edit both languages and preview before saving for visitors. Saving never sends an email.",
          )}
        </p>
      </div>
      <div
        className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4"
        role="group"
        aria-label={t("اختيار السياسة", "Choose policy")}
      >
        {[...data.policies]
          .sort(
            (a, b) =>
              ["terms", "returns", "support", "privacy"].indexOf(a.slug) -
              ["terms", "returns", "support", "privacy"].indexOf(b.slug),
          )
          .map((policy) => {
            const Icon = icons[policy.slug as keyof typeof icons] ?? FileText;
            return (
              <Button
                key={policy.slug}
                variant="outline"
                className={`h-auto min-h-20 whitespace-normal gap-3 rounded-xl ${selected?.slug === policy.slug ? "border-gold bg-gold/10" : ""}`}
                aria-pressed={selected?.slug === policy.slug}
                onClick={() =>
                  void navigate({
                    to: ".",
                    search: { tab: "policies", policy: policy.slug },
                    resetScroll: false,
                  })
                }
              >
                <Icon className="size-5 shrink-0 text-gold" />
                {t(policy.title_ar, policy.title_en)}
              </Button>
            );
          })}
      </div>
      {selected && (
        <PolicyForm
          key={selected.slug}
          saved={selected}
          media={media}
          recipients={data.recipients}
        />
      )}
    </Shell>
  );
}
function PolicyForm({
  saved,
  media,
  recipients,
}: {
  saved: SitePolicy;
  media: import("@/lib/site-media").SiteMedia[];
  recipients: { ar: number; en: number };
}) {
  const { t, dir } = useLang();
  const cache = useQueryClient();
  const [draft, setDraft] = useState(saved);
  const [preview, setPreview] = useState<"ar" | "en" | null>(null);
  const [notice, setNotice] = useState(false);
  const [summaryAr, setSummaryAr] = useState("");
  const [summaryEn, setSummaryEn] = useState("");
  const [noticeLang, setNoticeLang] = useState<"ar" | "en">("ar");
  const save = useServerFn(saveSitePolicy);
  const translate = useServerFn(translateSitePolicy);
  const changed = policyChanged(draft, saved);
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: async (policy) => {
      setDraft(policy);
      await cache.invalidateQueries({ queryKey: adminPoliciesOptions.queryKey });
      await cache.invalidateQueries({ queryKey: ["site-policy", policy.slug] });
      toast.success(t("تم حفظ السياسة وتحديث صفحة الزائر", "Policy saved for visitors"));
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : t("تعذر الحفظ", "Save failed")),
  });
  const translation = useMutation({
    mutationFn: translate,
    onSuccess: (result, variables) => {
      if (
        !variables ||
        !variables.data ||
        typeof variables.data !== "object" ||
        !("target" in variables.data)
      )
        return;
      const target = variables.data.target;
      const document = new DOMParser().parseFromString(result.text, "text/html");
      const title = document.body.children[0];
      const introduction = document.body.children[1];
      if (title?.tagName !== "H2" || introduction?.tagName !== "P") {
        toast.error(
          t(
            "تعذرت قراءة الترجمة؛ بقي النص الأصلي محفوظاً",
            "Could not read translation; original text preserved",
          ),
        );
        return;
      }
      const translatedTitle = title.textContent ?? "";
      const translatedIntro = introduction.textContent ?? "";
      title.remove();
      introduction.remove();
      setDraft((current) => ({
        ...current,
        [target === "ar" ? "title_ar" : "title_en"]: translatedTitle,
        [target === "ar" ? "description_ar" : "description_en"]: translatedIntro,
        [target === "ar" ? "body_ar" : "body_en"]: document.body.innerHTML,
      }));
      toast.success(
        t("تمت الترجمة؛ راجعها وعدّلها قبل الحفظ", "Translated; review and edit before saving"),
      );
    },
    onError: (error) =>
      toast.error(
        error instanceof Error ? error.message : t("تعذرت الترجمة", "Translation failed"),
      ),
  });
  function translateTo(target: "ar" | "en") {
    const destination = target === "ar" ? draft.body_ar : draft.body_en;
    if (
      destination.trim() &&
      !window.confirm(
        t(
          "استبدال محتوى اللغة الأخرى بالترجمة؟",
          "Replace the other language with this translation?",
        ),
      )
    )
      return;
    translation.mutate({ data: { text: policyTranslationInput(draft, target), target } });
  }
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
        <p className="text-sm text-muted-foreground">
          {t("آخر تحديث", "Last updated")}: <bdi>{policyDate(saved.updated_at)}</bdi> ·{" "}
          {t("النسخة", "Revision")} {saved.revision}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setPreview("ar")}>
            <Eye className="size-4" />
            {t("معاينة الصفحة", "Page preview")}
          </Button>
          <Button
            disabled={!changed || mutation.isPending || translation.isPending}
            onClick={() =>
              mutation.mutate({
                data: { ...draft, slug: draft.slug as "terms" | "returns" | "support" | "privacy" },
              })
            }
          >
            {mutation.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Save className="size-4" />
            )}
            {t("حفظ السياسة للزوار", "Save policy for visitors")}
          </Button>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        {t(
          "حدد الكلمات أو الجملة أولاً لتغيير حجمها ولونها وسماكتها. انقر الصورة لضبط حجمها ومحاذاتها.",
          "Select words or a sentence to change size, colour and weight. Select an image to adjust size and alignment.",
        )}
      </p>
      <div className="grid min-w-0 gap-6 2xl:grid-cols-2">
        {(["ar", "en"] as const).map((lang) => (
          <section
            key={lang}
            className="min-w-0 space-y-3"
            dir={lang === "ar" ? "rtl" : "ltr"}
            aria-label={lang === "ar" ? "السياسة العربية" : "English policy"}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold">{lang === "ar" ? "العربية" : "English"}</h3>
              <Button
                variant="outline"
                size="sm"
                disabled={
                  translation.isPending ||
                  mutation.isPending ||
                  !(lang === "ar" ? draft.body_ar : draft.body_en).trim()
                }
                onClick={() => translateTo(lang === "ar" ? "en" : "ar")}
              >
                {translation.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Languages className="size-4" />
                )}
                {t("ترجمة ذكية", "Smart translation")} {lang === "ar" ? "→ EN" : "→ AR"}
              </Button>
            </div>
            <label className="block space-y-1 text-sm">
              <span>
                {t("عنوان السياسة", "Policy title")} · {lang.toUpperCase()}
              </span>
              <Input
                value={lang === "ar" ? draft.title_ar : draft.title_en}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    [lang === "ar" ? "title_ar" : "title_en"]: event.target.value,
                  }))
                }
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span>
                {t("مقدمة قصيرة", "Short introduction")} · {lang.toUpperCase()}
              </span>
              <Textarea
                className="min-h-20"
                value={lang === "ar" ? draft.description_ar : draft.description_en}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    [lang === "ar" ? "description_ar" : "description_en"]: event.target.value,
                  }))
                }
              />
            </label>
            <PolicyEditor
              label={lang === "ar" ? "محتوى السياسة العربية" : "English policy content"}
              dir={lang === "ar" ? "rtl" : "ltr"}
              value={lang === "ar" ? draft.body_ar : draft.body_en}
              onChange={(html) =>
                setDraft((current) => ({
                  ...current,
                  [lang === "ar" ? "body_ar" : "body_en"]: html,
                }))
              }
              media={media}
            />
          </section>
        ))}
      </div>
      <section className="rounded-xl border border-gold/30 bg-gold/5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-bold">
              {t("إشعار الأعضاء بتحديث السياسة", "Notify members of policy changes")}
            </h3>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              {t(
                "جهّز ملخص التغيير وعاين البريد بالعربية والإنجليزية. الإرسال غير متاح حتى إعداد نطاق البريد؛ الحفظ لا يرسل إشعارات.",
                "Prepare a change summary and preview both languages. Sending is unavailable until an email domain is configured; saving sends no notices.",
              )}
            </p>
          </div>
          <Button variant="outline" onClick={() => setNotice(true)}>
            <Mail className="size-4" />
            {t("إعداد ومعاينة الإشعار", "Prepare & preview notice")}
          </Button>
        </div>
      </section>
      <Dialog
        open={preview !== null}
        onOpenChange={(open) => {
          if (!open) setPreview(null);
        }}
      >
        <DialogContent
          className="max-h-[90dvh] max-w-4xl overflow-y-auto"
          dir={preview === "ar" ? "rtl" : "ltr"}
        >
          <DialogHeader>
            <DialogTitle>{t("معاينة الصفحة قبل الحفظ", "Preview before saving")}</DialogTitle>
          </DialogHeader>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setPreview("ar")}>
              العربية
            </Button>
            <Button variant="outline" onClick={() => setPreview("en")}>
              English
            </Button>
          </div>
          <article className="info-paper">
            <h1 className="text-3xl font-bold">
              {preview === "ar" ? draft.title_ar : draft.title_en}
            </h1>
            <p className="my-4 border-b pb-4">
              {preview === "ar" ? draft.description_ar : draft.description_en}
            </p>
            <PolicyContent html={preview === "ar" ? draft.body_ar : draft.body_en} />
          </article>
        </DialogContent>
      </Dialog>
      <Dialog open={notice} onOpenChange={setNotice}>
        <DialogContent dir={dir} className="max-h-[90dvh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {t("معاينة إشعار تغيير السياسة", "Policy change notice preview")}
            </DialogTitle>
            <DialogDescription>
              {t("عدد الأعضاء المعتمدين النشطين", "Active approved members")}:{" "}
              {recipients.ar + recipients.en} · {t("العربية", "Arabic")}: {recipients.ar} · English:{" "}
              {recipients.en}
            </DialogDescription>
          </DialogHeader>
          {changed && (
            <p className="text-sm text-destructive">
              {t(
                "احفظ التغييرات قبل إرسال أي إشعار مستقبلاً.",
                "Save changes before sending a notice.",
              )}
            </p>
          )}
          <label className="space-y-2 text-sm">
            {t("ملخص التغيير بالعربية", "Arabic change summary")}
            <Textarea
              dir="rtl"
              maxLength={2000}
              value={summaryAr}
              onChange={(event) => setSummaryAr(event.target.value)}
            />
          </label>
          <label className="space-y-2 text-sm">
            {t("ملخص التغيير بالإنجليزية", "English change summary")}
            <Textarea
              dir="ltr"
              maxLength={2000}
              value={summaryEn}
              onChange={(event) => setSummaryEn(event.target.value)}
            />
          </label>
          <div className="flex gap-2">
            <Button
              variant={noticeLang === "ar" ? "secondary" : "outline"}
              onClick={() => setNoticeLang("ar")}
            >
              العربية
            </Button>
            <Button
              variant={noticeLang === "en" ? "secondary" : "outline"}
              onClick={() => setNoticeLang("en")}
            >
              English
            </Button>
          </div>
          <article
            dir={noticeLang === "ar" ? "rtl" : "ltr"}
            className="rounded-xl border bg-card p-6"
          >
            <p className="mb-4 text-xl font-bold text-gold">
              {noticeLang === "ar" ? "قرطاس" : "Qurtas"}
            </p>
            <h3 className="font-bold">
              {noticeLang === "ar" ? `تحديث ${saved.title_ar}` : `${saved.title_en} updated`}
            </h3>
            <p className="my-4 whitespace-pre-wrap leading-7">
              {(noticeLang === "ar" ? summaryAr : summaryEn) ||
                (noticeLang === "ar"
                  ? "اكتب ملخص التغيير لمعاينة نص الإشعار هنا."
                  : "Write the change summary to preview the notice here.")}
            </p>
            <p className="text-sm text-muted-foreground">
              {noticeLang === "ar" ? "آخر تحديث" : "Last updated"}: {policyDate(saved.updated_at)}
            </p>
            <a
              className="mt-4 inline-block rounded-lg bg-gold px-4 py-2 text-primary-foreground"
              href={`/policies/${saved.slug}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {noticeLang === "ar" ? "اقرأ السياسة المحدثة" : "Read the updated policy"}
            </a>
          </article>
          <p className="text-sm text-muted-foreground">
            {t(
              "يلزم إعداد نطاق بريد تملكه لتفعيل إرسال الإشعار للأعضاء حسب لغتهم. لا يُرسل أي بريد من هذه المعاينة.",
              "Configure your own email domain to enable member notices in their preferred language. This preview sends no email.",
            )}
          </p>
          <Button disabled>
            <Mail className="size-4" />
            {t(
              "الإرسال غير متاح — نطاق البريد غير معدّ",
              "Sending unavailable — email domain not configured",
            )}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
