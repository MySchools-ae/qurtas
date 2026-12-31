import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ShoppingCart } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { cartQuantity, type StoredCartEntry } from "@/lib/souq";
import { CART_CHANGE_EVENT, readStoredCart, setCartOwner, writeStoredCart } from "@/lib/souq-cart";
import { getSouqAccess } from "@/lib/souq.functions";
import { getCheckoutInfo } from "@/lib/rewards.functions";
import { publicSouqOptions } from "@/lib/souq.queries";
import { publicLotsOptions } from "@/lib/qurta-lots.queries";
import { lotSummary, lotCartItem } from "@/lib/qurta-lots";
import { MarketCart } from "./cart";

type CartContextValue = {
  entries: StoredCartEntry[];
  setEntries: (next: StoredCartEntry[]) => void;
  /** Units still available in the published market; 0 until inventory is known. */
  count: number;
  open: boolean;
  setOpen: (open: boolean) => void;
};

const CartContext = createContext<CartContextValue>({
  entries: [],
  setEntries: () => {},
  count: 0,
  open: false,
  setOpen: () => {},
});

/** Signed-in market access, shared by the market page and the cart drawer. */
export function useSouqAccess(enabled = true) {
  const accessFn = useServerFn(getSouqAccess);
  return useQuery({
    queryKey: ["souq", "access"],
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return { admin: false, views: [] };
      return accessFn();
    },
    retry: false,
    enabled,
  });
}

/** One cart for the whole site: every header opens the same drawer. */
export function CartProvider({ children }: { children: ReactNode }) {
  const { pick } = useLang();
  const [entries, setState] = useState<StoredCartEntry[]>([]);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const sync = () =>
      setState((prev) => {
        const next = readStoredCart();
        return JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
      });
    sync();
    window.addEventListener(CART_CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CART_CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  // Each account has its own cart: follow sign-in and sign-out, starting from the saved session.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setCartOwner(session?.user.id ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  const setEntries = useCallback((next: StoredCartEntry[]) => {
    setState(next);
    writeStoredCart(next);
  }, []);
  const { data: market } = useQuery({ ...publicSouqOptions, enabled: entries.length > 0 });
  const { data: access } = useSouqAccess(open);
  // A signed-in member's number and tier go into the purchase request.
  const { data: member } = useQuery({
    queryKey: ["membership", "badge"],
    enabled: open,
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return null;
      const r = await supabase
        .from("profiles")
        .select("member_no,membership_tiers(code,name_ar,name_en)")
        .eq("id", data.user.id)
        .maybeSingle();
      return r.data ?? null;
    },
  });
  const checkoutFn = useServerFn(getCheckoutInfo);
  const { data: checkout } = useQuery({
    queryKey: ["membership", "checkout"],
    enabled: open && Boolean(member),
    queryFn: () => checkoutFn(),
    retry: false,
  });
  const lotIds = entries.filter(e => e.id < 0).map(e => -e.id);
  const { data: lots } = useQuery({ ...publicLotsOptions({ ids: lotIds }), enabled: lotIds.length > 0 });
  const marketItems = market?.items ?? [];
  const lotItems = (lots?.lots ?? []).flatMap(l => {
    const item = lotCartItem(l, lotSummary(l, lots?.links ?? [], marketItems), pick(l.name_ar, l.name_en));
    return item ? [item] : [];
  });
  const items = [...marketItems, ...lotItems];
  const count = entries.reduce((sum, entry) => {
    const item = items.find((i) => i.id === entry.id);
    return sum + (item ? cartQuantity(item, entry.quantity) : 0);
  }, 0);
  return (
    <CartContext.Provider value={{ entries, setEntries, count, open, setOpen }}>
      {children}
      <MarketCart
        admin={access?.admin ?? false}
        open={open}
        onClose={() => setOpen(false)}
        entries={entries}
        items={items}
        onChange={setEntries}
        checkout={member ? (checkout ?? null) : null}
        member={
          member
            ? {
                no: member.member_no,
                code: member.membership_tiers.code,
                nameAr: member.membership_tiers.name_ar,
                nameEn: member.membership_tiers.name_en,
              }
            : null
        }
      />
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}

/** Header cart: hidden while the cart is empty. */
export function CartButton() {
  const { count, setOpen } = useCart();
  const { t } = useLang();
  if (count <= 0) return null;
  return (
    <button
      type="button"
      data-testid="header-cart"
      aria-label={t(`فتح العربة، ${count} قطعة`, `Open cart, ${count} items`)}
      title={t("عربة قرطاس", "Qurtas cart")}
      onClick={() => setOpen(true)}
      className="flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-gold/50 bg-card px-3 text-xs font-bold shadow-sm transition-colors hover:border-gold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
    >
      <ShoppingCart className="size-4 text-gold" aria-hidden="true" />
      <span className="min-w-5 rounded-full bg-gold px-1.5 text-center text-primary-foreground">
        {count}
      </span>
    </button>
  );
}
