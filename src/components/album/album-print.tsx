import { useEffect, useRef, useState } from "react";
import { getRouteApi, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Printer } from "lucide-react";
import { albumOptions } from "@/lib/album.queries";
import { ALBUM_CONDITION_LABELS, albumImage, albumStats, sortAlbum, type AlbumEntry } from "@/lib/album";
import { publicGeographyOptions } from "@/lib/geography.queries";
import { publicSouqOptions } from "@/lib/souq.queries";
import { countryName } from "@/lib/geography";
import { issueTypeLabel } from "@/lib/qurtapedia";
import { displayBanknoteIssueDate } from "@/lib/date";
import { hasDisplayContent } from "@/lib/display-content";
import { formatDay } from "@/lib/membership";
import { SafeArticle } from "@/components/qurtapedia/safe-article";
import { SiteLogo } from "@/components/site-logo";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";

const route = getRouteApi("/_authenticated/album-print");
const INDEX_ROWS = 24;
const COVER_COUNTRIES = 36;

/**
 * Banknote scans are lossless files; browsers embed those uncompressed in a PDF.
 * Re-encoding the medium copy as JPEG in the browser keeps a large album's file small.
 */
function PrintImage({ url, alt, className }: { url: string; alt: string; className: string }) {
  const medium = albumImage(url, 1000);
  const [src, setSrc] = useState("");
  useEffect(() => {
    let cancelled = false;
    let objectUrl = "";
    void (async () => {
      try {
        const response = await fetch(medium);
        if (!response.ok) throw new Error("image unavailable");
        const bitmap = await createImageBitmap(await response.blob());
        const canvas = document.createElement("canvas");
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("canvas unavailable");
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(bitmap, 0, 0);
        bitmap.close();
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.8));
        if (!blob) throw new Error("encode failed");
        objectUrl = URL.createObjectURL(blob);
        if (!cancelled) setSrc(objectUrl);
      } catch {
        // The medium copy still prints; only the file is larger.
        if (!cancelled) setSrc(medium);
      }
    })();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [medium]);
  return src ? (
    <img src={src} alt={alt} className={className} />
  ) : (
    <div data-album-pending="true" className={`${className} min-h-[40mm]`} />
  );
}

function SheetFooter({ page, pages }: { page: number; pages: number }) {
  return (
    <footer className="album-sheet-footer">
      <span>قرطاس للعملات الورقية</span>
      <bdi dir="ltr">{page} / {pages}</bdi>
      <span dir="ltr">Qurtas Banknotes</span>
    </footer>
  );
}

