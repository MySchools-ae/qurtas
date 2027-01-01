import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BookOpen, FileText, Search, X } from "lucide-react";
import { getAlbumSummary } from "@/lib/album.functions";
import { ALBUM_PAGE_SIZE } from "@/lib/album";
import { publicNotesOptions } from "@/lib/qurtapedia.queries";
import { formatDay } from "@/lib/membership";
import { BanknoteSelect } from "@/components/souq/banknote-select";
import { Pagination } from "@/components/geography/pagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLang } from "@/lib/i18n";

/** Administrator tab: who keeps an album, how large it is, and who owns a given banknote. */
export function AdminAlbums() {
  const { t } = useLang();
  const fetchSummary = useServerFn(getAlbumSummary);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [note, setNote] = useState(0);
  const [page, setPage] = useState(1);
  const { data: notes = [] } = useQuery(publicNotesOptions);
  const { data, isPending, isError } = useQuery({
    queryKey: ["album", "admin", search, note, page],
    queryFn: () => fetchSummary({ data: { search, note: note || null, page } }),
  });
  const selected = notes.find((n) => n.id === note);
  const columns = note ? 9 : 8;
  function submit(event: FormEvent) {
    event.preventDefault();
    setSearch(draft.trim());
    setPage(1);
  }
  return (
    <div className="space-y-4 pt-4" data-testid="admin-albums">
      <p className="text-sm text-muted-foreground">
        {t(
          "كل عضو أضاف عملات إلى «ألبوم عملاتي». اختر عملة من الموسوعة لعرض الأعضاء الذين يملكونها والكمية لدى كل عضو.",
          "Every member who added banknotes to “My Album”. Choose an encyclopedia banknote to list the members who own it and how many each holds.",
        )}
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        <form onSubmit={submit} className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            className="ps-9"
            aria-label={t("البحث عن عضو", "Search members")}
            placeholder={t("رقم العضوية أو الاسم أو البريد ثم Enter", "Membership no., name or email, then Enter")}
          />
        </form>
        <div className="flex gap-2">
          <div className="min-w-0 flex-1">
            <BanknoteSelect
              notes={notes}
              value={note}
              onChange={(id) => {
                setNote(id);
                setPage(1);
              }}
            />
          </div>
          {note > 0 && (
            <Button
              variant="outline"
              size="icon"
              aria-label={t("إلغاء تحديد العملة", "Clear banknote")}
              title={t("إلغاء تحديد العملة", "Clear banknote")}
              onClick={() => {
                setNote(0);
                setPage(1);
              }}
            >
              <X />
            </Button>
          )}
        </div>
      </div>
      {selected && (
        <p className="text-sm font-medium">
          {t("الأعضاء الذين يملكون", "Members who own")} <bdi dir="ltr" className="text-gold">{selected.q_id}</bdi>
          {data ? ` — ${data.total}` : ""}
        </p>
      )}
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full min-w-[820px] text-xs">
          <thead className="border-b bg-muted/50 text-muted-foreground">
            <tr>
              <th className="p-3 text-start">{t("رقم العضوية", "Membership no.")}</th>
              <th className="p-3 text-start">{t("المستوى", "Level")}</th>
              <th className="p-3 text-start">{t("الاسم", "Name")}</th>
              {note > 0 && <th className="p-3 text-center">{t("الكمية من هذه العملة", "Quantity of this banknote")}</th>}
              <th className="p-3 text-center">{t("مجموع العملات", "Total banknotes")}</th>
              <th className="p-3 text-center">{t("إجمالي القطع", "Total pieces")}</th>
              <th className="p-3 text-center">{t("عدد الدول", "Countries")}</th>
              <th className="p-3 text-start">{t("آخر إضافة", "Last added")}</th>
              <th className="p-3 text-start">{t("الألبوم", "Album")}</th>
            </tr>
          </thead>
          <tbody>
            {data?.rows.map((m) => (
              <tr key={m.id} className="border-b last:border-0" data-testid="admin-album-row">
                <td className="p-3 font-bold"><bdi dir="ltr">{m.member_no}</bdi></td>
                <td className="p-3">{m.tier_level}</td>
                <td className="p-3">
                  {m.full_name || "—"}
                  <span className="block text-muted-foreground"><bdi dir="ltr">{m.email}</bdi></span>
                </td>
                {note > 0 && <td className="p-3 text-center text-base font-extrabold text-gold">{m.note_quantity}</td>}
                <td className="p-3 text-center font-bold">{m.notes}</td>
                <td className="p-3 text-center">{m.pieces}</td>
                <td className="p-3 text-center">{m.countries}</td>
                <td className="p-3">{formatDay(m.last_added)}</td>
                <td className="p-3">
                  <span className="flex flex-wrap gap-1">
                    <Button asChild variant="outline" size="sm">
                      <Link to="/my-album" search={{ member: m.id }}>
                        <BookOpen />
                        {t("تصفح", "Browse")}
                      </Link>
                    </Button>
                    <Button asChild variant="outline" size="sm">
                      <Link to="/album-print" search={{ member: m.id }}>
                        <FileText />
                        PDF
                      </Link>
                    </Button>
                  </span>
                </td>
              </tr>
            ))}
            {isPending && (
              <tr><td colSpan={columns} className="p-8 text-center text-muted-foreground">{t("جاري التحميل…", "Loading…")}</td></tr>
            )}
            {isError && (
              <tr><td colSpan={columns} className="p-8 text-center text-destructive">{t("تعذر تحميل الألبومات.", "Could not load the albums.")}</td></tr>
            )}
            {data && data.rows.length === 0 && (
              <tr>
                <td colSpan={columns} className="p-8 text-center text-muted-foreground">
                  {note
                    ? t("لا يملك أي عضو هذه العملة في ألبومه.", "No member has this banknote in an album.")
                    : t("لم يضف أي عضو عملات إلى ألبومه بعد.", "No member has added banknotes to an album yet.")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {data && data.total > ALBUM_PAGE_SIZE && <Pagination total={data.total} page={page} onChange={setPage} />}
    </div>
  );
}
