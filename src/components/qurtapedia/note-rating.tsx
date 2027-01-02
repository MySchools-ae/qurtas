import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { submitNoteRating } from "@/lib/note-ratings.functions";
import type { NoteRating as NoteRatingValue } from "@/lib/note-ratings";
import { useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function NoteRating({
  noteId,
  rating,
  deviceId,
  compact = false,
  className,
}: {
  noteId: number;
  rating?: NoteRatingValue | undefined;
  deviceId: string;
  compact?: boolean;
  className?: string;
}) {
  const { t } = useLang();
  const [localStars, setLocalStars] = useState<number | null>(null);
  const queryClient = useQueryClient();
  const submit = useServerFn(submitNoteRating);
  const mutation = useMutation({
    mutationFn: (stars: number) => submit({ data: { note_id: noteId, device_id: deviceId, stars } }),
    onSuccess: (result) => {
      setLocalStars(result.stars);
      if (result.ok) {
        toast.success(t("شكراً، تم تسجيل تقييمك", "Thank you, your rating was recorded"));
      } else {
        toast.info(
          result.reason === "member"
            ? t("سبق تقييم هذه العملة من هذه العضوية", "This membership has already rated this banknote")
            : t("سبق تقييم هذه العملة من هذا الجهاز", "This device has already rated this banknote"),
        );
      }
      void queryClient.invalidateQueries({ queryKey: ["qurtapedia", "ratings"] });
    },
    onError: () => toast.error(t("تعذر حفظ التقييم، حاول مجدداً", "Could not save your rating, please try again")),
  });
  const selected = localStars ?? rating?.my_stars ?? null;
  const locked = selected !== null || Boolean(rating?.device_rated || rating?.member_rated);
  const summary = !rating
    ? "…"
    : rating.ratings > 0
      ? `${rating.average.toFixed(1)} (${rating.ratings})`
      : t("لا توجد تقييمات بعد", "No ratings yet");
  const label = t("قيّم العملة ومحتوى تفاصيلها", "Rate this banknote and its details");
  return (
    <div className={cn("relative z-20", className)} data-testid={`note-rating-${noteId}`}>
      {!compact && <p className="mb-2 text-sm font-medium text-muted-foreground">{label}</p>}
      <div className="flex items-center gap-2" dir="ltr">
        <div className="flex items-center gap-0.5" role="group" aria-label={label}>
          {[1, 2, 3, 4, 5].map((value) => {
            const filled = selected !== null && value <= selected;
            return (
              <button
                key={value}
                type="button"
                className="rounded-sm p-0.5 text-muted-foreground/50 transition-colors hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold disabled:cursor-not-allowed disabled:hover:text-muted-foreground/50"
                aria-label={t(`تقييم ${value} من 5`, `Rate ${value} out of 5`)}
                aria-pressed={selected === value}
                title={locked ? t("تم تسجيل التقييم لهذه العملة", "A rating has already been recorded for this banknote") : label}
                disabled={!deviceId || locked || mutation.isPending}
                onClick={() => mutation.mutate(value)}
              >
                <Star
                  fill={filled ? "currentColor" : "none"}
                  className={cn(compact ? "size-4" : "size-5", filled && "text-gold")}
                />
              </button>
            );
          })}
        </div>
        <span className="whitespace-nowrap text-[11px] text-muted-foreground" dir="ltr">
          {summary}
        </span>
      </div>
    </div>
  );
}
