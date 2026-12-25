import { useState } from "react";
import { getRouteApi, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Award,
  ExternalLink,
  Eye,
  Gift,
  Languages,
  Loader2,
  Save,
  Trash2,
  TrendingUp,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import { Shell } from "@/components/geography/shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLang } from "@/lib/i18n";
import { hasDisplayContent } from "@/lib/display-content";
import { siteMediaOptions } from "@/lib/site-media.queries";
import type { SiteMedia } from "@/lib/site-media";
import { adminGuidesOptions } from "@/lib/site-guides.queries";
import { guideBlock, guideChanged, type GuideSlug, type SiteGuide } from "@/lib/site-guides";
import { saveSiteGuide } from "@/lib/site-guides.functions";
import { translateSitePolicy } from "@/lib/site-policies.functions";
import { policyDate } from "@/lib/site-policies";
import { PolicyEditor } from "@/components/policies/policy-editor";
import { PolicyContent } from "@/components/policies/policy-content";
import { MediaTabs } from "@/components/policies/media-tabs";

const route = getRouteApi("/_authenticated/media-library");
const ORDER: GuideSlug[] = ["membership", "rewards"];
const icons = { membership: TrendingUp, rewards: Award };
type Block = "example" | "notice";

export function GuidesManager() {
  const { t } = useLang();
  const { data: guides } = useSuspenseQuery(adminGuidesOptions);
  const media = useSuspenseQuery(siteMediaOptions).data;
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const selected = guides.find((guide) => guide.slug === (search.guide ?? "membership"));
  return (
    <Shell active="media">
      <h1 className="mb-6 text-3xl font-bold">
        {t("مكتبة الوسائط والهوية", "Media & Assets Manager")}
      </h1>
      <MediaTabs tab="guides" />
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gold">
          {t("أدلة العضوية والمكافآت", "Membership & rewards guides")}
        </h2>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          {t(
            "حرّر عنوان كل صفحة ومقدمتها ومثالها وتنويهها باللغتين. الجدول المعروض للزوار يُقرأ مباشرة من تبويب «المستويات» في العضويات، فأي تعديل هناك يظهر في الصفحتين تلقائياً.",
            "Edit each page's title, introduction, example and notice in both languages. The table visitors see is read directly from the Tiers tab in Memberships, so changes there appear on both pages automatically.",
          )}{" "}
          <Link to="/memberships-admin" className="font-semibold text-gold underline">
            {t("فتح العضويات", "Open Memberships")}
          </Link>
        </p>
      </div>
      <div
        className="mb-6 grid gap-3 sm:grid-cols-2"
        role="group"
        aria-label={t("اختيار الصفحة", "Choose page")}
      >
        {ORDER.map((slug) => {
          const guide = guides.find((item) => item.slug === slug);
          if (!guide) return null;
          const Icon = icons[slug];
          return (
            <Button
              key={slug}
              variant="outline"
              className={`h-auto min-h-16 whitespace-normal gap-3 rounded-xl ${selected?.slug === slug ? "border-gold bg-gold/10" : ""}`}
              aria-pressed={selected?.slug === slug}
              onClick={() =>
                void navigate({ to: ".", search: { tab: "guides", guide: slug }, resetScroll: false })
              }
            >
              <Icon className="size-5 shrink-0 text-gold" />
              {t(guide.title_ar, guide.title_en)}
            </Button>
          );
        })}
      </div>
      {selected && <GuideForm key={selected.slug} saved={selected} media={media} />}
    </Shell>
  );
}

function GuideForm({ saved, media }: { saved: SiteGuide; media: SiteMedia[] }) {
  const { t } = useLang();
  const cache = useQueryClient();
  const slug: GuideSlug = saved.slug === "rewards" ? "rewards" : "membership";
  const [draft, setDraft] = useState(saved);
  const [preview, setPreview] = useState<"ar" | "en" | null>(null);
  // Remounts the rich editors when their content is replaced from outside (translation, clearing, undo).
  const [version, setVersion] = useState(0);
  const save = useServerFn(saveSiteGuide);
  const translate = useServerFn(translateSitePolicy);
  const changed = guideChanged(draft, saved);
  const patch = (values: Partial<SiteGuide>) => setDraft((current) => ({ ...current, ...values }));
  const replace = (values: Partial<SiteGuide>) => {
    patch(values);
    setVersion((current) => current + 1);
  };
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: async (guide) => {
      setDraft(guide);
      setVersion((current) => current + 1);
      await cache.invalidateQueries({ queryKey: adminGuidesOptions.queryKey });
      await cache.invalidateQueries({ queryKey: ["site-guide", guide.slug] });
      toast.success(t("تم الحفظ وتحديث صفحة الزائر", "Saved and updated for visitors"));
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : t("تعذر الحفظ", "Save failed")),
  });
  const translation = useMutation({
    mutationFn: async (target: "ar" | "en") => {
      const from = target === "ar" ? "en" : "ar";
      const escape = (value: string) =>
        value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
      const run = async (text: string) =>
        hasDisplayContent(text) ? (await translate({ data: { text, target } })).text : "";
      const [header, example, notice] = await Promise.all([
        run(`<h2>${escape(draft[`title_${from}`])}</h2><p>${escape(draft[`description_${from}`])}</p>`),
        run(draft[`example_${from}`]),
        run(draft[`notice_${from}`]),
      ]);
      const parsed = new DOMParser().parseFromString(header, "text/html");
      const title = parsed.body.querySelector("h2")?.textContent?.trim() ?? "";
      const introduction = parsed.body.querySelector("p")?.textContent?.trim() ?? "";
      return { target, title, introduction, example, notice };
    },
    onSuccess: ({ target, title, introduction, example, notice }) => {
      replace({
        [`title_${target}`]: title || draft[`title_${target}`],
        [`description_${target}`]: introduction,
        [`example_${target}`]: example,
        [`notice_${target}`]: notice,
      });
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
    const filled =
      hasDisplayContent(draft[`example_${target}`]) || hasDisplayContent(draft[`notice_${target}`]);
    if (
      filled &&
      !window.confirm(
        t(
          "استبدال محتوى اللغة الأخرى بالترجمة؟",
          "Replace the other language with this translation?",
        ),
      )
    )
      return;
    translation.mutate(target);
  }
  function clear(block: Block) {
    if (
      !window.confirm(
        block === "example"
          ? t(
              "حذف نص المثال بالعربية والإنجليزية؟ يُطبَّق الحذف للزوار بعد الحفظ.",
              "Delete the example text in Arabic and English? It applies to visitors after saving.",
            )
          : t(
              "حذف نص التنويه بالعربية والإنجليزية؟ يُطبَّق الحذف للزوار بعد الحفظ.",
              "Delete the notice text in Arabic and English? It applies to visitors after saving.",
            ),
      )
    )
      return;
    replace({ [`${block}_ar`]: "", [`${block}_en`]: "" });
  }
  const busy = mutation.isPending || translation.isPending;
  const blocks: { key: Block; title: string; hint: string }[] = [
    {
      key: "example",
      title: t("المثال التوضيحي", "Worked example"),
      hint:
        slug === "rewards"
          ? t(
              "يشرح للزائر كيف تُحتسب النقاط وتُستبدل؛ يظهر بعد الجدول والحاسبة.",
              "Explains how points are earned and redeemed; shown after the table and calculator.",
            )
          : t(
              "يشرح للزائر طريقة الترقية؛ يظهر بعد الجدول.",
              "Explains how upgrading works; shown after the table.",
            ),
    },
    {
      key: "notice",
      title:
        slug === "rewards"
          ? t("تنويه القسائم الشرائية", "Shopping vouchers notice")
          : t("تنويه نشاط الحساب", "Account activity notice"),
      hint: t(
        "يظهر في بطاقة ذهبية مميزة أسفل المثال.",
        "Shown in a highlighted gold card below the example.",
      ),
    },
  ];
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
        <p className="text-sm text-muted-foreground">
          {t("آخر تحديث", "Last updated")}: <bdi>{policyDate(saved.updated_at)}</bdi> ·{" "}
          {t("النسخة", "Revision")} {saved.revision}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <a href={`/guide/${slug}`} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="size-4" />
              {t("فتح صفحة الزائر", "Open visitor page")}
            </a>
          </Button>
          <Button variant="outline" onClick={() => setPreview("ar")}>
            <Eye className="size-4" />
            {t("معاينة قبل الحفظ", "Preview before saving")}
          </Button>
          <Button
            variant="outline"
            disabled={!changed || busy}
            onClick={() => replace(saved)}
          >
            <Undo2 className="size-4" />
            {t("تراجع عن التغييرات", "Discard changes")}
          </Button>
          <Button
            disabled={!changed || busy}
            onClick={() => mutation.mutate({ data: { ...draft, slug } })}
          >
            {mutation.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Save className="size-4" />
            )}
            {t("حفظ التعديلات", "Save changes")}
          </Button>
        </div>
      </div>

      <div className="grid min-w-0 gap-6 2xl:grid-cols-2">
        {(["ar", "en"] as const).map((lang) => (
          <section
            key={lang}
            className="min-w-0 space-y-3 rounded-xl border bg-card p-4"
            dir={lang === "ar" ? "rtl" : "ltr"}
            aria-label={lang === "ar" ? "العنوان والمقدمة بالعربية" : "English title and introduction"}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold">{lang === "ar" ? "العربية" : "English"}</h3>
              <Button
                variant="outline"
                size="sm"
                disabled={busy || !draft[`title_${lang}`].trim()}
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
                {t("عنوان الصفحة", "Page title")} · {lang.toUpperCase()}
              </span>
              <Input
                value={draft[`title_${lang}`]}
                maxLength={160}
                onChange={(event) => patch({ [`title_${lang}`]: event.target.value })}
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span>
                {t("مقدمة قصيرة", "Short introduction")} · {lang.toUpperCase()}
              </span>
              <Textarea
                className="min-h-24"
                maxLength={1000}
                value={draft[`description_${lang}`]}
                onChange={(event) => patch({ [`description_${lang}`]: event.target.value })}
              />
            </label>
          </section>
        ))}
      </div>

      {blocks.map((block) => {
        const visible = draft[`${block.key}_visible`];
        const empty =
          !hasDisplayContent(draft[`${block.key}_ar`]) &&
          !hasDisplayContent(draft[`${block.key}_en`]);
        return (
          <section
            key={block.key}
            className="space-y-4 rounded-xl border border-gold/30 bg-gold/5 p-4"
            aria-label={block.title}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 font-bold">
                  {block.key === "notice" && <Gift className="size-4 text-gold" />}
                  {block.title}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">{block.hint}</p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-sm">
                  <Switch
                    checked={visible}
                    onCheckedChange={(checked) => patch({ [`${block.key}_visible`]: checked })}
                  />
                  {visible ? t("ظاهر للزوار", "Shown to visitors") : t("مخفي عن الزوار", "Hidden from visitors")}
                </label>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive"
                  disabled={empty || busy}
                  onClick={() => clear(block.key)}
                >
                  <Trash2 className="size-4" />
                  {t("حذف النص", "Delete text")}
                </Button>
              </div>
            </div>
            <div className="grid min-w-0 gap-6 2xl:grid-cols-2">
              {(["ar", "en"] as const).map((lang) => (
                <div key={lang} className="min-w-0" dir={lang === "ar" ? "rtl" : "ltr"}>
                  <PolicyEditor
                    key={`${block.key}-${lang}-${version}`}
                    label={`${block.title} · ${lang === "ar" ? "العربية" : "English"}`}
                    dir={lang === "ar" ? "rtl" : "ltr"}
                    value={draft[`${block.key}_${lang}`]}
                    onChange={(html) => patch({ [`${block.key}_${lang}`]: html })}
                    media={media}
                  />
                </div>
              ))}
            </div>
          </section>
        );
      })}

      <Dialog
        open={preview !== null}
        onOpenChange={(open) => {
          if (!open) setPreview(null);
        }}
      >
        <DialogContent
          className="max-h-[90dvh] max-w-3xl overflow-y-auto"
          dir={preview === "en" ? "ltr" : "rtl"}
        >
          <DialogHeader>
            <DialogTitle>{t("معاينة قبل الحفظ", "Preview before saving")}</DialogTitle>
          </DialogHeader>
          <div className="flex gap-2">
            <Button variant={preview === "ar" ? "secondary" : "outline"} onClick={() => setPreview("ar")}>
              العربية
            </Button>
            <Button variant={preview === "en" ? "secondary" : "outline"} onClick={() => setPreview("en")}>
              English
            </Button>
          </div>
          {preview && (
            <article className="info-paper">
              <h1 className="text-3xl font-bold">{draft[`title_${preview}`]}</h1>
              <p className="my-4">{draft[`description_${preview}`]}</p>
              <p className="rounded-lg border border-dashed p-3 text-center text-xs">
                {preview === "ar"
                  ? "هنا يظهر جدول المستويات من إعدادات العضويات"
                  : "The tiers table from the membership settings appears here"}
              </p>
              {(["example", "notice"] as const).map((key) => {
                const html = guideBlock(draft[`${key}_${preview}`], draft[`${key}_visible`]);
                return html ? (
                  <div
                    key={key}
                    className={`mt-4 rounded-xl border p-4 ${key === "notice" ? "border-gold/50 bg-gold/10" : "bg-card"}`}
                  >
                    <PolicyContent html={html} />
                  </div>
                ) : null;
              })}
            </article>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
