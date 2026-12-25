import { useId, useState } from "react";
import { Calculator } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { percentText, tierName, type Tier } from "@/lib/membership";
import { estimatePoints, tierYears, type TierYear } from "@/lib/site-guides";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Money } from "@/components/storefront/money";

/** Lets a visitor estimate the Q-Points a purchase earns in a chosen tier. */
export function PointsCalculator({ tiers, current }: { tiers: Tier[]; current?: number | undefined }) {
  const { lang, t, dir } = useLang();
  const id = useId();
  const [amount, setAmount] = useState("1000");
  const [level, setLevel] = useState<number | null>(null);
  const [year, setYear] = useState<TierYear>(1);
  const tier = tiers.find((item) => item.level === (level ?? current)) ?? tiers[0];
  if (!tier) return null;
  const years = tierYears(tier);
  const chosenYear = years.includes(year) ? year : 1;
  const result = estimatePoints(tier, chosenYear, Number(amount));
  const yearLabel = (value: TierYear) =>
    value === 1
      ? t("السنة الأولى في المستوى", "First year in the tier")
      : value === 2
        ? t("السنة الثانية", "Second year")
        : years.includes(2)
          ? t("السنة الثالثة وما بعدها", "Third year onwards")
          : t("بعد السنة الأولى", "After the first year");
  return (
    <section
      className="rounded-xl border border-gold/40 bg-gold/5 p-5"
      aria-labelledby={`${id}-title`}
      data-testid="points-calculator"
    >
      <h2 id={`${id}-title`} className="mt-0! flex items-center gap-2 text-lg font-bold text-foreground">
        <Calculator className="size-5 text-gold" />
        {t("حاسبة نقاط Q-Points", "Q-Points calculator")}
      </h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className="block space-y-1 text-sm" htmlFor={`${id}-amount`}>
          <span>{t("مبلغ الشراء (بالدرهم)", "Purchase amount (AED)")}</span>
          <Input
            id={`${id}-amount`}
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            dir="ltr"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </label>
        <div className="space-y-1 text-sm">
          <span id={`${id}-tier`}>{t("مستوى العضوية", "Membership tier")}</span>
          <Select
            dir={dir}
            value={String(tier.level)}
            onValueChange={(value) => {
              setLevel(Number(value));
              setYear(1);
            }}
          >
            <SelectTrigger aria-labelledby={`${id}-tier`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {tiers.map((item) => (
                <SelectItem key={item.level} value={String(item.level)}>
                  {t("المستوى", "Level")} {item.code} · {tierName(item, lang)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {years.length > 1 && (
          <div className="space-y-1 text-sm">
            <span id={`${id}-year`}>{t("مدة بقائك في المستوى", "Time in the tier")}</span>
            <Select
              dir={dir}
              value={String(chosenYear)}
              onValueChange={(value) => setYear(value === "2" ? 2 : value === "3" ? 3 : 1)}
            >
              <SelectTrigger aria-labelledby={`${id}-year`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {years.map((value) => (
                  <SelectItem key={value} value={String(value)}>
                    {yearLabel(value)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>
      <div
        className="mt-5 rounded-lg border bg-card p-4"
        role="status"
        aria-live="polite"
        data-testid="points-result"
      >
        {result.belowMinimum ? (
          <span className="text-sm">
            {t(
              `في هذا المستوى تُحتسب النقاط للطلبات التي تتجاوز ${tier.points_min_order} درهم فقط.`,
              `In this tier, points are earned only on orders above AED ${tier.points_min_order}.`,
            )}
          </span>
        ) : (
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
            <span className="text-sm">
              {t("النسبة", "Rate")}: <bdi className="font-bold">{percentText(result.rate)}</bdi>
            </span>
            <span className="text-lg font-extrabold text-gold">
              <bdi dir="ltr" data-testid="points-value">
                {Number(result.points.toFixed(2))}
              </bdi>{" "}
              {t("نقطة Q-Points", "Q-Points")}
            </span>
            <span className="inline-flex flex-wrap items-baseline gap-1 text-sm">
              {t("تعادل خصماً بقيمة", "worth a discount of")}
              <Money value={result.points} className="font-bold" />
            </span>
          </div>
        )}
      </div>
      <span className="mt-3 block text-xs text-muted-foreground">
        {t(
          "تقدير توضيحي من صافي قيمة القطعة بعد الخصم ودون الشحن؛ النقاط الفعلية تُحتسب عند تأكيد البيع.",
          "An estimate based on the item's net value after discount and without shipping; actual points are credited when the sale is confirmed.",
        )}
      </span>
    </section>
  );
}
