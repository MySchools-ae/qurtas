import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookOpen } from "lucide-react";
import { albumOptions } from "@/lib/album.queries";
import { albumStats } from "@/lib/album";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";

/** Album figures on the membership page; `member` is set only in the administrator's read-only preview. */
export function AlbumSummaryCard({ member }: { member?: string }) {
  const { t } = useLang();
  const { data: album } = useQuery(albumOptions(member));
  const stats = albumStats(album?.entries ?? []);
  return (
    <section className="rounded-xl border border-gold/40 bg-card p-5" data-testid="album-summary">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-bold">
          <BookOpen className="size-5 text-gold" />
          {t("ألبوم عملاتي", "My Album")}
        </h2>
        <Button asChild size="sm" className="bg-gold text-primary-foreground hover:bg-gold/90">
          <Link to="/my-album" search={member ? { member } : {}}>
            {t("فتح الألبوم", "Open the album")}
          </Link>
        </Button>
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
        {[
          [t("مجموع العملات", "Total banknotes"), stats.notes],
          [t("إجمالي القطع", "Total pieces"), stats.pieces],
          [t("عدد الدول", "Countries"), stats.countries],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-md bg-muted/60 p-3">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-2xl font-extrabold">{album ? value : "—"}</dd>
          </div>
        ))}
      </dl>
      {!member && (
        <p className="mt-3 text-xs text-muted-foreground">
          {t(
            "حدّد مربع «ألبوم عملاتي» تحت أي عملة في موسوعة قرطاس لتضيفها إلى ألبومك.",
            "Tick “My Album” under any banknote in QurtaPedia to add it to your album.",
          )}
        </p>
      )}
    </section>
  );
}
