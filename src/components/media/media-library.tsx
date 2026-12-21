import { useMemo, useRef, useState } from "react";
import { getRouteApi, useRouter } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  Copy,
  LayoutGrid,
  Link2,
  Music,
  RefreshCw,
  Search,
  Table2,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Shell } from "@/components/geography/shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import {
  IDENTITY_SLOTS,
  SITE_MEDIA_BUCKET,
  SITE_MEDIA_MAX_BYTES,
  findByFileName,
  formatBytes,
  isLinkedMedia,
  isReplaceable,
  mediaKind,
  mediaSource,
  pageOf,
  safeFileName,
  siteMediaUrl,
  type MediaKind,
  type MediaSource,
  type SiteMedia,
} from "@/lib/site-media";
import { siteMediaOptions } from "@/lib/site-media.queries";
import { MediaTabs } from "@/components/policies/media-tabs";

const route = getRouteApi("/_authenticated/media-library");
const BASE_URL = import.meta.env["VITE_SUPABASE_URL"] as string;

function dmy(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const two = (n: number) => String(n).padStart(2, "0");
  return `${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()}`;
}

function Preview({ media, compact = false }: { media: SiteMedia; compact?: boolean }) {
  const url = siteMediaUrl(BASE_URL, media);
  if (compact)
    return media.kind === "audio" ? (
      <audio src={url} controls preload="none" className="h-9 w-44" />
    ) : (
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="flex size-14 items-center justify-center rounded-md bg-muted p-1"
      >
        <img
          src={url}
          alt={media.file_name}
          loading="lazy"
          className="max-h-full max-w-full object-contain"
        />
      </a>
    );
  if (media.kind === "audio")
    return (
      <div className="flex h-32 flex-col items-center justify-center gap-2 rounded-md bg-muted p-3">
        <Music className="size-6 text-muted-foreground" />
        <audio src={url} controls preload="none" className="w-full min-w-0" />
      </div>
    );
  return (
    <div className="flex h-32 items-center justify-center rounded-md bg-muted p-3">
      <img
        src={url}
        alt={media.file_name}
        loading="lazy"
        className="max-h-full max-w-full object-contain"
      />
    </div>
  );
}

