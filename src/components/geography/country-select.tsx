import { useMemo, useState } from "react";
import { Check, ChevronDown, ChevronsUpDown, Globe } from "lucide-react";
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
import {
  countryDisplayName,
  countryMatchesPrefix,
  sortCountriesByDisplayName,
  type Country,
} from "@/lib/geography";
import { useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const ALL_VALUE = "all";

export function CountryFlag({
  country,
  className,
}: {
  country: Pick<Country, "flag_image">;
  className?: string;
}) {
  return country.flag_image ? (
    <img
      src={country.flag_image}
      alt=""
      loading="lazy"
      className={cn(
        "h-5 w-8 shrink-0 rounded-[2px] bg-muted object-contain ring-1 ring-black/10",
        className,
      )}
    />
  ) : (
    <span
      aria-hidden
      className={cn(
        "flex h-5 w-8 shrink-0 items-center justify-center rounded-[2px] bg-muted text-muted-foreground",
        className,
      )}
    >
      <Globe className="size-4" />
    </span>
  );
}

type CountrySelectProps = {
  countries: Country[];
  value: string;
  onChange: (value: string, country: Country | null) => void;
  ariaLabel: string;
  placeholder: string;
  searchPlaceholder: string;
  emptyLabel: string;
  allLabel?: string;
  variant?: "home" | "filter" | "form";
  className?: string;
  id?: string;
};

export function CountrySelect({
  countries,
  value,
  onChange,
  ariaLabel,
  placeholder,
  searchPlaceholder,
  emptyLabel,
  allLabel,
  variant = "form",
  className,
  id,
}: CountrySelectProps) {
  const { dir, lang } = useLang();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const selected = countries.find((country) => String(country.id) === value) ?? null;
  const ordered = useMemo(() => sortCountriesByDisplayName(countries, lang), [countries, lang]);
  const matches = ordered.filter((country) => countryMatchesPrefix(country, search));

  function pick(next: string, country: Country | null) {
    onChange(next === ALL_VALUE ? "" : next, country);
    setOpen(false);
    setSearch("");
  }

  const trigger = (
    <PopoverTrigger asChild>
      <Button
        id={id}
        type="button"
        variant={variant === "form" ? "outline" : "ghost"}
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={cn(
          "min-w-0 font-normal",
          variant === "form"
            ? "h-10 w-full justify-between text-start"
            : "h-auto w-full justify-between bg-transparent px-0 text-sm shadow-none hover:bg-transparent",
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          {selected ? <CountryFlag country={selected} /> : null}
          <span className="min-w-0 truncate">
            {selected ? countryDisplayName(selected, lang) : (allLabel ?? placeholder)}
          </span>
        </span>
        {variant === "home" ? null : (
          <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
        )}
      </Button>
    </PopoverTrigger>
  );

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setSearch("");
      }}
    >
      {variant === "home" ? (
        <div className={cn("home-filter", className)}>
          {trigger}
          <ChevronDown className="pointer-events-none absolute end-4 size-4 text-muted-foreground" />
        </div>
      ) : variant === "filter" ? (
        <div className={cn("filter-control", className)}>{trigger}</div>
      ) : (
        <div className={cn("min-w-0", className)}>{trigger}</div>
      )}
      <PopoverContent
        dir={dir}
        align="start"
        className="z-[70] w-[var(--radix-popover-trigger-width)] min-w-56 p-0"
      >
        <Command dir={dir} shouldFilter={false}>
          <CommandInput
            dir="auto"
            aria-label={searchPlaceholder}
            placeholder={searchPlaceholder}
            value={search}
            onValueChange={setSearch}
          />
          <CommandList aria-label={ariaLabel} className="max-h-64">
            <CommandEmpty>{emptyLabel}</CommandEmpty>
            {allLabel ? (
              <CommandGroup>
                <CommandItem
                  value={ALL_VALUE}
                  onSelect={() => pick(ALL_VALUE, null)}
                  className="gap-2 text-start"
                >
                  <span className="min-w-0 flex-1 break-words">{allLabel}</span>
                  {!value && <Check className="size-4 shrink-0 text-primary" />}
                </CommandItem>
              </CommandGroup>
            ) : null}
            <CommandGroup>
              {matches.map((country) => (
                <CommandItem
                  key={country.id}
                  value={String(country.id)}
                  onSelect={() => pick(String(country.id), country)}
                  className="gap-2 text-start"
                >
                  <CountryFlag country={country} />
                  <span className="min-w-0 flex-1 break-words">
                    {countryDisplayName(country, lang)}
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