export function AlbumPrint() {
  const search = route.useSearch();
  const { data: album } = useSuspenseQuery(albumOptions(search.member));
  const { data: geography } = useSuspenseQuery(publicGeographyOptions);
  const { data: market } = useSuspenseQuery(publicSouqOptions);
  const { lang, isAr, t, pick, dir } = useLang();
  const root = useRef<HTMLDivElement>(null);
  const [preparing, setPreparing] = useState(false);
  const memberNo = album?.owner.member_no ?? "";
  useEffect(() => {
    if (!memberNo) return;
    const previous = document.title;
    // Browsers suggest the page title as the saved PDF's file name.
    document.title = `Qurtas-Album-${memberNo}`;
    return () => {
      document.title = previous;
    };
  }, [memberNo]);

  if (!album) {
    return <p dir={dir} className="py-16 text-center text-muted-foreground">{t("هذا العضو غير موجود.", "This member was not found.")}</p>;
  }
  const countryById = new Map(geography.countries.map((c) => [c.id, c]));
  const nameOf = (id: number) => {
    const c = countryById.get(id);
    return c ? countryName(c, lang) : "";
  };
  const entries = sortAlbum(
    album.entries.filter((e) => !search.country || e.banknote.country_id === search.country),
    nameOf,
    lang,
  );
  const stats = albumStats(entries);
  const mode = search.mode === "index" ? "index" : "catalog";
  const title = (e: AlbumEntry) =>
    pick(e.banknote.name_ar, e.banknote.name_en) || `${e.banknote.denomination} ${pick(e.banknote.unit_ar, e.banknote.unit_en)}`;
  const conditionLabel = (e: AlbumEntry) =>
    e.condition ? pick(ALBUM_CONDITION_LABELS[e.condition].ar, ALBUM_CONDITION_LABELS[e.condition].en) : "";
  const byCountry = [...new Set(entries.map((e) => e.banknote.country_id))].map((id) => ({
    id,
    name: nameOf(id),
    notes: entries.filter((e) => e.banknote.country_id === id).length,
  }));
  const indexChunks: AlbumEntry[][] = [];
  for (let i = 0; i < entries.length; i += INDEX_ROWS) indexChunks.push(entries.slice(i, i + INDEX_ROWS));
  const pages = 1 + (mode === "index" ? indexChunks.length : entries.length);
  const Back = isAr ? ArrowRight : ArrowLeft;
  const filterCountry = search.country ? nameOf(search.country) : "";

  async function print() {
    setPreparing(true);
    // Wait until every banknote image has been prepared for the file.
    await new Promise<void>((resolve) => {
      const check = () =>
        root.current?.querySelector("[data-album-pending]") ? window.setTimeout(check, 150) : resolve();
      check();
    });
    const images = Array.from(root.current?.querySelectorAll("img") ?? []);
    await Promise.all(
      images.map((img) =>
        img.complete
          ? null
          : new Promise<void>((resolve) => {
              img.addEventListener("load", () => resolve(), { once: true });
              img.addEventListener("error", () => resolve(), { once: true });
            }),
      ),
    );
    setPreparing(false);
    window.print();
  }

  return (
    <div dir={dir} ref={root} className="album-print-root min-h-screen bg-muted" data-testid="album-print">
      {/* Page size applies only while this preview is open; a named page would add a blank last page. */}
      <style>{"@page { size: A4 portrait; margin: 0; }"}</style>
      <div className="sticky top-0 z-20 border-b bg-background/95 print:hidden">
        <div className="home-container flex flex-wrap items-center justify-between gap-3 py-3">
          <Button asChild variant="ghost">
            <Link to="/my-album" search={{ ...(search.member ? { member: search.member } : {}), ...(search.country ? { country: search.country } : {}) }}>
              <Back />
              {t("العودة إلى الألبوم", "Back to the album")}
            </Link>
          </Button>
          <p className="min-w-0 flex-1 text-center text-xs text-muted-foreground">
            {t(
              `معاينة ${pages} صفحة. اضغط الزر ثم اختر «حفظ بتنسيق PDF» للتنزيل، أو اختر طابعتك للطباعة.`,
              `Preview of ${pages} pages. Press the button, then choose “Save as PDF” to download, or pick your printer.`,
            )}
          </p>
          <Button onClick={() => void print()} disabled={preparing || entries.length === 0} className="bg-gold text-primary-foreground hover:bg-gold/90" data-testid="album-print-button">
            <Printer />
            {preparing ? t("جاري تجهيز الصور…", "Preparing images…") : t("تنزيل PDF / طباعة", "Download PDF / Print")}
          </Button>
        </div>
      </div>

      <div className="album-sheets flex flex-col items-center gap-6 overflow-x-auto p-6">
        <section className="album-sheet" data-testid="album-sheet-cover">
          <div className="flex flex-1 flex-col items-center text-center">
            <SiteLogo className="mt-[18mm] h-[26mm]" />
            <h1 className="mt-[12mm] text-[30pt] font-extrabold text-gold">{t("ألبوم عملاتي", "My Banknote Album")}</h1>
            <p className="mt-[3mm] text-[12pt] album-muted">
              {mode === "index" ? t("فهرس مختصر", "Short index") : t("كتالوج مفصّل", "Detailed catalogue")}
              {filterCountry && ` · ${filterCountry}`}
            </p>
            <p className="mt-[12mm] text-[18pt] font-bold">{album.owner.full_name}</p>
            <p className="mt-[2mm] text-[12pt] album-muted">
              {t("رقم العضوية", "Membership no.")} <bdi dir="ltr" className="font-bold">{album.owner.member_no}</bdi>
            </p>
            <dl className="mt-[14mm] grid w-full grid-cols-3 gap-[5mm]">
              {[
                [t("مجموع العملات", "Total banknotes"), stats.notes],
                [t("إجمالي القطع", "Total pieces"), stats.pieces],
                [t("عدد الدول", "Countries"), stats.countries],
              ].map(([label, value]) => (
                <div key={String(label)} className="rounded-[3mm] border border-gold/60 p-[5mm]">
                  <dt className="text-[10pt] album-muted">{label}</dt>
                  <dd className="mt-[1mm] text-[24pt] font-extrabold">{value}</dd>
                </div>
              ))}
            </dl>
            {byCountry.length > 1 && (
              <ul className="mt-[10mm] grid w-full grid-cols-3 gap-x-[6mm] gap-y-[1.5mm] text-start text-[9.5pt]">
                {byCountry.slice(0, COVER_COUNTRIES).map((c) => (
                  <li key={c.id} className="flex justify-between gap-2 border-b album-rule pb-[1mm]">
                    <span className="truncate">{c.name}</span>
                    <bdi dir="ltr" className="album-muted">{c.notes}</bdi>
                  </li>
                ))}
                {byCountry.length > COVER_COUNTRIES && (
                  <li className="album-muted">{t(`و${byCountry.length - COVER_COUNTRIES} دولة أخرى`, `and ${byCountry.length - COVER_COUNTRIES} more countries`)}</li>
                )}
              </ul>
            )}
            <p className="mt-auto pb-[6mm] text-[10pt] album-muted">
              {t("تاريخ الإصدار", "Generated on")} <bdi dir="ltr">{formatDay(new Date())}</bdi>
            </p>
          </div>
          <SheetFooter page={1} pages={pages} />
        </section>

        {mode === "index"
          ? indexChunks.map((chunk, i) => (
              <section key={i} className="album-sheet" data-testid="album-sheet-index">
                <h2 className="mb-[4mm] text-[13pt] font-bold text-gold">{t("فهرس الألبوم", "Album index")}</h2>
                <table className="w-full border-collapse text-[9pt]">
                  <thead>
                    <tr className="border-b-2 border-gold text-start">
                      <th className="w-[8mm] py-[1.5mm] text-start font-bold">#</th>
                      <th className="py-[1.5mm] text-start font-bold">{t("البلد", "Country")}</th>
                      <th className="py-[1.5mm] text-start font-bold">{t("العملة", "Banknote")}</th>
                      <th className="py-[1.5mm] text-center font-bold">{t("السنة", "Year")}</th>
                      <th className="py-[1.5mm] text-center font-bold">Pick</th>
                      <th className="py-[1.5mm] text-center font-bold">Q-ID</th>
                      <th className="py-[1.5mm] text-center font-bold">{t("الكمية", "Qty")}</th>
                      <th className="py-[1.5mm] text-start font-bold">{t("الحالة / ملاحظة", "Condition / note")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {chunk.map((e, row) => (
                      <tr key={e.note_id} className="border-b album-rule align-top">
                        <td className="py-[1.7mm] album-muted">{i * INDEX_ROWS + row + 1}</td>
                        <td className="py-[1.7mm] pe-[2mm]">{nameOf(e.banknote.country_id)}</td>
                        <td className="py-[1.7mm] pe-[2mm]">{title(e)}</td>
                        <td className="py-[1.7mm] text-center">{e.banknote.year_released}</td>
                        <td className="py-[1.7mm] text-center"><bdi dir="ltr">{e.banknote.pick_id || "—"}</bdi></td>
                        <td className="whitespace-nowrap py-[1.7mm] text-center"><bdi dir="ltr">{e.banknote.q_id}</bdi></td>
                        <td className="py-[1.7mm] text-center font-bold">{e.quantity}</td>
                        <td className="max-w-[42mm] truncate py-[1.7mm]">{[conditionLabel(e), e.note].filter(Boolean).join(" · ")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <SheetFooter page={i + 2} pages={pages} />
              </section>
            ))
          : entries.map((e, i) => {
              const n = e.banknote;
              const country = countryById.get(n.country_id);
              const specs = [
                ["Pick ID", n.pick_id],
                [t("سنة الإصدار", "Issue Year"), n.year_released],
                [t("تاريخ الإصدار", "Issue Date"), displayBanknoteIssueDate(n)],
                [t("الفئة", "Denomination"), `${n.denomination} ${pick(n.unit_ar, n.unit_en)}`],
                [t("الخامة", "Material"), pick(n.material_ar, n.material_en)],
                [t("الأبعاد", "Dimensions"), n.dimensions],
                [t("دار الطباعة", "Printer"), pick(n.printer, n.printer_en)],
                [t("نوع الإصدار", "Issue Type"), issueTypeLabel(n.issue_type, isAr, market.headlines)],
                [t("التواقيع", "Signatures"), pick(n.signatures_ar, n.signatures_en)],
              ].filter(([, value]) => hasDisplayContent(value));
              const texts = [
                [t("تفاصيل الوجه الأمامي", "Front Info"), pick(n.front_info_ar, n.front_info_en)],
                [t("تفاصيل الوجه الخلفي", "Back Info"), pick(n.back_info_ar, n.back_info_en)],
                [t("العلامة المائية والأمان", "Watermark & Security"), pick(n.watermark_ar, n.watermark_en)],
              ].filter(([, content]) => hasDisplayContent(content));
              const faces = [
                [n.front_face, t("الوجه الأمامي", "Front Face")],
                [n.back_face, t("الوجه الخلفي", "Back Face")],
              ].filter(([url]) => url);
              return (
                <section key={e.note_id} className="album-sheet" data-testid="album-sheet-note">
                  <header className="flex items-end justify-between gap-[5mm] border-b-2 border-gold pb-[3mm]">
                    <div className="min-w-0">
                      <p className="flex items-center gap-[2mm] text-[11pt] album-muted">
                        {country?.flag_image && <img src={country.flag_image} alt="" className="h-[4.5mm] w-[7mm] object-contain" />}
                        {nameOf(n.country_id)}
                      </p>
                      <h2 className="mt-[1mm] text-[18pt] font-extrabold leading-tight">{title(e)}</h2>
                    </div>
                    <bdi dir="ltr" className="shrink-0 text-[11pt] font-bold text-gold">{n.q_id}</bdi>
                  </header>
                  <div className={`mt-[5mm] grid gap-[4mm] ${faces.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
                    {faces.map(([url, label]) => (
                      <figure key={label} className="text-center">
                        <PrintImage url={url ?? ""} alt={label ?? ""} className="mx-auto h-auto max-h-[62mm] w-auto max-w-full object-contain" />
                        <figcaption className="mt-[1mm] text-[8.5pt] album-muted">{label}</figcaption>
                      </figure>
                    ))}
                  </div>
                  <dl className="mt-[5mm] grid grid-cols-3 gap-x-[5mm] gap-y-[3mm] border-y album-rule py-[4mm] text-[10pt]">
                    {specs.map(([label, value]) => (
                      <div key={String(label)} className="min-w-0">
                        <dt className="text-[8.5pt] album-muted">{label}</dt>
                        <dd className="font-bold break-words">{value}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-[4mm] min-h-0 flex-1 space-y-[3mm] overflow-hidden">
                    {texts.map(([label, content]) => (
                      <div key={label}>
                        <h3 className="text-[10.5pt] font-bold text-gold">{label}</h3>
                        <SafeArticle html={content ?? ""} />
                      </div>
                    ))}
                  </div>
                  <dl className="mb-[4mm] mt-[3mm] grid grid-cols-[auto_auto_1fr] gap-x-[8mm] rounded-[2mm] border border-gold/60 px-[4mm] py-[3mm] text-[10pt]">
                    <div>
                      <dt className="text-[8.5pt] album-muted">{t("الكمية في الألبوم", "Quantity in album")}</dt>
                      <dd className="font-extrabold">{e.quantity}</dd>
                    </div>
                    <div>
                      <dt className="text-[8.5pt] album-muted">{t("الحالة", "Condition")}</dt>
                      <dd className="font-bold">{conditionLabel(e) || "—"}</dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[8.5pt] album-muted">{t("ملاحظة", "Note")}</dt>
                      <dd className="break-words">{e.note || "—"}</dd>
                    </div>
                  </dl>
                  <SheetFooter page={i + 2} pages={pages} />
                </section>
              );
            })}
      </div>
    </div>
  );
}
