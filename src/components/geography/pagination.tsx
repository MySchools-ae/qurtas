import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PAGE_SIZE } from "@/lib/geography";
export function Pagination({
  total,
  page,
  onChange,
}: {
  total: number;
  page: number;
  onChange: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const start = Math.max(1, Math.min(page - 2, pages - 4));
  const numbers = Array.from({ length: Math.min(5, pages) }, (_, i) => start + i);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm">
      <span className="text-muted-foreground">
        {total ? (page - 1) * PAGE_SIZE + 1 : 0}–{Math.min(page * PAGE_SIZE, total)} من {total} سجل
      </span>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          title="الصفحة السابقة"
          aria-label="الصفحة السابقة"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        >
          <ChevronRight />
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
          title="الصفحة التالية"
          aria-label="الصفحة التالية"
          disabled={page >= pages}
          onClick={() => onChange(page + 1)}
        >
          <ChevronLeft />
        </Button>
      </div>
      <span className="text-muted-foreground">25 سجلاً لكل صفحة</span>
    </div>
  );
}
