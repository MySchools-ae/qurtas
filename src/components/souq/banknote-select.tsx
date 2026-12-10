import { useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { banknoteMatchesCode } from "@/lib/banknote-search";
import { useLang } from "@/lib/i18n";
import type { Banknote } from "@/lib/qurtapedia";

type SelectableBanknote = Pick<Banknote, "id" | "q_id" | "name_ar" | "name_en">;

export function BanknoteSelect({
  notes,
  value,
  onChange,
}: {
  notes: SelectableBanknote[];
  value: number;
  onChange: (id: number) => void;
}) {
  const { t, pick, dir } = useLang();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const selected = notes.find((note) => note.id === value);
  const matches = notes.filter((note) => banknoteMatchesCode(note, search));
  const label = t("العملة من الموسوعة", "Encyclopedia banknote");

  function noteLabel(note: SelectableBanknote) {
    return (
      <span className="min-w-0 flex-1 truncate text-start">
        <bdi dir="ltr">{note.q_id}</bdi> · {pick(note.name_ar, note.name_en)}
      </span>
    );
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setSearch("");
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-label={label}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-required="true"
          className="h-10 w-full min-w-0 justify-between font-normal"
        >
          {selected ? (
            noteLabel(selected)
          ) : (
            <span className="text-muted-foreground">{t("اختر العملة", "Choose banknote")}</span>
          )}
          <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        dir={dir}
        align="start"
        className="z-[70] w-[var(--radix-popover-trigger-width)] p-0"
      >
        <Command dir={dir} shouldFilter={false}>
          <CommandInput
            dir="ltr"
            aria-label={t("البحث برمز العملة", "Search banknote code")}
            placeholder="ARE → ARE-1973 → ARE-1973-1 → ARE-1973-1-1a"
            value={search}
            onValueChange={setSearch}
          />
          <CommandList aria-label={label} className="max-h-64">
            <CommandEmpty>{t("لا توجد عملات مطابقة", "No matching banknotes")}</CommandEmpty>
            <CommandGroup>
              {matches.map((note) => (
                <CommandItem
                  key={note.id}
                  value={String(note.id)}
                  className="gap-2 text-start"
                  onSelect={() => {
                    onChange(note.id);
                    setOpen(false);
                    setSearch("");
                  }}
                >
                  {noteLabel(note)}
                  {note.id === value && <Check className="size-4 shrink-0 text-primary" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
