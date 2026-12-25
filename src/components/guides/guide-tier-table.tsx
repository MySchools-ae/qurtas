import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { listingBenefitText, timeUpgradeText, type Tier } from "@/lib/membership";
import { pointsShare } from "@/lib/site-guides";
import { TierBadge } from "@/components/membership/tier-table";
import { Money } from "@/components/storefront/money";

type Column = { key: string; label: string; cell: (tier: Tier) => ReactNode };

/** Three-column tier table for a guide page; rows become cards on phones and the member's tier is highlighted. */
export function GuideTierTable({
  tiers,
  kind,
  current,
}: {
  tiers: Tier[];
  kind: "membership" | "rewards";
  current?: number | undefined;
}) {
  const { lang, t } = useLang();
  const columns: Column[] =
    kind === "membership"
      ? [
          {
            key: "spend",
            label: t("الترقية بالمشتريات عند تجاوز", "Upgrade when purchases exceed"),
            cell: (tier) =>
              tier.spend_threshold === null ? (
                <span className="text-muted-foreground">
                  {t("أعلى مستوى", "Highest tier")}
                </span>
              ) : (
                <Money value={tier.spend_threshold} className="font-bold" />
              ),
          },
          {
            key: "time",
            label: t("الترقية الزمنية بعد", "Time-based upgrade after"),
            cell: (tier) => timeUpgradeText(tier, lang),
          },
        ]
      : [
          {
            key: "points",
            label: t("نقاط Q-Points (نسبة من قيمة المشتريات)", "Q-Points (share of purchase value)"),
            cell: (tier) => {
              const share = pointsShare(tier, lang);
              return (
                <>
                  <bdi className="font-bold text-gold">{share.rate}</bdi>
                  {share.details.map((detail) => (
                    <span key={detail} className="mt-0.5 block text-xs text-muted-foreground">
                      {detail}
                    </span>
                  ))}
                </>
              );
            },
          },
          {
            key: "listing",
            label: t("مزايا العرض", "Listing benefits"),
            cell: (tier) => listingBenefitText(tier, lang),
          },
        ];
  const mine = (
    <span className="inline-flex items-center gap-1 text-xs font-bold text-gold">
      <Check className="size-3.5" />
      {t("مستواك", "Your tier")}
    </span>
  );
  return (
    <div data-testid="guide-tier-table">
      <div className="hidden overflow-hidden rounded-xl border bg-card sm:block">
        <table className="w-full text-sm">
          <thead className="bg-gold/10 text-xs">
            <tr>
              <th className="p-3 text-start font-bold">{t("المستوى", "Tier")}</th>
              {columns.map((column) => (
                <th key={column.key} className="p-3 text-start font-bold">
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tiers.map((tier) => (
              <tr
                key={tier.level}
                aria-current={tier.level === current ? "true" : undefined}
                className={`border-t align-top ${tier.level === current ? "bg-gold/10" : ""}`}
              >
                <td className="p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <TierBadge tier={tier} />
                    {tier.level === current && mine}
                  </div>
                </td>
                {columns.map((column) => (
                  <td key={column.key} className="p-3 leading-relaxed">
                    {column.cell(tier)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="space-y-3 sm:hidden">
        {tiers.map((tier) => (
          <li
            key={tier.level}
            data-tier={tier.color}
            aria-current={tier.level === current ? "true" : undefined}
            className={`rounded-xl border border-s-4 border-s-tier bg-card p-4 ${tier.level === current ? "bg-gold/10" : ""}`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <TierBadge tier={tier} />
              {tier.level === current && mine}
            </div>
            <dl className="mt-3 space-y-2 text-sm">
              {columns.map((column) => (
                <div key={column.key}>
                  <dt className="text-xs text-muted-foreground">{column.label}</dt>
                  <dd className="mt-0.5 leading-relaxed">{column.cell(tier)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </div>
  );
}
