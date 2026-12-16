import { Check } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { formatMoney, useCurrency } from "@/lib/currency";
import {
  listingBenefitText,
  pointsRateText,
  tierName,
  timeUpgradeText,
  type Tier,
} from "@/lib/membership";

export function TierBadge({ tier, className = "" }: { tier: Tier; className?: string }) {
  const { lang, t } = useLang();
  return (
    <span
      data-tier={tier.color}
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-tier px-3 py-1 text-xs font-bold text-tier-ink ${className}`}
    >
      {t("المستوى", "Level")} {tier.code} · {tierName(tier, lang)}
    </span>
  );
}

/** Comparison of the nine tiers; the member's own tier is highlighted. */
export function TierTable({ tiers, current }: { tiers: Tier[]; current?: number }) {
  const { lang, t } = useLang();
  const { currency } = useCurrency();
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full min-w-[760px] text-sm" data-testid="tier-table">
        <thead className="bg-muted text-xs text-muted-foreground">
          <tr>
            <th className="p-3 text-start font-semibold">{t("المستوى", "Tier")}</th>
            <th className="p-3 text-start font-semibold">
              {t("الترقية بالمشتريات عند تجاوز", "Upgrade when purchases exceed")}
            </th>
            <th className="p-3 text-start font-semibold">{t("الترقية الزمنية بعد", "Time-based upgrade after")}</th>
            <th className="p-3 text-start font-semibold">{t("نقاط Q-Points", "Q-Points")}</th>
            <th className="p-3 text-start font-semibold">{t("مزايا العرض", "Listing benefits")}</th>
          </tr>
        </thead>
        <tbody>
          {tiers.map((tier) => {
            const mine = tier.level === current;
            return (
              <tr
                key={tier.level}
                aria-current={mine ? "true" : undefined}
                className={`border-t ${mine ? "bg-gold/10" : ""}`}
              >
                <td className="p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <TierBadge tier={tier} />
                    {mine && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-gold">
                        <Check className="size-3.5" />
                        {t("مستواك", "Your tier")}
                      </span>
                    )}
                  </div>
                </td>
                <td className="p-3">
                  {tier.spend_threshold === null
                    ? "—"
                    : formatMoney(tier.spend_threshold, currency, lang)}
                </td>
                <td className="p-3">{timeUpgradeText(tier, lang)}</td>
                <td className="p-3">{pointsRateText(tier, lang)}</td>
                <td className="p-3">{listingBenefitText(tier, lang)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
