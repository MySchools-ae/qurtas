import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Pencil, Archive, Save, Plus } from "lucide-react";
import { toast } from "sonner";
import { Shell } from "@/components/geography/shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useLang } from "@/lib/i18n";
import { adminSouqOptions } from "@/lib/souq.queries";
import { sortGradesByQurtas } from "@/lib/souq";
import { saveSouqLookup, archiveSouqLookup } from "@/lib/souq.functions";
import { ConditionIcon } from "./condition-icon";
import {
  conditionGuideInfo,
  conditionIconKeys,
  type ConditionIconKey,
} from "@/lib/condition-guide";
export type LookupTable = "souq_headlines" | "souq_grades" | "souq_conditions";
export function LookupEditor({ table }: { table: LookupTable }) {
  const { data: market } = useSuspenseQuery(adminSouqOptions);
  const { t, pick } = useLang();
  const cache = useQueryClient();
  const save = useServerFn(saveSouqLookup),
    archive = useServerFn(archiveSouqLookup);
  const [value, setValue] = useState({
      name_ar: "",
      name_en: "",
      code: "",
      pmg_scale: "",
      qurtas_scale: "",
      summary_ar: "",
      summary_en: "",
      detail_desc_ar: "",
      detail_desc_en: "",
      icon: "folds" as ConditionIconKey,
    }),
    [id, setId] = useState<number | undefined>(),
    [busy, setBusy] = useState(false),
    [deleting, setDeleting] = useState<number | null>(null);
  const rows =
    table === "souq_headlines"
      ? market.headlines.map((r) => ({
          ...r,
          code: "",
          pmg_scale: "",
          qurtas_scale: "",
          summary_ar: "",
          summary_en: "",
          detail_desc_ar: "",
          detail_desc_en: "",
          icon: "",
        }))
      : table === "souq_grades"
        ? sortGradesByQurtas(market.grades).map((r) => ({
            ...r,
            detail_desc_ar: "",
            detail_desc_en: "",
            icon: "",
          }))
        : market.conditions.map((r) => ({
            ...r,
            code: "",
            pmg_scale: "",
            qurtas_scale: "",
            summary_ar: "",
            summary_en: "",
          }));
  const title =
    table === "souq_headlines"
      ? t("عناوين البطاقات", "Card headlines")
      : table === "souq_grades"
        ? t("درجات الكفاءة", "Grades")
        : t("رموز حالة العملة", "Condition tags");
  async function refresh() {
    await cache.invalidateQueries({ queryKey: ["souq"] });
  }
  function clear() {
    setId(undefined);
    setValue({
      name_ar: "",
      name_en: "",
      code: "",
      pmg_scale: "",
      qurtas_scale: "",
      summary_ar: "",
      summary_en: "",
      detail_desc_ar: "",
      detail_desc_en: "",
      icon: "folds",
    });
  }
  function actions(r: (typeof rows)[number]) {
    return (
      <div className="flex gap-2">
        <Button
          size="icon"
          variant="ghost"
          aria-label={t(`تعديل ${r.name_ar}`, `Edit ${r.name_en}`)}
          onClick={() => {
            setId(r.id);
            setValue({
              name_ar: r.name_ar,
              name_en: r.name_en,
              code: r.code,
              pmg_scale: r.pmg_scale,
              qurtas_scale: r.qurtas_scale,
              summary_ar: r.summary_ar,
              summary_en: r.summary_en,
              detail_desc_ar: r.detail_desc_ar,
              detail_desc_en: r.detail_desc_en,
              icon: r.icon ? (r.icon as ConditionIconKey) : "folds",
            });
          }}
        >
          <Pencil />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          aria-label={t(`أرشفة ${r.name_ar}`, `Archive ${r.name_en}`)}
          onClick={() => setDeleting(r.id)}
        >
          <Archive />
        </Button>
      </div>
    );
  }
  return (
    <Shell active="souq">
      <div className="mb-7 flex flex-wrap justify-between gap-3">
        <h1 className="text-3xl font-bold">{title}</h1>
        <Button asChild variant="outline">
          <Link to="/souq-admin">{t("إدارة السوق", "Manage market")}</Link>
        </Button>
      </div>
      <form
        className="grid gap-4 border-y py-6 sm:grid-cols-2 lg:grid-cols-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            await save({ data: { table, ...value, ...(id ? { id } : {}) } });
            clear();
            await refresh();
            toast.success(t("تم الحفظ", "Saved"));
          } catch {
            toast.error(t("تعذر الحفظ", "Could not save"));
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="space-y-2 text-sm">
          {t("الاسم بالعربية", "Arabic name")}
          <Input
            required
            maxLength={150}
            aria-label={t("الاسم بالعربية", "Arabic name")}
            dir="rtl"
            value={value.name_ar}
            onChange={(e) => setValue((v) => ({ ...v, name_ar: e.target.value }))}
          />
        </label>
        <label className="space-y-2 text-sm">
          {t("الاسم بالإنجليزية", "English name")}
          <Input
            required
            maxLength={150}
            aria-label={t("الاسم بالإنجليزية", "English name")}
            dir="ltr"
            value={value.name_en}
            onChange={(e) => setValue((v) => ({ ...v, name_en: e.target.value }))}
          />
        </label>
        {table === "souq_grades" && (
          <>
            <label className="space-y-2 text-sm">
              {t("تقييم PMG", "PMG Scale")}
              <Input
                maxLength={150}
                aria-label={t("تقييم PMG", "PMG Scale")}
                dir="ltr"
                value={value.pmg_scale}
                onChange={(e) => setValue((v) => ({ ...v, pmg_scale: e.target.value }))}
              />
            </label>
            <label className="space-y-2 text-sm">
              {t("تقييم قرطاس", "Qurtas Scale")}
              <Input
                maxLength={150}
                aria-label={t("تقييم قرطاس", "Qurtas Scale")}
                dir="ltr"
                value={value.qurtas_scale}
                onChange={(e) => setValue((v) => ({ ...v, qurtas_scale: e.target.value }))}
              />
            </label>
            <label className="space-y-2 text-sm">
              {t("ملخص", "Arabic Summary")}
              <Input
                maxLength={2000}
                aria-label={t("ملخص", "Arabic Summary")}
                dir="rtl"
                value={value.summary_ar}
                onChange={(e) => setValue((v) => ({ ...v, summary_ar: e.target.value }))}
              />
            </label>
            <label className="space-y-2 text-sm">
              {t("الملخص بالإنجليزية", "Sumarry")}
              <Input
                maxLength={2000}
                aria-label={t("الملخص بالإنجليزية", "Sumarry")}
                dir="ltr"
                value={value.summary_en}
                onChange={(e) => setValue((v) => ({ ...v, summary_en: e.target.value }))}
              />
            </label>
            <label className="space-y-2 text-sm">
              {t("رمز الدرجة", "Grade code")}
              <Input
                required
                maxLength={20}
                aria-label={t("رمز الدرجة", "Grade code")}
                dir="ltr"
                value={value.code}
                onChange={(e) => setValue((v) => ({ ...v, code: e.target.value }))}
              />
            </label>
          </>
        )}
        {table === "souq_conditions" && (
          <>
            <label className="space-y-2 text-sm sm:col-span-2">
              {t("الشرح المفصل بالعربية", "Arabic detailed description")}
              <Textarea
                rows={3}
                maxLength={5000}
                aria-label={t("الشرح المفصل بالعربية", "Arabic detailed description")}
                dir="rtl"
                value={value.detail_desc_ar}
                onChange={(e) => setValue((v) => ({ ...v, detail_desc_ar: e.target.value }))}
              />
            </label>
            <label className="space-y-2 text-sm sm:col-span-2">
              {t("الشرح المفصل بالإنجليزية", "English detailed description")}
              <Textarea
                rows={3}
                maxLength={5000}
                aria-label={t("الشرح المفصل بالإنجليزية", "English detailed description")}
                dir="ltr"
                value={value.detail_desc_en}
                onChange={(e) => setValue((v) => ({ ...v, detail_desc_en: e.target.value }))}
              />
            </label>
            <fieldset className="sm:col-span-2 lg:col-span-4">
              <legend className="mb-2 text-sm">{t("الأيقونة", "Icon")}</legend>
              <div className="grid grid-cols-5 gap-2.5 sm:grid-cols-6 md:grid-cols-10">
                {conditionIconKeys.map((icon) => (
                  <Button
                    key={icon}
                    type="button"
                    size="icon"
                    variant={value.icon === icon ? "secondary" : "outline"}
                    className="size-14 [&_svg]:size-10"
                    aria-label={icon}
                    title={pick(
                      conditionGuideInfo.find((item) => item.icon === icon)?.nameAr ?? icon,
                      conditionGuideInfo.find((item) => item.icon === icon)?.nameEn ?? icon,
                    )}
                    aria-pressed={value.icon === icon}
                    onClick={() => setValue((v) => ({ ...v, icon }))}
                  >
                    <ConditionIcon icon={icon} className="size-10" />
                  </Button>
                ))}
              </div>
            </fieldset>
          </>
        )}
        <div className="flex items-end gap-2">
          <Button type="submit" disabled={busy}>
            <Save />
            {t("حفظ", "Save")}
          </Button>
          {id && (
            <Button type="button" variant="outline" onClick={clear}>
              <Plus />
              {t("جديد", "New")}
            </Button>
          )}
        </div>
      </form>
      {table === "souq_headlines" ? (
        <div className="mt-6 overflow-x-auto border-y">
          <table className="data-table w-full text-sm" aria-label={title}>
            <thead>
              <tr>
                <th scope="col" className="w-2/5 text-start">
                  {t("الاسم بالعربية", "Arabic name")}
                </th>
                <th scope="col" className="w-2/5 text-start">
                  {t("الاسم بالإنجليزية", "English name")}
                </th>
                <th scope="col" className="text-start">
                  {t("إجراءات", "Actions")}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="text-start">
                    <bdi dir="rtl">{r.name_ar || "—"}</bdi>
                  </td>
                  <td className="text-start">
                    <bdi dir="ltr">{r.name_en || "—"}</bdi>
                  </td>
                  <td>{actions(r)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-6 divide-y">
          {rows.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-3 py-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {r.icon && <ConditionIcon icon={r.icon} className="size-10" />}
                {r.code && <span className="font-bold text-gold">{r.code}</span>}
                <span>{pick(r.name_ar, r.name_en)}</span>
                {r.pmg_scale && (
                  <span className="text-xs text-muted-foreground">
                    {t("تقييم PMG", "PMG Scale")}: <bdi dir="ltr">{r.pmg_scale}</bdi>
                  </span>
                )}
                {r.qurtas_scale && (
                  <span className="text-xs text-muted-foreground">
                    {t("تقييم قرطاس", "Qurtas Scale")}: <bdi dir="ltr">{r.qurtas_scale}</bdi>
                  </span>
                )}
              </div>
              {actions(r)}
            </div>
          ))}
        </div>
      )}
      <Dialog
        open={deleting !== null}
        onOpenChange={(v) => {
          if (!busy && !v) setDeleting(null);
        }}
      >
        <DialogContent>
          <DialogTitle>{t("أرشفة الخيار؟", "Archive option?")}</DialogTitle>
          <DialogDescription>
            {t(
              "لن يتوفر للاختيارات الجديدة. يُحتفظ بسجله وروابطه.",
              "It will no longer be available for new selections. Its record and links are retained.",
            )}
          </DialogDescription>
          <div className="flex gap-2">
            <Button
              variant="destructive"
              disabled={busy}
              onClick={async () => {
                if (deleting === null) return;
                setBusy(true);
                try {
                  await archive({ data: { table, id: deleting } });
                  setDeleting(null);
                  await refresh();
                } catch {
                  toast.error(t("تعذرت الأرشفة", "Could not archive"));
                } finally {
                  setBusy(false);
                }
              }}
            >
              {t("أرشفة", "Archive")}
            </Button>
            <Button variant="outline" disabled={busy} onClick={() => setDeleting(null)}>
              {t("إلغاء", "Cancel")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Shell>
  );
}
