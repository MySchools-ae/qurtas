import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { setAlbumItem } from "@/lib/album.functions";
import { albumIdsKey, useAlbumIds } from "@/lib/album.queries";
import { useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Ids = { usable: boolean; ids: number[] };

/** «ألبوم عملاتي» tick box; rendered only for a signed-in, approved member. */
export function AlbumToggle({
  noteId,
  compact = false,
  className,
}: {
  noteId: number;
  /** Tick box only, with the label kept for screen readers (table cells). */
  compact?: boolean;
  className?: string;
}) {
  const { t } = useLang();
  const { userId, usable, ids } = useAlbumIds();
  const queryClient = useQueryClient();
  const save = useServerFn(setAlbumItem);
  const key = albumIdsKey(userId);
  const setLocal = (inAlbum: boolean) =>
    queryClient.setQueryData<Ids>(key, (prev) =>
      prev
        ? { ...prev, ids: inAlbum ? [...new Set([...prev.ids, noteId])] : prev.ids.filter((id) => id !== noteId) }
        : prev,
    );
  const toggle = useMutation({
    mutationFn: (inAlbum: boolean) => save({ data: { note_id: noteId, in_album: inAlbum } }),
    onMutate: async (inAlbum) => {
      await queryClient.cancelQueries({ queryKey: key });
      setLocal(inAlbum);
    },
    onError: (_error, inAlbum) => {
      setLocal(!inAlbum);
      toast.error(t("تعذر تحديث ألبومك، حاول مجدداً", "Could not update your album, please try again"));
    },
    onSuccess: (_data, inAlbum) => {
      toast.success(
        inAlbum ? t("أضيفت العملة إلى ألبوم عملاتي", "Added to My Album") : t("أزيلت العملة من ألبوم عملاتي", "Removed from My Album"),
      );
      void queryClient.invalidateQueries({ queryKey: ["album", "detail"] });
    },
  });
  if (!usable) return null;
  const label = t("ألبوم عملاتي", "My Album");
  return (
    <label
      data-testid="album-toggle"
      className={cn("relative z-10 inline-flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground", className)}
    >
      <Checkbox
        checked={ids.has(noteId)}
        disabled={toggle.isPending}
        onCheckedChange={(next) => toggle.mutate(next === true)}
        className="border-gold data-[state=checked]:bg-gold data-[state=checked]:text-primary-foreground"
      />
      <span className={compact ? "sr-only" : undefined}>{label}</span>
    </label>
  );
}
