import { useLang } from "@/lib/i18n";
import { CANCEL_REASON_LABELS, ORDER_STATE_LABELS, orderExpiresAt, orderState } from "@/lib/checkout";

const TONES = {
  pending: "border-gold/60 bg-gold/10 text-foreground",
  completed: "border-finance-ink/40 bg-finance-ink/10 text-finance-ink",
  cancelled: "border-border bg-muted text-muted-foreground",
} as const;

/** Day and time in the viewer's own time zone, so the automatic-cancellation moment reads correctly. */
export function OrderDeadline({ createdAt }: { createdAt: string }) {
  const at = orderExpiresAt(createdAt);
  // Day/month/year with a 24-hour clock in both languages, matching the site's other dates.
  const text = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(at);
  return (
    <time dateTime={at.toISOString()} dir="ltr" className="whitespace-nowrap" suppressHydrationWarning>
      {text}
    </time>
  );
}

/** Status of a purchase request: awaiting confirmation, completed, or cancelled with who cancelled it. */
export function OrderStateBadge({ order }: { order: { status: string; confirmed_at: string | null; cancel_reason: string; created_at: string } }) {
  const { t } = useLang();
  const state = orderState(order);
  const label = ORDER_STATE_LABELS[state];
  const reason = state === "cancelled" ? CANCEL_REASON_LABELS[order.cancel_reason] : undefined;
  return (
    <span className="inline-flex flex-col items-start gap-1" data-testid="order-state" data-state={state}>
      <span className={`inline-block whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-semibold ${TONES[state]}`}>
        {t(label.ar, label.en)}
      </span>
      {reason && <span className="text-xs text-muted-foreground">{t(reason.ar, reason.en)}</span>}
      {state === "pending" && (
        <span className="text-xs text-muted-foreground">
          {t("يُلغى تلقائياً", "Auto-cancels")} <OrderDeadline createdAt={order.created_at} />
        </span>
      )}
    </span>
  );
}
