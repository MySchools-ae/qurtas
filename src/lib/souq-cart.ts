import { recordSouqVisitFn } from "./souq.functions";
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

/** Browser-only: asks the server to count one inspection; the server decides who the visitor is. */
export function recordSouqVisit(id: number) {
  void recordSouqVisitFn({ data: id }).catch(() => {});
}
