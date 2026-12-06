import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ConditionIcon } from "@/components/souq/condition-icon";
import { ConditionExampleGallery } from "@/components/souq/condition-examples";
import { conditionTone, type ConditionGuideEntry } from "@/lib/condition-guide";
import { useLang } from "@/lib/i18n";

export function ConditionDetailsDialog({
  entry,
  onClose,
}: {
  entry: ConditionGuideEntry | null;
  onClose: () => void;
}) {
  const { t, pick } = useLang();
  if (!entry) return null;
  const name = pick(entry.nameAr, entry.nameEn);
  const detail = pick(entry.detailAr, entry.detailEn) || name;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] max-w-[calc(100vw-1rem)] overflow-y-auto sm:max-w-2xl">
        <div className="flex items-start gap-4 pe-7">
          <span data-condition-tone={conditionTone(entry.icon)} className="condition-tone condition-badge grid size-14 shrink-0 place-items-center rounded-md border">
            <ConditionIcon icon={entry.icon} className="size-10" />
          </span>
          <div>
            <DialogTitle className="leading-7">{name}</DialogTitle>
            <DialogDescription className="mt-2 leading-6">
              {t("رمز من دليل مواصفات ورموز العملات", "A symbol from the banknote specifications guide")}
            </DialogDescription>
          </div>
        </div>
        <p className="border-y py-4 text-sm leading-7">{detail}</p>
        <ConditionExampleGallery entry={entry} />
      </DialogContent>
    </Dialog>
  );
}
