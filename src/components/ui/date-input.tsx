import { useState } from "react";
import { CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { dateToDmy, dmyToDate, normalizeDmy } from "@/lib/date";
import { useLang } from "@/lib/i18n";

export function DateInput({
  id,
  value,
  onChange,
  placeholder = "dd/mm/yyyy",
  defaultYear,
  ariaLabel,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  defaultYear?: number;
  ariaLabel?: string;
}) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const selected = dmyToDate(value);
  const fallbackMonth =
    defaultYear && defaultYear >= 1800 && defaultYear <= 2100
      ? new Date(defaultYear, 0, 1)
      : undefined;
  const initialMonth = selected ?? fallbackMonth;

  return (
    <div className="flex items-center gap-1.5">
      <Input
        id={id}
        type="text"
        inputMode="numeric"
        dir="ltr"
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => {
          const normalized = normalizeDmy(value);
          if (normalized && normalized !== value) onChange(normalized);
        }}
        className="flex-1"
      />
      <Popover modal open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={t("اختيار التاريخ من التقويم", "Pick date from calendar")}
          >
            <CalendarIcon className="size-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="z-[70] w-auto bg-background p-0 shadow-lg" align="start">
          <Calendar
            mode="single"
            {...(selected ? { selected } : {})}
            {...(initialMonth ? { defaultMonth: initialMonth } : {})}
            captionLayout="dropdown"
            startMonth={new Date(1800, 0)}
            endMonth={new Date(2100, 11)}
            onSelect={(date) => {
              if (!date) return;
              onChange(dateToDmy(date));
              setOpen(false);
            }}
            className="p-3 pointer-events-auto"
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}