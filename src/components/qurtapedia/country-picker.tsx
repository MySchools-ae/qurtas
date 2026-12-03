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
import { countryMatchesPrefix, type Country } from "@/lib/geography";
import { useLang } from "@/lib/i18n";

export function CountryPicker({
  countries,
  value,
  onChange,
}: {
  countries: Country[];
  value: string;
  onChange: (country: Country) => void;
}) {
  const { dir, t, pick } = useLang();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const selected = countries.find((country) => String(country.id) === value);
  const matches = countries.filter((country) => countryMatchesPrefix(country, search));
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
          id="note-country"
          type="button"
          variant="outline"
          role="combobox"
          aria-label={t("البلد", "Country")}
          aria-expanded={open}
          aria-haspopup="listbox"
          className="h-10 w-full justify-between text-start font-normal"
        >
          <span className="min-w-0 truncate">
            {selected
              ? pick(selected.name_ar, selected.name_en)
              : t("اختر البلد", "Select country")}
          </span>
          <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        dir={dir}
        align="start"
        className="w-[var(--radix-popover-trigger-width)] p-0"
      >
        <Command dir={dir} shouldFilter={false}>
          <CommandInput
            dir="auto"
            aria-label={t("البحث عن البلد", "Search country")}
            placeholder={t("ابحث عن البلد…", "Search country…")}
            value={search}
            onValueChange={setSearch}
          />
          <CommandList aria-label={t("البلدان", "Countries")}>
            <CommandEmpty>{t("لا توجد بلدان مطابقة", "No matching countries")}</CommandEmpty>
            <CommandGroup>
              {matches.map((country) => (
                <CommandItem
                  key={country.id}
                  value={String(country.id)}
                  onSelect={() => {
                    onChange(country);
                    setOpen(false);
                    setSearch("");
                  }}
                  className="text-start"
                >
                  <span className="min-w-0 flex-1 break-words">
                    {pick(country.name_ar, country.name_en)}
                  </span>
                  {String(country.id) === value && (
                    <Check className="size-4 shrink-0 text-primary" />
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
