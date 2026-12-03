import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Globe2,
  Map,
  Eye,
  EyeOff,
  SlidersHorizontal,
  ArrowUpDown,
  Image as ImageIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { pageItems, type Geography, type Country, type Continent } from "@/lib/geography";
import { useLang } from "@/lib/i18n";
import { Shell } from "./shell";
import { CountryForm } from "./country-form";
import { ContinentForm } from "./continent-form";
import { Pagination } from "./pagination";
export function GeographyDashboard({
  data,
  view,
}: {
  data: Geography;
  view: "countries" | "continents";
}) {
  const { lang, dir, isAr, t, pick } = useLang();
  const isCountry = view === "countries";
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"ar" | "en">("ar");
  const [group, setGroup] = useState("all");
  const [visibility, setVisibility] = useState("all");
  const [page, setPage] = useState(1);
  const [country, setCountry] = useState<Country | null | undefined>(undefined);
  const [continent, setContinent] = useState<Continent | null | undefined>(undefined);
  const [deletion, setDeletion] = useState<{ id: number; name: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [toggling, setToggling] = useState<number | null>(null);
  const cache = useQueryClient();
  const countries = useMemo(
    () =>
      data.countries
        .filter((c) => {
          const query = search.toLocaleLowerCase().trim();
          return (
            [c.name_ar, c.name_en, c.code, c.search_sort_name_ar, c.search_sort_name_en].some((n) =>
              n?.toLocaleLowerCase().includes(query),
            ) &&
            (group === "all" ||
              data.links.some((l) => l.country_id === c.id && l.continent_id === Number(group))) &&
            (visibility === "all" || c.show_in_user_view === (visibility === "visible"))
          );
        })
        .sort((a, b) =>
          (sort === "ar"
            ? a.search_sort_name_ar || a.name_ar
            : a.search_sort_name_en || a.name_en || a.code
          ).localeCompare(
            sort === "ar"
              ? b.search_sort_name_ar || b.name_ar
              : b.search_sort_name_en || b.name_en || b.code,
            sort,
          ),
        ),
    [data, search, sort, group, visibility],
  );
  const continents = data.continents
    .filter((c) =>
      [c.name_ar, c.name_en, c.code].some((n) => n?.toLowerCase().includes(search.toLowerCase())),
    )
    .sort((a, b) => a.sort - b.sort);
  const total = isCountry ? countries.length : continents.length;
  const current = Math.min(page, Math.max(1, Math.ceil(total / 25)));
  const visible = data.countries.filter((c) => c.show_in_user_view && c.status === 1).length;
  async function toggle(c: Country) {
    setToggling(c.id);
    try {
      const { error } = await supabase
        .from("countries")
        .update({ show_in_user_view: !c.show_in_user_view })
        .eq("id", c.id)
        .select("id")
        .single();
      if (error) throw error;
      await cache.invalidateQueries({ queryKey: ["geography"] });
      toast.success(
        c.show_in_user_view
          ? t("تم حجب البلد عن الموسوعة", "Country hidden from encyclopedia")
          : t("تم عرض البلد في الموسوعة", "Country shown in encyclopedia"),
      );
    } catch {
      toast.error(t("تعذر تغيير العرض", "Could not update visibility"));
    } finally {
      setToggling(null);
    }
  }
  async function remove() {
    if (!deletion) return;
    setBusy(true);
    try {
      const { error } = await supabase
        .from(isCountry ? "countries" : "continents")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", deletion.id)
        .select("id")
        .single();
      if (error) throw error;
      await cache.invalidateQueries({ queryKey: ["geography"] });
      setDeletion(null);
      toast.success(
        t("تم الحذف مع الاحتفاظ بالبيانات في الأرشيف", "Archived successfully without data loss"),
      );
    } catch {
      toast.error(t("تعذر الحذف، حاول مجدداً", "Could not delete, please try again"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Shell active={view}>
      <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs text-gold">
            <span className="h-px w-6 bg-gold" />
            {t("تهيئة الموسوعة", "Encyclopedia Setup")}
          </div>
          <h1 className="text-3xl font-bold">
            {isCountry ? t("البلدان", "Countries") : t("القارات والتجمعات", "Continents & Groups")}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {isCountry
              ? t(
                  "بيانات البلدان وعملاتها وانتماءاتها الجغرافية",
                  "Country records, currencies, and geographic affiliations",
                )
              : t(
                  "القارات والتجمعات الجغرافية في موسوعة قرطاس",
                  "Continents and geographic groups in Qurtas Encyclopedia",
                )}
          </p>
        </div>
        <Button size="lg" onClick={() => (isCountry ? setCountry(null) : setContinent(null))}>
          <Plus />
          {isCountry ? t("إضافة بلد", "Add Country") : t("إضافة قارة", "Add Continent")}
        </Button>
      </div>
      <div className="stats-grid mb-8">
        {[
          {
            label: t("البلدان المسجلة", "Registered Countries"),
            value: data.countries.length,
            icon: Globe2,
            role: "gold",
          },
          {
            label: t("القارات والتجمعات", "Continents & Groups"),
            value: data.continents.length,
            icon: Map,
            role: "primary",
          },
          {
            label: t("البلدان المعروضة", "Visible Countries"),
            value: visible,
            icon: Eye,
            role: "primary",
          },
          {
            label: t("البلدان المحجوبة", "Hidden Countries"),
            value: data.countries.length - visible,
            icon: EyeOff,
            role: "muted-foreground",
          },
        ].map((s) => (
          <div key={s.label} className="stat-item">
            <div>
              <span className="block text-sm text-muted-foreground">{s.label}</span>
              <strong className="mt-3 block text-3xl font-medium">
                {s.value.toLocaleString(lang)}
              </strong>
            </div>
            <span
              className={`stat-icon ${s.role === "gold" ? "text-gold" : s.role === "primary" ? "text-primary" : "text-muted-foreground"}`}
            >
              <s.icon className="size-5" />
            </span>
          </div>
        ))}
      </div>
      <section className="border-t">
        <div className="flex flex-wrap items-center justify-between gap-4 py-6">
          <h2 className="flex items-center gap-3 text-lg font-bold">
            {isCountry ? t("سجل البلدان", "Countries Directory") : t("سجل القارات", "Continents Directory")}
            <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">
              {total}
            </span>
          </h2>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <SlidersHorizontal className="size-4" />{" "}
            {isCountry ? t("البلدان والعملات", "Countries & Currencies") : t("الترتيب والتصنيفات", "Order & Categories")}
          </div>
        </div>
        <div className="flex flex-wrap gap-3 border-y bg-card py-4">
          <div className="relative min-w-52 flex-1">
            <Search className="absolute start-3 top-3 size-4 text-muted-foreground" />
            <Input
              className="h-10 ps-10"
              aria-label={t("البحث", "Search")}
              placeholder={
                isCountry
                  ? t("ابحث باسم البلد بالعربية أو الإنجليزية...", "Search by country name in Arabic or English...")
                  : t("ابحث باسم القارة أو الرمز...", "Search by continent name or code...")
              }
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          {isCountry && (
            <>
              <label className="filter-control">
                <Map className="size-4 text-muted-foreground" />
                <select
                  aria-label={t("تصفية حسب القارة", "Filter by continent")}
                  value={group}
                  onChange={(e) => {
                    setGroup(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="all">{t("جميع القارات", "All Continents")}</option>
                  {data.continents.map((c) => (
                    <option key={c.id} value={c.id}>
                      {pick(c.name_ar, c.name_en)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="filter-control">
                <Eye className="size-4 text-muted-foreground" />
                <select
                  aria-label={t("تصفية العرض", "Filter by visibility")}
                  value={visibility}
                  onChange={(e) => {
                    setVisibility(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="all">{t("جميع الحالات", "All Statuses")}</option>
                  <option value="visible">{t("معروض", "Visible")}</option>
                  <option value="hidden">{t("محجوب", "Hidden")}</option>
                </select>
              </label>
              <div className="flex rounded-md border bg-background p-1">
                <Button
                  size="sm"
                  variant={sort === "ar" ? "secondary" : "ghost"}
                  onClick={() => {
                    setSort("ar");
                    setPage(1);
                  }}
                >
                  <ArrowUpDown />
                  {t("أبجدي عربي", "Arabic A–Z")}
                </Button>
                <Button
                  size="sm"
                  variant={sort === "en" ? "secondary" : "ghost"}
                  onClick={() => {
                    setSort("en");
                    setPage(1);
                  }}
                >
                  {t("إنجليزي", "English A–Z")}
                </Button>
              </div>
            </>
          )}
        </div>
        <Pagination total={total} page={current} onChange={setPage} />
        <div className="overflow-x-auto border-y bg-card">
          <table className="data-table w-full text-start text-sm">
            <thead>
              <tr>
                {(isCountry
                  ? [
                      t("البلد بالعربية", "Arabic Name"),
                      t("الاسم بالإنجليزية", "English Name"),
                      t("الرمز", "Code"),
                      t("العملة", "Currency"),
                      t("القارات والتجمعات", "Continents & Groups"),
                      t("عرض / حجب", "Visibility"),
                      t("إجراءات", "Actions"),
                    ]
                  : [
                      t("الترتيب", "Order"),
                      t("الصورة", "Image"),
                      t("الاسم بالعربية", "Arabic Name"),
                      t("الاسم بالإنجليزية", "English Name"),
                      t("الرمز", "Code"),
                      t("إجراءات", "Actions"),
                    ]
                ).map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isCountry
                ? pageItems(countries, current).map((c) => (
                    <tr key={c.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          {c.flag_image ? (
                            <img
                              src={c.flag_image}
                              alt={t(`علم ${c.name_ar}`, `Flag of ${pick(c.name_ar, c.name_en)}`)}
                              className="h-7 w-10 rounded-sm border object-contain"
                            />
                          ) : (
                            <span className="flex h-8 w-10 items-center justify-center rounded-sm bg-muted text-muted-foreground">
                              <Globe2 className="size-4" />
                            </span>
                          )}
                          <div className="min-w-40">
                            <span className="font-medium">{c.name_ar}</span>
                            <span className="mt-1 block text-xs text-muted-foreground">
                              {c.search_sort_name_ar || c.name_ar}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="text-muted-foreground">
                        <span dir="ltr" className="inline-block">
                          {c.name_en || "—"}
                        </span>
                      </td>
                      <td>
                        <span className="code-badge">{c.code}</span>
                      </td>
                      <td>
                        <span className="flex items-center gap-2">
                          {c.currency_icon ? (
                            <img
                              src={c.currency_icon}
                              alt={t("أيقونة العملة", "Currency icon")}
                              className="h-[1.3em] w-auto object-contain"
                            />
                          ) : (
                            <span dir="ltr" className="font-medium">
                              {c.currency_code || "—"}
                            </span>
                          )}
                        </span>
                        <small className="mt-1 block text-muted-foreground">
                          {pick(c.currency_name_ar, c.currency_name_en)}
                        </small>
                      </td>
                      <td>
                        <div className="flex max-w-56 flex-wrap gap-1">
                          {data.links
                            .filter((l) => l.country_id === c.id)
                            .map((l) => {
                              const ct = data.continents.find((x) => x.id === l.continent_id);
                              return ct ? (
                                <span key={l.id} className="group-badge">
                                  {pick(ct.name_ar, ct.name_en)}
                                </span>
                              ) : null;
                            })}
                        </div>
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <Switch
                            dir="ltr"
                            aria-label={t(`عرض ${c.name_ar}`, `Show ${pick(c.name_ar, c.name_en)}`)}
                            checked={c.show_in_user_view}
                            disabled={toggling === c.id}
                            onCheckedChange={() => void toggle(c)}
                          />
                          <span className="text-xs text-muted-foreground">
                            {c.show_in_user_view ? t("معروض", "Visible") : t("محجوب", "Hidden")}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="flex">
                          <Button
                            variant="ghost"
                            size="icon"
                            title={t("تعديل البلد", "Edit country")}
                            aria-label={t(`تعديل ${c.name_ar}`, `Edit ${pick(c.name_ar, c.name_en)}`)}
                            onClick={() => setCountry(c)}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-muted-foreground hover:text-destructive"
                            title={t("حذف البلد", "Archive country")}
                            aria-label={t(`حذف ${c.name_ar}`, `Archive ${pick(c.name_ar, c.name_en)}`)}
                            onClick={() => setDeletion({ id: c.id, name: pick(c.name_ar, c.name_en) })}
                          >
                            <Trash2 />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                : pageItems(continents, current).map((c) => (
                    <tr key={c.id}>
                      <td className="text-muted-foreground">{c.sort}</td>
                      <td>
                        {c.image ? (
                          <img
                            alt={pick(c.name_ar, c.name_en)}
                            src={c.image}
                            className="h-10 w-14 object-contain"
                          />
                        ) : (
                          <span className="flex h-10 w-14 items-center justify-center rounded bg-muted text-muted-foreground">
                            <Map className="size-5" />
                          </span>
                        )}
                      </td>
                      <td className="font-medium">
                        {c.name_ar}
                        <span className="mt-1 block text-xs font-normal text-muted-foreground">
                          {c.show_as_continent ? t("قارة", "Continent") : t("تجمع", "Group")}
                        </span>
                      </td>
                      <td className="text-muted-foreground">
                        <span dir="ltr" className="inline-block">
                          {c.name_en || "—"}
                        </span>
                      </td>
                      <td>
                        <span className="code-badge">{c.code || "—"}</span>
                      </td>
                      <td>
                        <Button
                          variant="ghost"
                          size="icon"
                          title={t("تعديل القارة", "Edit continent")}
                          aria-label={t(`تعديل ${c.name_ar}`, `Edit ${pick(c.name_ar, c.name_en)}`)}
                          onClick={() => setContinent(c)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title={t("حذف القارة", "Archive continent")}
                          aria-label={t(`حذف ${c.name_ar}`, `Archive ${pick(c.name_ar, c.name_en)}`)}
                          onClick={() => setDeletion({ id: c.id, name: pick(c.name_ar, c.name_en) })}
                        >
                          <Trash2 />
                        </Button>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
          {total === 0 && (
            <div className="flex flex-col items-center py-16 text-center">
              <ImageIcon className="mb-4 size-10 text-muted-foreground" />
              <h3 className="font-medium">
                {search || group !== "all" || visibility !== "all"
                  ? t("لا توجد نتائج مطابقة", "No matching results")
                  : t("لا توجد بلدان مسجلة بعد", "No records added yet")}
              </h3>
              <Button
                variant="link"
                className="mt-3"
                onClick={() => {
                  if (search || group !== "all" || visibility !== "all") {
                    setSearch("");
                    setGroup("all");
                    setVisibility("all");
                  } else isCountry ? setCountry(null) : setContinent(null);
                }}
              >
                {search || group !== "all" || visibility !== "all"
                  ? t("مسح التصفية", "Clear filters")
                  : isCountry
                    ? t("إضافة بلد", "Add Country")
                    : t("إضافة قارة", "Add Continent")}
              </Button>
            </div>
          )}
        </div>
        <Pagination total={total} page={current} onChange={setPage} />
      </section>
      {country !== undefined && (
        <CountryForm country={country} data={data} onClose={() => setCountry(undefined)} />
      )}
      {continent !== undefined && (
        <ContinentForm continent={continent} onClose={() => setContinent(undefined)} />
      )}
      <Dialog
        open={!!deletion}
        onOpenChange={(v) => {
          if (!v && !busy) setDeletion(null);
        }}
      >
        <DialogContent dir={dir}>
          <DialogTitle className="text-start">
            {isAr ? `حذف ${deletion?.name}؟` : `Archive ${deletion?.name}?`}
          </DialogTitle>
          <DialogDescription className="text-start">
            {t(
              "سيُزال السجل من القائمة مع الاحتفاظ ببياناته وروابطه في الأرشيف.",
              "This record will be removed from the list while keeping its data and links archived.",
            )}
            {!isCountry
              ? t(" لن تُحذف البلدان المرتبطة به.", " Linked countries will not be deleted.")
              : ""}
          </DialogDescription>
          <div className="flex justify-end gap-3">
            <Button variant="outline" disabled={busy} onClick={() => setDeletion(null)}>
              {t("إلغاء", "Cancel")}
            </Button>
            <Button variant="destructive" disabled={busy} onClick={() => void remove()}>
              <Trash2 />
              {busy ? t("جارٍ الحذف…", "Archiving…") : t("تأكيد الحذف", "Confirm Archive")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Shell>
  );
}