export function MediaLibrary() {
  const { data: rows } = useSuspenseQuery(siteMediaOptions);
  const { t } = useLang();
  const cache = useQueryClient();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const target = useRef<SiteMedia | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const section = useRef<HTMLElement>(null);
  const filter = search.kind ?? "all";
  const scope = search.source ?? "all";
  const view = search.view ?? "grid";
  const [clash, setClash] = useState<{ row: SiteMedia; file: File } | null>(null);
  const [removing, setRemoving] = useState<SiteMedia | null>(null);

  const slots = IDENTITY_SLOTS.map((slot) => ({
    ...slot,
    media: rows.find((row) => row.slot === slot.slot),
  }));
  const files = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter(
      (row) =>
        !row.slot &&
        (filter === "all" || row.kind === filter) &&
        (scope === "all" || mediaSource(row) === scope) &&
        (!q || row.file_name.toLowerCase().includes(q)),
    );
  }, [rows, query, filter, scope]);
  const total = rows.filter((row) => !row.slot).length;
  const shown = pageOf(files, search.page ?? 1);

  function go(change: {
    source?: MediaSource | "all";
    kind?: MediaKind | "all";
    view?: "grid" | "table";
    page?: number;
  }) {
    const source = change.source ?? scope;
    const kind = change.kind ?? filter;
    const nextView = change.view ?? view;
    const page = change.page ?? (change.view ? shown.page : 1);
    void navigate({
      to: ".",
      replace: true,
      resetScroll: false,
      search: {
        ...(source !== "all" && { source }),
        ...(kind !== "all" && { kind }),
        ...(nextView === "table" && { view: "table" as const }),
        ...(page > 1 && { page }),
      },
    });
  }

  function turn(page: number) {
    go({ page });
    section.current?.scrollIntoView({ block: "start" });
  }

  function choose(row: SiteMedia | null) {
    target.current = row;
    if (input.current) {
      input.current.accept = row ? `${row.kind}/*` : "image/*,audio/*";
      input.current.click();
    }
  }

  async function refresh() {
    await cache.invalidateQueries({ queryKey: siteMediaOptions.queryKey });
    await router.invalidate();
  }

  async function store(row: SiteMedia | null, file: File) {
    const kind = mediaKind(file.type);
    if (!kind) {
      toast.error(t("يُقبل فقط ملف صورة أو ملف صوت", "Only image or audio files are accepted"));
      return;
    }
    if (file.size > SITE_MEDIA_MAX_BYTES) {
      toast.error(t("الحد الأقصى للملف 20 ميجابايت", "Maximum file size is 20 MB"));
      return;
    }
    if (row && row.kind !== kind) {
      toast.error(
        row.kind === "image"
          ? t(
              "هذا الملف صورة، فاختر صورة بديلة",
              "This file is an image; choose a replacement image",
            )
          : t(
              "هذا الملف صوتي، فاختر ملفًا صوتيًا بديلًا",
              "This file is audio; choose a replacement audio file",
            ),
      );
      return;
    }
    const id = row?.id ?? crypto.randomUUID();
    const path = row?.path ?? `${id}/${safeFileName(file.name)}`;
    setBusy(id);
    try {
      const bucket = supabase.storage.from(row?.bucket ?? SITE_MEDIA_BUCKET);
      const uploaded = await bucket.upload(path, file, {
        upsert: true,
        contentType: file.type,
        cacheControl: "3600",
      });
      if (uploaded.error) throw uploaded.error;
      const details = { content_type: file.type, size: file.size };
      const saved = row
        ? await supabase.from("site_media").update(details).eq("id", id)
        : await supabase
            .from("site_media")
            .insert({ id, file_name: file.name.trim(), kind, path, ...details });
      if (saved.error) {
        if (!row) await bucket.remove([path]);
        throw saved.error;
      }
      await refresh();
      toast.success(
        row
          ? t(
              `تم استبدال «${row.file_name}» ويظهر الجديد فورًا`,
              `"${row.file_name}" was replaced and shows right away`,
            )
          : t(`تم رفع «${file.name}»`, `"${file.name}" was uploaded`),
      );
    } catch {
      toast.error(
        t(
          "تعذر حفظ الملف، تحقق من صلاحية المسؤول وحاول مجددًا",
          "Could not save the file; check admin access and try again",
        ),
      );
    } finally {
      setBusy(null);
    }
  }

  function picked(file: File) {
    const row = target.current;
    if (row) return void store(row, file);
    const same = findByFileName(rows, file.name);
    if (same) return setClash({ row: same, file });
    void store(null, file);
  }

  async function remove(row: SiteMedia) {
    setBusy(row.id);
    try {
      const deleted = await supabase.from("site_media").delete().eq("id", row.id).select("id");
      if (deleted.error || deleted.data.length === 0) throw new Error("delete failed");
      await supabase.storage.from(row.bucket).remove([row.path]);
      await refresh();
      toast.success(t(`تم حذف «${row.file_name}»`, `"${row.file_name}" was deleted`));
    } catch {
      toast.error(t("تعذر حذف الملف", "Could not delete the file"));
    } finally {
      setBusy(null);
    }
  }

  async function copy(row: SiteMedia) {
    try {
      await navigator.clipboard.writeText(siteMediaUrl(BASE_URL, row));
      toast.success(t("تم نسخ الرابط", "Link copied"));
    } catch {
      toast.error(t("تعذر نسخ الرابط", "Could not copy the link"));
    }
  }

  const meta = (row: SiteMedia) => (
    <p className="text-xs text-muted-foreground">
      <bdi dir="ltr">{formatBytes(row.size)}</bdi> · {t("آخر تحديث", "Updated")}{" "}
      {dmy(row.updated_at)}
    </p>
  );
  const replaceLabel = (row: SiteMedia) =>
    busy === row.id ? t("جارٍ الحفظ…", "Saving…") : t("استبدال", "Replace");
  const sourceLabel = (row: SiteMedia) =>
    row.source_table === "qurtapedias"
      ? t("موسوعة قرطاس", "QurtaPedia")
      : row.source_table === "souq_items"
        ? t("سوق قرطاس", "Qurtas market")
        : row.source_table === "continents"
          ? t("قارة", "Continent")
          : row.source_table === "countries"
            ? t("بلد", "Country")
            : t("ملف عام", "General file");
  const actions = (row: SiteMedia) => (
    <div className="flex flex-wrap items-center gap-2">
      {isReplaceable(row) && (
        <Button size="sm" disabled={busy !== null} onClick={() => choose(row)}>
          <RefreshCw />
          {replaceLabel(row)}
        </Button>
      )}
      <Button size="sm" variant="outline" onClick={() => void copy(row)}>
        <Copy />
        {t("نسخ الرابط", "Copy link")}
      </Button>
      <Button
        size="icon"
        variant="ghost"
        hidden={isLinkedMedia(row)}
        className="ms-auto size-8 text-destructive"
        disabled={busy !== null}
        aria-label={t(`حذف ${row.file_name}`, `Delete ${row.file_name}`)}
        onClick={() => setRemoving(row)}
      >
        <Trash2 />
      </Button>
    </div>
  );

  return (
    <Shell active="media">
      <MediaTabs />
      <input
        ref={input}
        type="file"
        className="hidden"
        aria-label={t("اختيار ملف", "Choose file")}
        data-testid="media-file-input"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) picked(file);
          event.target.value = "";
        }}
      />
      <div className="mb-8">
        <h1 className="text-3xl font-bold">
          {t("مكتبة الوسائط والهوية", "Media & Assets Manager")}
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          {t(
            "استعرض صور الموقع وملفاته الصوتية ووسائط البلدان والقارات وصور موسوعة قرطاس وسوق قرطاس، واستبدل الملفات العامة ووسائط البلدان مع بقاء الاسم والمكان. صور العملات تُستبدل من نموذج العملة نفسه.",
            "Browse the site's images and audio, country and continent media, and QurtaPedia and market images. Replace general files and country media while name and place stay the same; banknote images are replaced from the banknote's own form.",
          )}
        </p>
      </div>

      <section aria-labelledby="identity-title" className="mb-10">
        <h2 id="identity-title" className="mb-4 text-xl font-bold text-gold">
          {t("هوية الموقع", "Site identity")}
        </h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {slots.map((slot) => (
            <article
              key={slot.slot}
              data-testid={`identity-${slot.slot}`}
              className="space-y-3 rounded-2xl border border-gold/40 bg-card p-4"
            >
              <div>
                <h3 className="font-bold">{t(slot.nameAr, slot.nameEn)}</h3>
                <p className="text-xs text-muted-foreground">{t(slot.hintAr, slot.hintEn)}</p>
              </div>
              {slot.media ? (
                <>
                  <Preview media={slot.media} />
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                    <div className="min-w-0">
                      <bdi dir="ltr" className="block truncate text-sm font-medium">
                        {slot.media.file_name}
                      </bdi>
                      {meta(slot.media)}
                    </div>
                    <Button
                      className="shrink-0"
                      disabled={busy !== null}
                      onClick={() => choose(slot.media ?? null)}
                    >
                      <RefreshCw />
                      {replaceLabel(slot.media)}
                    </Button>
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {t("لا يوجد ملف لهذا الموضع", "No file for this place")}
                </p>
              )}
            </article>
          ))}
        </div>
      </section>

      <section ref={section} aria-labelledby="files-title" className="scroll-mt-24">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 id="files-title" className="text-xl font-bold text-gold">
            {t("ملفات المكتبة", "Library files")}{" "}
            <span className="text-sm font-normal text-muted-foreground">({total})</span>
          </h2>
          <Button disabled={busy !== null} onClick={() => choose(null)}>
            <Upload />
            {t("رفع ملف جديد", "Upload new file")}
          </Button>
        </div>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-0 flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                if (shown.page > 1) go({ page: 1 });
              }}
              aria-label={t("ابحث باسم الملف", "Search by file name")}
              placeholder={t("ابحث باسم الملف…", "Search by file name…")}
              className="ps-9"
            />
          </div>
          <div className="flex gap-2" role="group" aria-label={t("نوع الملف", "File type")}>
            {(
              [
                ["all", t("الكل", "All")],
                ["image", t("الصور", "Images")],
                ["audio", t("الصوت", "Audio")],
              ] as const
            ).map(([value, label]) => (
              <Button
                key={value}
                size="sm"
                variant={filter === value ? "default" : "outline"}
                aria-pressed={filter === value}
                onClick={() => go({ kind: value })}
              >
                {label}
              </Button>
            ))}
          </div>
          <div className="flex gap-2" role="group" aria-label={t("مصدر الملف", "File source")}>
            {(
              [
                ["all", t("كل المصادر", "All sources")],
                ["general", t("ملفات عامة", "General")],
                ["geography", t("البلدان والقارات", "Countries & continents")],
                ["qurtas", t("ملفات قرطاس", "Qurtas files")],
              ] as const
            ).map(([value, label]) => (
              <Button
                key={value}
                size="sm"
                variant={scope === value ? "default" : "outline"}
                aria-pressed={scope === value}
                onClick={() => go({ source: value })}
              >
                {label}
              </Button>
            ))}
          </div>
          <div
            className="ms-auto flex gap-2"
            role="group"
            aria-label={t("طريقة العرض", "View")}
          >
            {(
              [
                ["grid", t("مربعات", "Grid"), LayoutGrid],
                ["table", t("جدول", "Table"), Table2],
              ] as const
            ).map(([value, label, Icon]) => (
              <Button
                key={value}
                size="sm"
                variant={view === value ? "default" : "outline"}
                aria-pressed={view === value}
                onClick={() => go({ view: value })}
              >
                <Icon />
                {label}
              </Button>
            ))}
          </div>
        </div>
        {files.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            {total === 0
              ? t(
                  "لم تُرفع ملفات عامة بعد. ارفع صورة أو ملفًا صوتيًا ليُحفظ باسمه هنا.",
                  "No general files yet. Upload an image or audio file and it is kept here under its name.",
                )
              : t("لا توجد ملفات مطابقة", "No matching files")}
          </p>
        ) : view === "table" ? (
          <div className="overflow-x-auto rounded-2xl border bg-card">
            <table
              className="data-table w-full text-start text-sm"
              aria-label={t("ملفات المكتبة", "Library files")}
            >
              <thead>
                <tr>
                  <th className="text-start">{t("معاينة", "Preview")}</th>
                  <th className="text-start">{t("اسم الملف", "File name")}</th>
                  <th className="text-start">{t("النوع", "Type")}</th>
                  <th className="text-start">{t("المصدر", "Source")}</th>
                  <th className="text-start">{t("الحجم", "Size")}</th>
                  <th className="text-start">{t("آخر تحديث", "Updated")}</th>
                  <th className="text-start">{t("إجراءات", "Actions")}</th>
                </tr>
              </thead>
              <tbody>
                {shown.rows.map((row) => (
                  <tr key={row.id} data-testid="media-file">
                    <td>
                      <Preview media={row} compact />
                    </td>
                    <td>
                      <bdi className="font-medium">{row.file_name}</bdi>
                    </td>
                    <td>{row.kind === "audio" ? t("صوت", "Audio") : t("صورة", "Image")}</td>
                    <td>{sourceLabel(row)}</td>
                    <td>
                      <bdi dir="ltr">{formatBytes(row.size)}</bdi>
                    </td>
                    <td>{dmy(row.updated_at)}</td>
                    <td>{actions(row)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {shown.rows.map((row) => (
              <li
                key={row.id}
                data-testid="media-file"
                className="space-y-3 rounded-2xl border bg-card p-4"
              >
                <Preview media={row} />
                <div className="min-w-0">
                  <bdi className="block truncate text-sm font-medium" title={row.file_name}>
                    {row.file_name}
                  </bdi>
                  {meta(row)}
                  {isLinkedMedia(row) && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-gold">
                      <Link2 className="size-3.5 shrink-0" />
                      {t("مرتبط بـ", "Linked to: ")}
                      {sourceLabel(row)}
                    </p>
                  )}
                </div>
                {actions(row)}
              </li>
            ))}
          </ul>
        )}
        {files.length > 0 && (
          <nav
            aria-label={t("صفحات الملفات", "File pages")}
            className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm"
          >
            <p className="text-muted-foreground" data-testid="media-range">
              {t(
                `عرض ${shown.from}–${shown.to} من ${files.length}`,
                `Showing ${shown.from}–${shown.to} of ${files.length}`,
              )}
            </p>
            <div className="flex items-center gap-3">
              <Button
                size="sm"
                variant="outline"
                disabled={shown.page <= 1}
                onClick={() => turn(shown.page - 1)}
              >
                {t("السابق", "Previous")}
              </Button>
              <span data-testid="media-page">
                {t(
                  `صفحة ${shown.page} من ${shown.pages}`,
                  `Page ${shown.page} of ${shown.pages}`,
                )}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={shown.page >= shown.pages}
                onClick={() => turn(shown.page + 1)}
              >
                {t("التالي", "Next")}
              </Button>
            </div>
          </nav>
        )}
      </section>

      <AlertDialog open={clash !== null} onOpenChange={(open) => !open && setClash(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("يوجد ملف بالاسم نفسه", "A file with this name exists")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t(
                `سبق رفع «${clash?.row.file_name ?? ""}». هل تريد استبداله بالملف الجديد؟ سيتغير في كل مكان يظهر فيه.`,
                `"${clash?.row.file_name ?? ""}" was uploaded before. Replace it with the new file? It changes everywhere it appears.`,
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("إلغاء", "Cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (clash) void store(clash.row, clash.file);
                setClash(null);
              }}
            >
              {t("استبدال الملف", "Replace file")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("حذف الملف نهائيًا؟", "Delete this file permanently?")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t(
                `سيُحذف «${removing?.file_name ?? ""}» ولن يظهر في أي مكان يستخدم رابطه.`,
                `"${removing?.file_name ?? ""}" will be deleted and will stop showing wherever its link is used.`,
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("إلغاء", "Cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (removing) void remove(removing);
                setRemoving(null);
              }}
            >
              {t("حذف", "Delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Shell>
  );
}
