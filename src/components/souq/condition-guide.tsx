import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BookOpen, ExternalLink, Hash, Search, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ConditionIcon } from "@/components/souq/condition-icon";
import { ConditionExampleGallery } from "@/components/souq/condition-examples";
import type { SouqCondition } from "@/lib/souq";
import {
  filterConditionGuide,
  conditionTone,
  filterSerialPatterns,
  mergeConditionGuide,
  serialPatterns,
  type ConditionCategory,
} from "@/lib/condition-guide";
import { useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const categories: (ConditionCategory | "all")[] = ["all", "serial", "material", "marks", "damage", "special"];

export function ConditionGuide({ conditions, compact = false }: { conditions: SouqCondition[]; compact?: boolean }) {
  const { t, pick } = useLang();
  const [tab, setTab] = useState("conditions");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ConditionCategory | "all">("all");
  const entries = useMemo(() => mergeConditionGuide(conditions), [conditions]);
  const visibleConditions = useMemo(
    () => filterConditionGuide(entries, query, category),
    [entries, query, category],
  );
  const visibleSerials = useMemo(() => filterSerialPatterns(serialPatterns, query), [query]);
  const resultCount = tab === "conditions" ? visibleConditions.length : visibleSerials.length;
  const categoryLabel = (value: ConditionCategory | "all") => {
    if (value === "all") return t("الكل", "All");
    if (value === "serial") return t("الأرقام التسلسلية", "Serial numbers");
    if (value === "material") return t("الخامة والإصدار", "Material & issue");
    if (value === "marks") return t("الكتابة والعلامات", "Writing & marks");
    if (value === "damage") return t("الحالة المادية", "Physical condition");
    return t("مميزات وعروض", "Features & offers");
  };

  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="h-12 ps-11"
          placeholder={t("ابحث بالعربية أو الإنجليزية أو برقم تسلسلي…", "Search in Arabic, English, or by serial number…")}
          aria-label={t("البحث في الدليل", "Search the guide")}
        />
      </div>
      <Tabs value={tab} onValueChange={(value) => { setTab(value); setQuery(""); }} className="mt-5">
        <TabsList className="grid h-12 w-full grid-cols-2">
          <TabsTrigger value="conditions" className="gap-2">
            <BookOpen className="size-4" />
            {t("رموز ومواصفات العملات", "Banknote symbols & specifications")}
          </TabsTrigger>
          <TabsTrigger value="serial" className="gap-2">
            <Hash className="size-4" />
            {t("أنماط الأرقام التسلسلية", "Serial number patterns")}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="conditions" className="mt-5">
          <div className="flex flex-wrap gap-2" aria-label={t("تصنيفات الرموز", "Symbol categories")}>
            {categories.map((value) => (
              <Button
                type="button"
                key={value}
                size="sm"
                variant={category === value ? "default" : "outline"}
                onClick={() => setCategory(value)}
                aria-pressed={category === value}
              >
                {categoryLabel(value)}
              </Button>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            {t(`${resultCount} رمزاً ظاهراً`, `${resultCount} symbols shown`)}
          </p>
          <div className={cn("mt-4 grid gap-5", !compact && "lg:grid-cols-2")}>
            {visibleConditions.map((entry) => (
              <article key={entry.icon} data-condition-tone={conditionTone(entry.icon)} className="condition-panel overflow-hidden rounded-lg border bg-card shadow-sm">
                <div className="condition-panel-header flex items-start gap-4 border-b p-4">
                  <span data-condition-tone={conditionTone(entry.icon)} className="condition-tone condition-badge grid size-14 shrink-0 place-items-center rounded-md border">
                    <ConditionIcon icon={entry.icon} className="size-10" />
                  </span>
                  <div className="min-w-0">
                    <span data-condition-tone={conditionTone(entry.icon)} className="condition-tone text-[10px] font-semibold uppercase">
                      {categoryLabel(entry.category)}
                    </span>
                    <h2 className="mt-1 text-base font-bold leading-7">{pick(entry.nameAr, entry.nameEn)}</h2>
                  </div>
                </div>
                <div className="grid gap-4 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(150px,0.9fr)] sm:items-start">
                  <div>
                    <h3 className="mb-2 text-xs font-semibold text-muted-foreground">
                      {t("الشرح المفصل", "Detailed description")}
                    </h3>
                    <p className="text-sm leading-7 text-foreground/85">
                      {pick(entry.detailAr, entry.detailEn) || pick(entry.nameAr, entry.nameEn)}
                    </p>
                  </div>
                  <ConditionExampleGallery entry={entry} compact />
                </div>
              </article>
            ))}
          </div>
        </TabsContent>
        <TabsContent value="serial" className="mt-5">
          <p className="text-xs text-muted-foreground">
            {t(`${resultCount} نمطاً ظاهراً`, `${resultCount} patterns shown`)}
          </p>
          <div className={cn("mt-4 grid gap-4", !compact && "md:grid-cols-2 xl:grid-cols-3")}>
            {visibleSerials.map((pattern) => (
              <article key={pattern.id} className="rounded-lg border bg-card p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-bold">{pick(pattern.nameAr, pattern.nameEn)}</h2>
                  <Hash className="size-4 shrink-0 text-gold" />
                </div>
                <p dir="ltr" className="mt-4 rounded-md bg-primary px-3 py-3 text-center text-xl font-bold tracking-[0.15em] text-primary-foreground">
                  {pattern.formula}
                </p>
                <p className="mt-4 min-h-12 text-sm leading-6 text-muted-foreground">
                  {pick(pattern.detailAr, pattern.detailEn)}
                </p>
                <div className="mt-3 border-t pt-3">
                  <span className="text-[10px] font-semibold text-muted-foreground">{t("أمثلة", "Examples")}</span>
                  <div dir="ltr" className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold text-gold">
                    {pattern.examples.map((example) => <span key={example}>{example}</span>)}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </TabsContent>
      </Tabs>
      {resultCount === 0 && (
        <div className="py-16 text-center">
          <SearchX className="mx-auto size-9 text-muted-foreground" />
          <p className="mt-3 font-semibold">{t("لا توجد نتائج مطابقة", "No matching results")}</p>
          <Button variant="outline" className="mt-4" onClick={() => { setQuery(""); setCategory("all"); }}>
            {t("مسح البحث والتصفية", "Clear search and filters")}
          </Button>
        </div>
      )}
      <p className="mt-7 rounded-md border border-gold/30 bg-gold/5 p-4 text-xs leading-6 text-muted-foreground">
        {t(
          "الصور نماذج توضيحية، وقد لا تتحقق كل المواصفات في القطعة نفسها؛ اعتمد دائماً على صور القطعة ووصفها الفعلي.",
          "Images are illustrative examples. Not every specification may apply to one note; always rely on the actual item images and description.",
        )}
      </p>
    </div>
  );
}

export function ConditionGuideDialog({
  conditions,
  open,
  onClose,
}: {
  conditions: SouqCondition[];
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useLang();
  return (
    <Dialog open={open} onOpenChange={(value) => !value && onClose()}>
      <DialogContent className="flex h-[92dvh] max-w-[calc(100vw-1rem)] flex-col gap-3 p-4 sm:max-w-5xl sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 pe-7">
          <div>
            <DialogTitle>{t("دليل المواصفات والرموز", "Specifications & symbols guide")}</DialogTitle>
            <DialogDescription className="mt-2">
              {t("افهم رموز الحالة وأنماط الأرقام التسلسلية دون مغادرة السوق.", "Understand condition symbols and serial patterns without leaving the market.")}
            </DialogDescription>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link to="/efficiencies" onClick={onClose}>
              <ExternalLink className="size-4" />
              {t("الصفحة الكاملة", "Full page")}
            </Link>
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto pe-1">
          <ConditionGuide conditions={conditions} compact />
        </div>
      </DialogContent>
    </Dialog>
  );
}
