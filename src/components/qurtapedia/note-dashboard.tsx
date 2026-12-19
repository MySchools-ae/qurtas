import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Pencil, Trash2, Search, Image, Eye, EyeOff, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Shell } from "@/components/geography/shell";
import { CountrySelect } from "@/components/geography/country-select";
import { Pagination } from "@/components/geography/pagination";
import { pageItems, type Country } from "@/lib/geography";
import { compareAdminNotes, noteAdminSort, type Banknote, type NoteAdminSort } from "@/lib/qurtapedia";
import { getRouteApi } from "@tanstack/react-router";
const route = getRouteApi("/_authenticated/qurtapedia-admin");
import { changeNote } from "@/lib/qurtapedia.functions";
import { useLang } from "@/lib/i18n";
import { toast } from "sonner";
import { NoteForm } from "./note-form";
import type { SouqHeadline } from "@/lib/souq";
export function NoteDashboard({ notes, countries, headlines }: { notes: Banknote[]; countries: Country[]; headlines: SouqHeadline[] }) {
  const { t, pick } = useLang();
  const params = route.useSearch();
  const navigate = route.useNavigate();
  const search = params.q || "", country = params.country || "", year = params.year || "", visibility = params.visibility || "";
  const sort = noteAdminSort(params.sort), descending = params.direction === "desc";
  const page = Math.max(1, Math.floor(params.page || 1));
  const update = (next: Partial<typeof params>) => void navigate({ search: (prev) => ({ ...prev, ...next }) });
  const setPage = (page: number) => update({ page });
  const countryName = (note: Banknote) => {
    const country = countries.find((item) => item.id === note.country_id);
    return pick(country?.name_ar, country?.name_en) || "";
  };
  function sortColumn(key: NoteAdminSort) {
    update({ sort: key, direction: sort === key && !descending ? "desc" : "asc", page: 1 });
  }
  const cache = useQueryClient(),
    change = useServerFn(changeNote);
  const [editing, setEditing] = useState<Banknote | null | undefined>(undefined),
    [deleting, setDeleting] = useState<Banknote | null>(null),
    [busy, setBusy] = useState(false);
  const rows = notes
    .filter(
      (n) =>
        (!country || n.country_id === Number(country)) &&
        (!year || n.year_released === Number(year)) &&
        (!visibility || n.published === (visibility === "show")) &&
        [n.q_id, n.pick_id, n.name_ar, n.name_en, n.tags].some((v) =>
          v?.toLowerCase().includes(search.toLowerCase()),
        ),
    )
    .sort((a, b) => compareAdminNotes(a, b, sort, countryName) * (descending ? -1 : 1));
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / 25)));
  async function refresh() {
    await cache.invalidateQueries({ queryKey: ["qurtapedia"] });
  }
  async function toggle(note: Banknote) {
    setBusy(true);
    try {
      await change({ data: { id: note.id, published: !note.published } });
      await refresh();
    } catch {
      toast.error(t("تعذر تغيير العرض", "Could not change visibility"));
    } finally {
      setBusy(false);
    }
  }
  async function archive() {
    if (!deleting) return;
    setBusy(true);
    try {
      await change({ data: { id: deleting.id, archive: true } });
      await refresh();
      setDeleting(null);
      toast.success(t("تمت أرشفة العملة", "Banknote archived"));
    } catch {
      toast.error(t("تعذرت الأرشفة", "Could not archive"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Shell active="qurtapedia">
      {editing !== undefined ? (
        <NoteForm
          note={editing}
          countries={countries}
          headlines={headlines}
          onCancel={() => setEditing(undefined)}
          onSaved={async () => {
            await refresh();
            setEditing(undefined);
          }}
        />
      ) : (
        <>
          <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs text-gold">
                {t("تهيئة موسوعة قرطاس", "QurtaPedia Setup")}
              </span>
              <h1 className="mt-2 text-3xl font-bold">{t("موسوعة قرطاس", "QurtaPedia")}</h1>
            </div>
            <Button onClick={() => setEditing(null)}>
              <Plus />
              {t("إضافة عملة ورقية", "Add Banknote")}
            </Button>
          </div>
          <div className="mb-8 grid gap-3 sm:grid-cols-3">
            {[
              [t("العملات المسجلة", "Banknotes"), notes.length, Image],
              [t("المعروضة", "Published"), notes.filter((n) => n.published).length, Eye],
              [t("المحجوبة", "Hidden"), notes.filter((n) => !n.published).length, EyeOff],
            ].map(([label, value, Icon]) => (
              <div key={String(label)} className="stat-item">
                <div>
                  <span className="text-sm text-muted-foreground">{String(label)}</span>
                  <strong className="mt-3 block text-3xl">{String(value)}</strong>
                </div>
                <span className="stat-icon text-primary">
                  {typeof Icon !== "string" && typeof Icon !== "number" && Icon && (
                    <Icon className="size-5" />
                  )}
                </span>
              </div>
            ))}
          </div>
          <section className="border-t">
            <div className="flex flex-wrap gap-3 py-5">
              <div className="relative min-w-48 flex-1">
                <Search className="absolute start-3 top-3 size-4 text-muted-foreground" />
                <Input
                  aria-label={t("البحث في العملات", "Search banknotes")}
                  className="ps-10"
                  placeholder={t("المعرّف، Pick، الاسم، الوسوم…", "ID, Pick, name, tags…")}
                  value={search}
                  onChange={(e) => {
                    update({ q: e.target.value, page: 1 });
                  }}
                />
              </div>
              <CountrySelect
                variant="filter"
                className="min-w-48"
                ariaLabel={t("تصفية البلد", "Filter country")}
                allLabel={t("جميع البلدان", "All Countries")}
                placeholder={t("جميع البلدان", "All Countries")}
                searchPlaceholder={t("ابحث عن البلد…", "Search country…")}
                emptyLabel={t("لا توجد بلدان مطابقة", "No matching countries")}
                countries={countries}
                value={country}
                onChange={(next) => {
                  update({ country: next, page: 1 });
                }}
              />
              <Input
                type="number"
                className="w-32"
                aria-label={t("تصفية السنة", "Filter year")}
                placeholder={t("السنة", "Year")}
                value={year}
                onChange={(e) => {
                  update({ year: e.target.value, page: 1 });
                }}
              />
              <select
                className="filter-control"
                aria-label={t("تصفية العرض", "Filter visibility")}
                value={visibility}
                onChange={(e) => {
                  update({ visibility: e.target.value, page: 1 });
                }}
              >
                <option value="">{t("جميع الحالات", "All statuses")}</option>
                <option value="show">{t("معروض", "Published")}</option>
                <option value="hide">{t("محجوب", "Hidden")}</option>
              </select>

            </div>
            <Pagination total={rows.length} page={current} onChange={setPage} />
            <div className="overflow-x-auto border-y">
              <table className="data-table w-full text-start text-sm">
                <thead>
                  <tr>
                    <th>{t("الصورة", "Image")}</th>
                    {([
                      ["q_id", "Q-ID"],
                      ["country", t("البلد", "Country")],
                      ["denomination", t("الفئة", "Value")],
                      ["pick_id", "Pick ID"],
                      ["year_released", t("السنة", "Year")],
                      ["published", t("عرض / حجب", "Visibility")],
                    ] as const).map(([key, label]) => {
                      const active = sort === key;
                      const Icon = active ? (descending ? ArrowDown : ArrowUp) : ArrowUpDown;
                      return (
                        <th key={key} aria-sort={active ? (descending ? "descending" : "ascending") : "none"}>
                          <button type="button" className="inline-flex items-center gap-1 whitespace-nowrap rounded-sm focus-visible:outline-2 focus-visible:outline-ring"
                            aria-label={t(`ترتيب حسب ${label}`, `Sort by ${label}`)} onClick={() => sortColumn(key)}>
                            {label}<Icon aria-hidden="true" className="size-3 shrink-0" />
                          </button>
                        </th>
                      );
                    })}
                    <th>{t("إجراءات", "Actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems(rows, current).map((note) => (
                    <tr key={note.id}>
                      <td>
                        {note.front_face ? (
                          <img
                            src={note.front_face}
                            alt={note.q_id}
                            className="h-14 w-24 object-contain"
                          />
                        ) : (
                          <Image className="size-8 text-muted-foreground" />
                        )}
                      </td>
                      <td className="whitespace-nowrap">
                        <span dir="ltr" className="inline-block">
                          {note.q_id}
                        </span>
                      </td>
                      <td>
                        {pick(
                          countries.find((c) => c.id === note.country_id)?.name_ar,
                          countries.find((c) => c.id === note.country_id)?.name_en,
                        )}
                      </td>
                      <td>
                        {note.denomination} {pick(note.unit_ar, note.unit_en)}
                      </td>
                      <td>{note.pick_id}</td>
                      <td>{note.year_released}</td>
                      <td>
                        <Switch
                          dir="ltr"
                          aria-label={t(`عرض ${note.q_id}`, `Show ${note.q_id}`)}
                          checked={note.published}
                          disabled={busy}
                          onCheckedChange={() => void toggle(note)}
                        />
                      </td>
                      <td>
                        <div className="flex">
                          <Button
                            size="icon"
                            variant="ghost"
                            title={t("تعديل العملة", "Edit banknote")}
                            aria-label={t(`تعديل ${note.q_id}`, `Edit ${note.q_id}`)}
                            onClick={() => setEditing(note)}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            title={t("أرشفة العملة", "Archive banknote")}
                            aria-label={t(`أرشفة ${note.q_id}`, `Archive ${note.q_id}`)}
                            onClick={() => setDeleting(note)}
                          >
                            <Trash2 />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!rows.length && (
                <div className="py-14 text-center">
                  <Image className="mx-auto mb-3 size-9 text-muted-foreground" />
                  <p className="text-muted-foreground">
                    {t("لا توجد عملات مطابقة", "No matching banknotes")}
                  </p>
                </div>
              )}
            </div>
            <Pagination total={rows.length} page={current} onChange={setPage} />
          </section>
        </>
      )}
      <Dialog
        open={!!deleting}
        onOpenChange={(open) => {
          if (!open && !busy) setDeleting(null);
        }}
      >
        <DialogContent>
          <DialogTitle>{t("أرشفة العملة؟", "Archive banknote?")}</DialogTitle>
          <DialogDescription>
            {deleting?.q_id} ·{" "}
            {t(
              "ستختفي من الموسوعة مع الاحتفاظ ببياناتها.",
              "It will be hidden while its data is retained.",
            )}
          </DialogDescription>
          <Button variant="destructive" disabled={busy} onClick={() => void archive()}>
            {t("تأكيد الأرشفة", "Confirm archive")}
          </Button>
        </DialogContent>
      </Dialog>
    </Shell>
  );
}
