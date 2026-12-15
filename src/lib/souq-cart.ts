import { supabase } from "@/integrations/supabase/client";
import type { StoredCartEntry } from "./souq";

export const CART_STORAGE_KEY = "qurtas-cart";
/** Fired after every cart write so the site-wide cart follows pages that add to it. */
export const CART_CHANGE_EVENT = "qurtas-cart-change";

/** Browser-only: reads the locally saved purchase request. */
export function readStoredCart(): StoredCartEntry[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((e): e is StoredCartEntry =>
        Boolean(e && typeof e.id === "number" && Number.isInteger(e.quantity) && e.quantity > 0),
      )
      .slice(0, 100);
  } catch {
    return [];
  }
}

export function writeStoredCart(entries: StoredCartEntry[]) {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(entries));
    window.dispatchEvent(new Event(CART_CHANGE_EVENT));
  } catch {}
}

/** Browser-only: counts one inspection per visitor per day through the visit RPC. */
export function recordSouqVisit(id: number) {
  try {
    let visitor = localStorage.getItem("qurtas-visitor");
    if (!visitor) {
      visitor = crypto.randomUUID();
      localStorage.setItem("qurtas-visitor", visitor);
    }
    void supabase.rpc("record_souq_visit", { p_item: id, p_visitor: visitor }).then(() => {});
  } catch {}
}
