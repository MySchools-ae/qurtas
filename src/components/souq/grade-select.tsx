import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Command, CommandGroup, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { SouqGrade } from "@/lib/souq";
import { gradeScaleLine } from "@/lib/souq";

function GradeScales({ grade }: { grade: SouqGrade }) {
  const line = gradeScaleLine(grade);
  if (!line) return null;
  return (
    <span dir="ltr" className="text-[11px] leading-4 text-muted-foreground">
      {line}
    </span>
  );
}

function GradeLabel({ grade, className }: { grade: SouqGrade; className?: string }) {
  const { pick } = useLang();
  return (
    <span className={cn("flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5", className)}>
      <span className="font-medium">{grade.code}</span>
      <span className="min-w-0 max-w-full truncate text-xs text-muted-foreground">
        {pick(grade.name_ar, grade.name_en)}
      </span>
      <GradeScales grade={grade} />
    </span>
  );
}

export function GradeSelect({
  grades,
  value,
  onChange,
  ariaLabel,
  placeholder,
}: {
  grades: SouqGrade[];
  value: number | null;
  onChange: (id: number | null) => void;
  ariaLabel: string;
  placeholder: string;
}) {
  const { dir } = useLang();
  const [open, setOpen] = useState(false);
  const selected = grades.find((g) => g.id === value) ?? null;

  function choose(next: number | null) {
    onChange(next);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div className="filter-control w-full">
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            role="combobox"
            aria-label={ariaLabel}
            aria-expanded={open}
            aria-haspopup="listbox"
            className="h-auto w-full justify-between bg-transparent px-0 py-1 font-normal shadow-none hover:bg-transparent"
          >
            {selected ? (
              <GradeLabel grade={selected} />
            ) : (
              <span className="text-muted-foreground">{placeholder}</span>
            )}
            <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
          </Button>
        </PopoverTrigger>
      </div>
      <PopoverContent
        dir={dir}
        align="start"
        className="z-[70] w-[var(--radix-popover-trigger-width)] min-w-56 p-0"
      >
        <Command dir={dir} shouldFilter={false}>
          <CommandList aria-label={ariaLabel} className="max-h-64">
            <CommandGroup>
              <CommandItem
                value="__none"
                onSelect={() => choose(null)}
                className="gap-2 text-start"
              >
                <span className="min-w-0 flex-1 text-muted-foreground">{placeholder}</span>
                {!value && <Check className="size-4 shrink-0 text-primary" />}
              </CommandItem>
              {grades.map((g) => (
                <CommandItem
                  key={g.id}
                  value={String(g.id)}
                  onSelect={() => choose(g.id)}
                  className="gap-2 text-start"
                >
                  <GradeLabel grade={g} className="min-w-0 flex-1" />
                  {g.id === value && <Check className="size-4 shrink-0 text-primary" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
