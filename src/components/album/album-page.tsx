import { useEffect, useState } from "react";
import { getRouteApi, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BookOpen, FileText, Globe2, Image as ImageIcon, Layers, LayoutGrid, Minus, Plus, Rows3, Search, Trash2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { albumOptions } from "@/lib/album.queries";
import { setAlbumItem, updateAlbumItem } from "@/lib/album.functions";
import {
  ALBUM_CONDITIONS,
  ALBUM_CONDITION_LABELS,
  ALBUM_NOTE_MAX,
  ALBUM_QUANTITY_MAX,
  albumCondition,
  albumImage,
  albumStats,
  sortAlbum,
  type AlbumCondition,
  type AlbumEntry,
} from "@/lib/album";
import { publicGeographyOptions } from "@/lib/geography.queries";
import { countryName, countrySearchNames, pageItems } from "@/lib/geography";
import { normalizeSearchText } from "@/lib/site-search";
import { CountryFlag, CountrySelect } from "@/components/geography/country-select";
import { Pagination } from "@/components/geography/pagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useLang } from "@/lib/i18n";

const route = getRouteApi("/_authenticated/my-album");
const NO_CONDITION = "none";

function noteTitle(entry: AlbumEntry, pick: (ar: string | null | undefined, en: string | null | undefined) => string) {
  const n = entry.banknote;
  return pick(n.name_ar, n.name_en) || `${n.denomination} ${pick(n.unit_ar, n.unit_en)}`;
}

export function AlbumPage() {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const { data: album } = useSuspenseQuery(albumOptions(search.member));
  const { data: geography } = useSuspenseQuery(publicGeographyOptions);
  const { lang, t, pick, dir } = useLang();
  const queryClient = useQueryClient();
  const removeFn = useServerFn(setAlbumItem);
  const [removing, setRemoving] = useState<AlbumEntry | null>(null);
  const [query, setQuery] = useState(search.q ?? "");
  useEffect(() => setQuery(search.q ?? ""), [search.q]);
  const remove = useMutation({
    mutationFn: (noteId: number) => removeFn({ data: { note_id: noteId, in_album: false } }),
    onSuccess: () => {
      toast.success(t("حُذفت العملة من ألبوم عملاتي", "Removed from My Album"));
      setRemoving(null);
      return queryClient.invalidateQueries({ queryKey: ["album"] });
    },
    onError: () => toast.error(t("تعذر حذف العملة، حاول مجدداً", "Could not remove the banknote, please try again")),
  });

  if (!album) {
    return <p className="py-16 text-center text-muted-foreground">{t("هذا العضو غير موجود.", "This member was not found.")}</p>;
  }
  const readOnly = !album.own;
  const countryById = new Map(geography.countries.map((c) => [c.id, c]));
  const nameOf = (id: number) => {
    const c = countryById.get(id);
    return c ? countryName(c, lang) : "";
  };
  const sorted = sortAlbum(album.entries, nameOf, lang);
  const stats = albumStats(album.entries);
  const albumCountries = geography.countries.filter((c) => album.entries.some((e) => e.banknote.country_id === c.id));
  const needle = normalizeSearchText(search.q ?? "");
  const rows = sorted.filter((e) => {
    if (search.country && e.banknote.country_id !== search.country) return false;
    if (!needle) return true;
    const c = countryById.get(e.banknote.country_id);
    return [e.banknote.q_id, e.banknote.pick_id, e.banknote.name_ar, e.banknote.name_en, String(e.banknote.year_released), e.note, ...(c ? countrySearchNames(c) : [])]
      .some((value) => normalizeSearchText(value ?? "").includes(needle));
  });
  const pages = Math.max(1, Math.ceil(rows.length / 25));
  const page = Math.min(search.page ?? 1, pages);
  const view = search.view === "grid" ? "grid" : "table";
  const keep = {
    ...(search.member ? { member: search.member } : {}),
    ...(search.view ? { view: search.view } : {}),
    ...(search.country ? { country: search.country } : {}),
    ...(search.q ? { q: search.q } : {}),
  };
  const printSearch = (mode: "catalog" | "index") => ({
    ...(mode === "index" ? { mode } : {}),
    ...(search.member ? { member: search.member } : {}),
    ...(search.country ? { country: search.country } : {}),
  });
  const selectedCountry = search.country ? countryById.get(search.country) : undefined;

  return (
    <div className="space-y-6" data-testid="album-page">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-2xl font-extrabold md:text-3xl">
            <BookOpen className="size-7 text-gold" />
            {readOnly ? t("ألبوم عملات العضو", "Member album") : t("ألبوم عملاتي", "My Album")}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {readOnly ? (
              <>
                {album.owner.full_name} · <bdi dir="ltr">{album.owner.member_no}</bdi> · {t("عرض للقراءة فقط", "Read-only view")}
              </>
            ) : (
              t(
                "العملات التي حددتها من موسوعة قرطاس. التفاصيل والصور تأتي مباشرة من الموسوعة فتبقى محدثة دائماً.",
                "Banknotes you ticked in QurtaPedia. Details and images come live from the encyclopedia, so they are always current.",
              )
            )}
          </p>
        </div>
        {album.entries.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <Button asChild className="bg-gold text-primary-foreground hover:bg-gold/90">
              <Link to="/album-print" search={printSearch("catalog")}>
                <FileText />
                {t("كتالوج مفصّل PDF", "Detailed catalogue PDF")}
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/album-print" search={printSearch("index")}>
                <Rows3 />
                {t("فهرس مختصر PDF", "Short index PDF")}
              </Link>
            </Button>
          </div>
        )}
      </header>

      <dl className="grid gap-4 sm:grid-cols-3" data-testid="album-stats">
        {[
          { icon: Layers, label: t("مجموع العملات", "Total banknotes"), value: stats.notes, id: "album-stat-notes" },
          { icon: Wallet, label: t("إجمالي القطع", "Total pieces"), value: stats.pieces, id: "album-stat-pieces" },
          { icon: Globe2, label: t("عدد الدول", "Countries"), value: stats.countries, id: "album-stat-countries" },
        ].map((s) => (
          <div key={s.id} className="flex items-center gap-4 rounded-xl border border-gold/40 bg-card p-5">
            <s.icon className="size-8 shrink-0 text-gold" />
            <div>
              <dt className="text-sm text-muted-foreground">{s.label}</dt>
              <dd className="text-3xl font-extrabold" data-testid={s.id}>{s.value}</dd>
            </div>
          </div>
        ))}
      </dl>

      {album.entries.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <p className="text-muted-foreground">
            {readOnly
              ? t("لم يضف هذا العضو أي عملة إلى ألبومه بعد.", "This member has not added any banknote yet.")
              : t(
                  "ألبومك فارغ. افتح موسوعة قرطاس وحدّد مربع «ألبوم عملاتي» تحت أي عملة تملكها.",
                  "Your album is empty. Open QurtaPedia and tick “My Album” under any banknote you own.",
                )}
          </p>
          {!readOnly && (
            <Button asChild className="mt-4">
              <Link to="/qurtapedia">{t("تصفح موسوعة قرطاس", "Browse QurtaPedia")}</Link>
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)_auto]">
            <form
              className="relative"
              onSubmit={(event) => {
                event.preventDefault();
                const { q: _q, ...rest } = keep;
                void navigate({ to: ".", search: { ...rest, ...(query.trim() ? { q: query.trim() } : {}) } });
              }}
            >
              <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="ps-9"
                aria-label={t("البحث في الألبوم", "Search the album")}
                placeholder={t("ابحث بالبلد أو الرمز أو السنة ثم Enter", "Search by country, code or year, then Enter")}
              />
            </form>
            <CountrySelect
              countries={albumCountries}
              value={search.country ? String(search.country) : ""}
              onChange={(value) => {
                const { country: _country, ...rest } = keep;
                void navigate({ to: ".", search: { ...rest, ...(value ? { country: Number(value) } : {}) } });
              }}
              ariaLabel={t("تصفية حسب البلد", "Filter by country")}
              placeholder={t("كل بلدان الألبوم", "All album countries")}
              searchPlaceholder={t("ابحث عن بلد", "Search country")}
              emptyLabel={t("لا توجد بلدان مطابقة", "No matching countries")}
              allLabel={t("كل بلدان الألبوم", "All album countries")}
              variant="filter"
            />
            <div className="flex gap-1" role="group" aria-label={t("طريقة العرض", "View")}>
              <Button
                variant={view === "table" ? "default" : "outline"}
                size="icon"
                aria-pressed={view === "table"}
                aria-label={t("عرض الجدول", "Table view")}
                title={t("عرض الجدول", "Table view")}
                onClick={() => {
                  const { view: _view, ...rest } = keep;
                  void navigate({ to: ".", search: rest });
                }}
              >
                <Rows3 />
              </Button>
              <Button
                variant={view === "grid" ? "default" : "outline"}
                size="icon"
                aria-pressed={view === "grid"}
                aria-label={t("الألبوم المصوّر", "Picture album")}
                title={t("الألبوم المصوّر", "Picture album")}
                onClick={() => void navigate({ to: ".", search: { ...keep, view: "grid" } })}
              >
                <LayoutGrid />
              </Button>
            </div>
          </div>
          {selectedCountry && (
            <p className="text-sm text-muted-foreground">
              {t(
                `يُطبع ملف PDF لعملات ${countryName(selectedCountry, lang)} فقط ما دامت التصفية مفعّلة.`,
                `The PDF covers only ${countryName(selectedCountry, lang)} while this filter is on.`,
              )}
            </p>
          )}

          {rows.length === 0 ? (
            <p className="py-12 text-center text-muted-foreground">{t("لا توجد عملات مطابقة في الألبوم.", "No matching banknotes in the album.")}</p>
          ) : view === "grid" ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" data-testid="album-grid">
              {pageItems(rows, page).map((e) => {
                const c = countryById.get(e.banknote.country_id);
                return (
                  <article key={e.note_id} className="relative overflow-hidden rounded-md border bg-card">
                    <span className="absolute end-3 top-3 z-10 rounded-full bg-gold px-2.5 py-1 text-xs font-bold text-primary-foreground" title={t("الكمية", "Quantity")}>
                      <bdi dir="ltr">×{e.quantity}</bdi>
                    </span>
                    <Link to="/qurtapedia/$slug" params={{ slug: e.banknote.slug }} className="block">
                      <div className="bg-muted">
                        {e.banknote.front_face ? (
                          <img src={albumImage(e.banknote.front_face, 640)} alt="" loading="lazy" className="aspect-[2/1] w-full object-contain p-3" />
                        ) : (
                          <div className="flex aspect-[2/1] items-center justify-center"><ImageIcon className="size-10 text-muted-foreground" /></div>
                        )}
                      </div>
                      <div className="space-y-2 p-4">
                        <h2 className="text-lg font-bold">{noteTitle(e, pick)}</h2>
                        <p className="flex items-center gap-2 text-sm text-muted-foreground">
                          {c && <CountryFlag country={c} />}
                          {nameOf(e.banknote.country_id)} · {e.banknote.year_released}
                        </p>
                        <p className="break-all text-sm text-gold"><span dir="ltr" className="inline-block">{e.banknote.q_id}</span></p>
                        {(e.condition || e.note) && (
                          <p className="text-xs text-muted-foreground">
                            {e.condition && pick(ALBUM_CONDITION_LABELS[e.condition].ar, ALBUM_CONDITION_LABELS[e.condition].en)}
                            {e.condition && e.note && " · "}
                            {e.note}
                          </p>
                        )}
                      </div>
                    </Link>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="relative overflow-x-auto rounded-md border bg-card">
              {/* `relative` keeps screen-reader-only labels inside the scroll area, so the page never scrolls sideways on phones. */}
              <table className="w-full min-w-[860px] text-sm" data-testid="album-table">
                <thead className="border-b bg-muted/50 text-muted-foreground">
                  <tr>
                    <th className="w-24 p-3 text-center font-medium">{t("الصورة", "Image")}</th>
                    <th className="p-3 text-start font-medium">{t("البلد", "Country")}</th>
                    <th className="p-3 text-start font-medium">{t("العملة", "Banknote")}</th>
                    <th className="p-3 text-center font-medium">{t("السنة", "Year")}</th>
                    <th className="p-3 text-center font-medium">Q-ID</th>
                    <th className="p-3 text-center font-medium">{t("الكمية", "Quantity")}</th>
                    <th className="p-3 text-start font-medium">{t("الحالة", "Condition")}</th>
                    <th className="p-3 text-start font-medium">{t("ملاحظة", "Note")}</th>
                    {!readOnly && <th className="w-12 p-3"><span className="sr-only">{t("حذف", "Remove")}</span></th>}
                  </tr>
                </thead>
                <tbody>
                  {pageItems(rows, page).map((e) => {
                    const c = countryById.get(e.banknote.country_id);
                    return (
                      <AlbumRow
                        key={e.note_id}
                        entry={e}
                        title={noteTitle(e, pick)}
                        country={nameOf(e.banknote.country_id)}
                        flag={c ? <CountryFlag country={c} /> : null}
                        readOnly={readOnly}
                        onRemove={() => setRemoving(e)}
                      />
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <Pagination
            total={rows.length}
            page={page}
            onChange={(target) => void navigate({ to: ".", search: { ...keep, ...(target > 1 ? { page: target } : {}) } })}
          />
        </>
      )}

      <AlertDialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent dir={dir}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("حذف العملة من ألبوم عملاتي؟", "Remove this banknote from My Album?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {removing && (
                <>
                  {noteTitle(removing, pick)} · <bdi dir="ltr">{removing.banknote.q_id}</bdi>.{" "}
                  {t("ستُحذف الكمية والملاحظة معها، وتبقى العملة في موسوعة قرطاس.", "Its quantity and note are removed too; the banknote stays in QurtaPedia.")}
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("تراجع", "Cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={remove.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (removing) remove.mutate(removing.note_id);
              }}
            >
              {t("حذف من الألبوم", "Remove from album")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function AlbumRow({
  entry,
  title,
  country,
  flag,
  readOnly,
  onRemove,
}: {
  entry: AlbumEntry;
  title: string;
  country: string;
  flag: React.ReactNode;
  readOnly: boolean;
  onRemove: () => void;
}) {
  const { t, pick, dir } = useLang();
  const queryClient = useQueryClient();
  const saveFn = useServerFn(updateAlbumItem);
  const [quantity, setQuantity] = useState(String(entry.quantity));
  const [note, setNote] = useState(entry.note);
  useEffect(() => setQuantity(String(entry.quantity)), [entry.quantity]);
  useEffect(() => setNote(entry.note), [entry.note]);
  const save = useMutation({
    mutationFn: (patch: { quantity?: number; condition?: AlbumCondition; note?: string }) =>
      saveFn({ data: { note_id: entry.note_id, ...patch } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["album", "detail"] }),
    onError: () => {
      setQuantity(String(entry.quantity));
      setNote(entry.note);
      toast.error(t("تعذر حفظ التعديل، حاول مجدداً", "Could not save the change, please try again"));
    },
  });
  function commitQuantity(raw: string | number) {
    const parsed = Math.round(Number(raw));
    const next = Number.isFinite(parsed) ? Math.min(ALBUM_QUANTITY_MAX, Math.max(1, parsed)) : entry.quantity;
    setQuantity(String(next));
    if (next !== entry.quantity) save.mutate({ quantity: next });
  }
  const n = entry.banknote;
  const conditionLabel = (c: AlbumCondition) => pick(ALBUM_CONDITION_LABELS[c].ar, ALBUM_CONDITION_LABELS[c].en);
  return (
    <tr className="border-b last:border-0" data-testid="album-row">
      <td className="p-2 text-center">
        <Link to="/qurtapedia/$slug" params={{ slug: n.slug }} className="inline-flex" aria-label={t(`عرض تفاصيل ${n.q_id}`, `View ${n.q_id} details`)}>
          {n.front_face ? (
            <img src={albumImage(n.front_face, 240)} alt="" loading="lazy" className="h-12 w-24 object-contain" />
          ) : (
            <ImageIcon className="size-8 text-muted-foreground" />
          )}
        </Link>
      </td>
      <td className="p-3">
        <span className="flex items-center gap-2">{flag}{country || "—"}</span>
      </td>
      <td className="p-3 font-medium">{title}</td>
      <td className="p-3 text-center">{n.year_released}</td>
      <td className="whitespace-nowrap p-3 text-center text-gold">
        <Link to="/qurtapedia/$slug" params={{ slug: n.slug }} dir="ltr" className="inline-block hover:text-primary">{n.q_id}</Link>
      </td>
      <td className="p-3 text-center">
        {readOnly ? (
          <bdi dir="ltr" className="font-bold">{entry.quantity}</bdi>
        ) : (
          <span dir="ltr" className="inline-flex items-center gap-1">
            <Button variant="outline" size="icon" className="size-7" disabled={save.isPending || entry.quantity <= 1} aria-label={t("إنقاص الكمية", "Decrease quantity")} onClick={() => commitQuantity(entry.quantity - 1)}>
              <Minus className="size-3" />
            </Button>
            <Input
              dir="ltr"
              inputMode="numeric"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value.replace(/[^\d]/g, "").slice(0, 4))}
              onBlur={() => commitQuantity(quantity)}
              onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
              aria-label={t(`الكمية من ${n.q_id}`, `Quantity of ${n.q_id}`)}
              className="h-7 w-14 px-1 text-center"
            />
            <Button variant="outline" size="icon" className="size-7" disabled={save.isPending || entry.quantity >= ALBUM_QUANTITY_MAX} aria-label={t("زيادة الكمية", "Increase quantity")} onClick={() => commitQuantity(entry.quantity + 1)}>
              <Plus className="size-3" />
            </Button>
          </span>
        )}
      </td>
      <td className="p-3">
        {readOnly ? (
          entry.condition ? conditionLabel(entry.condition) : "—"
        ) : (
          <Select
            dir={dir}
            value={entry.condition || NO_CONDITION}
            onValueChange={(value) => save.mutate({ condition: albumCondition(value === NO_CONDITION ? "" : value) })}
          >
            <SelectTrigger className="h-8 w-36" aria-label={t(`حالة ${n.q_id}`, `Condition of ${n.q_id}`)}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ALBUM_CONDITIONS.map((c) => (
                <SelectItem key={c || NO_CONDITION} value={c || NO_CONDITION}>{conditionLabel(c)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </td>
      <td className="p-3">
        {readOnly ? (
          entry.note || "—"
        ) : (
          <Input
            value={note}
            maxLength={ALBUM_NOTE_MAX}
            onChange={(event) => setNote(event.target.value)}
            onBlur={() => note.trim() !== entry.note && save.mutate({ note: note.trim() })}
            onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
            aria-label={t(`ملاحظة على ${n.q_id}`, `Note on ${n.q_id}`)}
            placeholder={t("ملاحظة خاصة بك", "Your private note")}
            className="h-8 min-w-40"
          />
        )}
      </td>
      {!readOnly && (
        <td className="p-2 text-center">
          <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" aria-label={t(`حذف ${n.q_id} من الألبوم`, `Remove ${n.q_id} from the album`)} title={t("حذف من الألبوم", "Remove from album")} onClick={onRemove}>
            <Trash2 />
          </Button>
        </td>
      )}
    </tr>
  );
}
