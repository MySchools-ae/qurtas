import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PAGE_SIZE } from "@/lib/geography";
import { useLang } from "@/lib/i18n";
export function Pagination({
  total,
  page,
  onChange,
}: {
  total: number;
  page: number;
  onChange: (page: number) => void;
}) {
  const { isAr, t } = useLang();
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const start = Math.max(1, Math.min(page - 2, pages - 4));
  const numbers = Array.from({ length: Math.min(5, pages) }, (_, i) => start + i);
  const from = total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const to = Math.min(page * PAGE_SIZE, total);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm">
      <span className="text-muted-foreground">
        {isAr ? `${from}–${to} من ${total} سجل` : `${from}–${to} of ${total} records`}
      </span>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          title={t("الصفحة السابقة", "Previous page")}
          aria-label={t("الصفحة السابقة", "Previous page")}
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        >
          {isAr ? <ChevronRight /> : <ChevronLeft />}
        </Button>
        {start > 1 && (
          <Button variant="ghost" onClick={() => onChange(1)}>
            1
          </Button>
        )}
        {numbers.map((n) => (
          <Button
            key={n}
            variant="ghost"
            className={
              n === page
                ? "size-8 rounded-full bg-pagination text-pagination-foreground hover:bg-pagination/90"
                : "size-8 rounded-full"
            }
            aria-current={n === page ? "page" : undefined}
            onClick={() => onChange(n)}
          >
            {n}
          </Button>
        ))}
        {start + numbers.length - 1 < pages && (
          <Button variant="ghost" onClick={() => onChange(pages)}>
            {pages}
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          title={t("الصفحة التالية", "Next page")}
          aria-label={t("الصفحة التالية", "Next page")}
          disabled={page >= pages}
          onClick={() => onChange(page + 1)}
        >
          {isAr ? <ChevronLeft /> : <ChevronRight />}
        </Button>
      </div>
      <span className="text-muted-foreground">
        {t("25 سجلاً لكل صفحة", "25 records per page")}
      </span>
    </div>
  );
}
