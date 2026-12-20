import { useState } from "react";
import { Check, ChevronsUpDown, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { type Continent } from "@/lib/geography";
import { normalizeSearchText } from "@/lib/site-search";
import { useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

function ContinentImage({ continent }: { continent: Continent }) {
  return continent.image ? (
    <img src={continent.image} alt="" width={32} height={24} className="h-6 w-8 shrink-0 object-contain" />
  ) : (
    <span aria-hidden className="flex h-6 w-8 shrink-0 items-center justify-center text-muted-foreground"><Globe className="size-4" /></span>
  );
}

export function ContinentSelect({ continents, value, onChange, allLabel, className }: {
  continents: Continent[];
  value: string;
  onChange: (value: string) => void;
  allLabel: string;
  className?: string;
}) {
  const { t, pick, dir } = useLang();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const selected = continents.find((item) => String(item.id) === value);
  const query = normalizeSearchText(search);
  const matches = continents.filter((item) => [item.name_ar, item.name_en].some((name) => normalizeSearchText(name ?? "").includes(query)));
  function choose(next: string) {
    onChange(next);
    setOpen(false);
    setSearch("");
  }
  return (
    <Popover open={open} onOpenChange={(next) => { setOpen(next); setSearch(""); }}>
      <div className={cn("filter-control min-w-0", className)}>
        <PopoverTrigger asChild>
          <Button type="button" variant="ghost" role="combobox" aria-label={t("تصفية القارة", "Filter continent")} aria-expanded={open} aria-haspopup="listbox" className="h-auto w-full justify-between bg-transparent px-0 text-sm font-normal shadow-none hover:bg-transparent">
            <span className="flex min-w-0 items-center gap-2">
              {selected && <ContinentImage continent={selected} />}
              <span className="min-w-0 truncate">{selected ? pick(selected.name_ar, selected.name_en) : allLabel}</span>
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
          </Button>
        </PopoverTrigger>
      </div>
      <PopoverContent dir={dir} align="start" className="z-[70] w-[var(--radix-popover-trigger-width)] min-w-56 p-0">
        <Command dir={dir} shouldFilter={false}>
          <CommandInput dir="auto" aria-label={t("ابحث عن القارة أو التجمع…", "Search continent or group…")} placeholder={t("ابحث عن القارة أو التجمع…", "Search continent or group…")} value={search} onValueChange={setSearch} />
          <CommandList aria-label={t("تصفية القارة", "Filter continent")} className="max-h-64">
            <CommandEmpty>{t("لا توجد قارات أو تجمعات مطابقة", "No matching continents or groups")}</CommandEmpty>
            <CommandGroup>
              <CommandItem value="all" onSelect={() => choose("")} className="gap-2 text-start">
                <span className="min-w-0 flex-1 break-words">{allLabel}</span>
                {!value && <Check className="size-4 shrink-0 text-primary" />}
              </CommandItem>
            </CommandGroup>
            <CommandGroup>
              {matches.map((item) => (
                <CommandItem key={item.id} value={String(item.id)} onSelect={() => choose(String(item.id))} className="gap-2 text-start">
                  <ContinentImage continent={item} />
                  <span className="min-w-0 flex-1 break-words">{pick(item.name_ar, item.name_en)}</span>
                  {String(item.id) === value && <Check className="size-4 shrink-0 text-primary" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}