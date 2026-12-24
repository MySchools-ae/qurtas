import { useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandItem,
} from "@/components/ui/command";
import { Money } from "@/components/storefront/money";
import { useLang } from "@/lib/i18n";
import { salePrice, type SouqItem } from "@/lib/souq";
export function MarketItemSelect({
  value,
  onChange,
  items,
  excluded,
}: {
  value: number;
  onChange: (id: number) => void;
  items: SouqItem[];
  excluded: number[];
}) {
  const [open, setOpen] = useState(false);
  const { t } = useLang();
  const current = items.find((i) => i.id === value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          type="button"
          className="w-full justify-between"
          aria-label={t("اختيار قطعة السوق", "Select market item")}
        >
          <bdi className="truncate">
            {current?.order_code || t("اختر قطعة السوق", "Select market item")}
          </bdi>
          <ChevronsUpDown className="shrink-0 size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[min(90vw,440px)] p-0">
        <Command>
          <CommandInput placeholder={t("ابحث برمز القطعة", "Search item code")} />
          <CommandList>
            <CommandEmpty>{t("لا توجد قطع مطابقة", "No matching items")}</CommandEmpty>
            {items
              .filter(
                (i) => !i.deleted_at && !i.is_demo && (!excluded.includes(i.id) || i.id === value),
              )
              .map((i) => (
                <CommandItem
                  key={i.id}
                  value={`${i.order_code} ${i.id}`}
                  onSelect={() => {
                    onChange(i.id);
                    setOpen(false);
                  }}
                >
                  <img
                    src={i.front_face}
                    alt=""
                    width={56}
                    height={30}
                    className="h-8 w-14 object-contain"
                  />
                  <div className="min-w-0 flex-1">
                    <bdi className="block truncate">{i.order_code}</bdi>
                    <span className="text-xs">
                      <Money value={salePrice(i)} /> · {t(`المخزون ${i.stock}`, `Stock ${i.stock}`)}
                    </span>
                  </div>
                  {value === i.id && <Check className="size-4" />}
                </CommandItem>
              ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
