import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ShoppingCart, PackageOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Money } from "@/components/storefront/money";
import { useLang } from "@/lib/i18n";
import { lotSummary, lotCartItem, type QurtaLot, type LotLink } from "@/lib/qurta-lots";
import { addCartEntry, type SouqItem } from "@/lib/souq";
import { useCart } from "@/components/souq/cart-context";
export function LotCard({
  lot,
  links,
  items,
  priority = false,
}: {
  lot: QurtaLot;
  links: LotLink[];
  items: SouqItem[];
  priority?: boolean;
}) {
  const { t, pick } = useLang();
  const cart = useCart();
  const s = lotSummary(lot, links, items);
  const name = pick(lot.name_ar, lot.name_en);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <article
      className="overflow-hidden rounded-xl border border-gold/30 bg-card shadow-sm"
      data-testid={`lot-card-${lot.id}`}
    >
      <div
        className="relative flex h-56 items-center justify-center overflow-hidden bg-muted/40"
        onContextMenu={(e) => e.preventDefault()}
      >
        {s.rows.slice(0, 4).map((r, i) => (
          <img
            key={r.item.id}
            src={r.item.front_face}
            alt={r.item.order_code}
            width={260}
            height={130}
            {...(priority && i === 0
              ? { fetchPriority: "high" as const }
              : { loading: "lazy" as const })}
            draggable={false}
            className="absolute h-32 w-60 rounded-sm object-contain drop-shadow-md"
            style={{
              transform: `translate(${(i - (Math.min(s.rows.length, 4) - 1) / 2) * 22}px, ${i * 8}px) rotate(${(i - (Math.min(s.rows.length, 4) - 1) / 2) * 7}deg)`,
            }}
          />
        ))}
        <div aria-hidden className="souq-watermark">
          <span>قرطاس Qurtas</span>
        </div>
        {lot.discount_percent > 0 && (
          <span className="absolute start-3 top-3 rounded-full bg-gold px-3 py-1 text-xs font-bold text-primary-foreground">
            {t(`وفّر ${lot.discount_percent}%`, `Save ${lot.discount_percent}%`)}
          </span>
        )}
      </div>
      <div className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-lg font-bold">{name}</h2>
          {lot.sort_code && (
            <bdi dir="ltr" className="text-xs text-muted-foreground">
              {lot.sort_code}
            </bdi>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          {t(
            `${s.rows.reduce((n, r) => n + r.units, 0)} عملات · متبقي ${s.stock} مجموعة`,
            `${s.rows.reduce((n, r) => n + r.units, 0)} banknotes · ${s.stock} lots remaining`,
          )}
        </p>
        <div className="flex flex-wrap items-baseline gap-3">
          {lot.discount_percent > 0 && (
            <Money value={s.normal} className="text-sm text-muted-foreground line-through" />
          )}
          <Money value={s.price} className="text-xl font-bold text-gold" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button asChild variant="outline">
            <Link to="/qurtalots/$id" params={{ id: String(lot.id) }}>
              <PackageOpen />
              {t("عرض المحتويات", "View contents")}
            </Link>
          </Button>
          <Button
            disabled={!ready || !s.visible}
            onClick={() => {
              const item = lotCartItem(lot, s, name);
              if (item) {
                cart.setEntries(addCartEntry(cart.entries, item));
                cart.setOpen(true);
              }
            }}
          >
            <ShoppingCart />
            {t("أضف للسلة", "Add to cart")}
          </Button>
        </div>
      </div>
    </article>
  );
}
