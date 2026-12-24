import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ShoppingCart, PackageOpen } from "lucide-react";
import { TableRow, TableCell } from "@/components/ui/table";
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
  view = "grid",
}: {
  lot: QurtaLot;
  links: LotLink[];
  items: SouqItem[];
  priority?: boolean;
  view?: "grid" | "table";
}) {
  const { t, pick } = useLang();
  const cart = useCart();
  const s = lotSummary(lot, links, items);
  const name = pick(lot.name_ar, lot.name_en);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const count = s.rows.reduce((n, r) => n + r.units, 0);
  const countLabel = t(`${count} عدد العملات المعروضة`, `${count} banknotes on display`);
  const images = (
    <div
      className={
        view === "table"
          ? "relative flex h-28 w-44 items-center justify-center overflow-hidden rounded-md bg-muted/40"
          : "relative flex h-64 items-center justify-center overflow-hidden bg-muted/40"
      }
      onContextMenu={(e) => e.preventDefault()}
    >
      {s.rows.slice(0, 4).map((r, i) => (
        <img
          key={r.item.id}
          src={r.item.front_face}
          alt={r.item.order_code}
          width={360}
          height={180}
          {...(priority && i === 0
            ? { fetchPriority: "high" as const }
            : { loading: "lazy" as const })}
          draggable={false}
          className={
            view === "table"
              ? "absolute h-20 w-32 rounded-sm object-contain drop-shadow-md"
              : "absolute h-44 w-[82%] max-w-[360px] rounded-sm object-contain drop-shadow-md"
          }
          style={{
            transform: `translate(${(i - (Math.min(s.rows.length, 4) - 1) / 2) * (view === "table" ? 9 : 14)}px, ${i * (view === "table" ? 3 : 6)}px) rotate(${(i - (Math.min(s.rows.length, 4) - 1) / 2) * 7}deg)`,
          }}
        />
      ))}
      <div aria-hidden className="souq-watermark">
        <span>قرطاس Qurtas</span>
      </div>
      {view === "grid" && lot.discount_percent > 0 && (
        <span className="absolute start-3 top-3 rounded-full bg-gold px-3 py-1 text-xs font-bold text-primary-foreground">
          {t(`وفّر ${lot.discount_percent}%`, `Save ${lot.discount_percent}%`)}
        </span>
      )}
    </div>
  );
  const prices = (
    <div className="flex flex-wrap items-baseline gap-3">
      {lot.discount_percent > 0 && (
        <Money value={s.normal} className="text-sm text-muted-foreground line-through" />
      )}
      <Money value={s.price} className="text-xl font-bold text-gold" />
    </div>
  );
  const actions = (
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
  );
  if (view === "table")
    return (
      <TableRow data-testid={`lot-row-${lot.id}`}>
        <TableCell>{images}</TableCell>
        <TableCell className="min-w-44 font-bold">{name}</TableCell>
        <TableCell className="whitespace-nowrap">{countLabel}</TableCell>
        <TableCell className="whitespace-nowrap">{lot.discount_percent}%</TableCell>
        <TableCell className="min-w-40">{prices}</TableCell>
        <TableCell className="min-w-72">{actions}</TableCell>
      </TableRow>
    );
  return (
    <article
      className="overflow-hidden rounded-xl border border-gold/30 bg-card shadow-sm"
      data-testid={`lot-card-${lot.id}`}
    >
      {images}
      <div className="space-y-4 p-5">
        <h2 className="text-lg font-bold">{name}</h2>
        <p className="text-sm text-muted-foreground">{countLabel}</p>
        {prices}
        {actions}
      </div>
    </article>
  );
}
