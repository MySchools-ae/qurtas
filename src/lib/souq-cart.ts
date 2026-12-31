import { recordSouqVisitFn } from "./souq.functions";
import type { StoredCartEntry } from "./souq";

/** The single shared cart of earlier versions; its contents are claimed once, then the key is removed. */
const LEGACY_CART_KEY = "qurtas-cart";
export const GUEST_CART_KEY = "qurtas-cart:guest";
/** Fired after every cart write so the site-wide cart follows pages that add to it. */
export const CART_CHANGE_EVENT = "qurtas-cart-change";

/** Each account keeps its own cart on the device; visitors share the guest cart. */
export function cartKey(owner: string | null) {
  return owner ? `qurtas-cart:member:${owner}` : GUEST_CART_KEY;
}

/** Whose cart reads and writes go to; the guest cart until the session is known. */
let cartOwner: string | null = null;

function parseCart(text: string | null): StoredCartEntry[] {
  try {
    const raw: unknown = JSON.parse(text || "[]");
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

/** Adds the extra entries to the base cart, summing quantities of the same item. */
export function mergeCarts(base: StoredCartEntry[], extra: StoredCartEntry[]): StoredCartEntry[] {
  const merged = base.map((e) => ({ ...e }));
  for (const entry of extra) {
    const existing = merged.find((e) => e.id === entry.id);
    if (existing) existing.quantity += entry.quantity;
    else merged.push({ ...entry });
  }
  return merged.slice(0, 100);
}

/**
 * Browser-only: switches the cart to the signed-in account, or to the guest cart when null.
 * Signing in moves the guest cart into the member's own cart; signing out leaves the member's
 * cart saved under their account, out of the next person's sight.
 */
export function setCartOwner(owner: string | null) {
  try {
    const legacy = localStorage.getItem(LEGACY_CART_KEY);
    if (legacy !== null) {
      // The old shared cart has no known owner: only the account using it right now may keep it.
      if (owner && localStorage.getItem(cartKey(owner)) === null) {
        localStorage.setItem(cartKey(owner), legacy);
      }
      localStorage.removeItem(LEGACY_CART_KEY);
    }
    if (owner) {
      const guest = parseCart(localStorage.getItem(GUEST_CART_KEY));
      if (guest.length > 0) {
        const own = parseCart(localStorage.getItem(cartKey(owner)));
        localStorage.setItem(cartKey(owner), JSON.stringify(mergeCarts(own, guest)));
        localStorage.removeItem(GUEST_CART_KEY);
      }
    }
  } catch {}
  cartOwner = owner;
  window.dispatchEvent(new Event(CART_CHANGE_EVENT));
}

/** Browser-only: reads the locally saved purchase request of the current account or visitor. */
export function readStoredCart(): StoredCartEntry[] {
  try {
    return parseCart(localStorage.getItem(cartKey(cartOwner)));
  } catch {
    return [];
  }
}

export function writeStoredCart(entries: StoredCartEntry[]) {
  try {
    localStorage.setItem(cartKey(cartOwner), JSON.stringify(entries));
    window.dispatchEvent(new Event(CART_CHANGE_EVENT));
  } catch {}
}

/** Browser-only: asks the server to count one inspection; the server decides who the visitor is. */
export function recordSouqVisit(id: number) {
  void recordSouqVisitFn({ data: id }).catch(() => {});
}
