import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("@/lib/souq.functions", () => ({ recordSouqVisitFn: vi.fn() }));
import {
  GUEST_CART_KEY,
  cartKey,
  readStoredCart,
  setCartOwner,
  writeStoredCart,
} from "@/lib/souq-cart";

describe("a cart per account", () => {
  beforeEach(() => {
    localStorage.clear();
    setCartOwner(null);
  });

  it("hides a member's cart from the next member on the same device", () => {
    setCartOwner("member-a");
    writeStoredCart([{ id: 7, quantity: 1 }]);
    setCartOwner(null);
    expect(readStoredCart()).toEqual([]);
    setCartOwner("member-b");
    expect(readStoredCart()).toEqual([]);
  });

  it("keeps a member's cart for their return", () => {
    setCartOwner("member-a");
    writeStoredCart([{ id: 7, quantity: 1 }]);
    setCartOwner(null);
    setCartOwner("member-a");
    expect(readStoredCart()).toEqual([{ id: 7, quantity: 1 }]);
  });

  it("moves the visitor's cart into the member's cart at sign-in and empties it", () => {
    writeStoredCart([
      { id: 7, quantity: 1 },
      { id: 9, quantity: 2 },
    ]);
    localStorage.setItem(cartKey("member-a"), JSON.stringify([{ id: 9, quantity: 1 }]));
    setCartOwner("member-a");
    expect(readStoredCart()).toEqual([
      { id: 9, quantity: 3 },
      { id: 7, quantity: 1 },
    ]);
    expect(localStorage.getItem(GUEST_CART_KEY)).toBeNull();
    setCartOwner(null);
    expect(readStoredCart()).toEqual([]);
  });

  it("never hands the old shared cart to someone who signs in later", () => {
    localStorage.setItem("qurtas-cart", JSON.stringify([{ id: 7, quantity: 1 }]));
    setCartOwner(null);
    expect(readStoredCart()).toEqual([]);
    setCartOwner("member-b");
    expect(readStoredCart()).toEqual([]);
    expect(localStorage.getItem("qurtas-cart")).toBeNull();
  });

  it("gives the old shared cart to the member signed in when it is found", () => {
    localStorage.setItem("qurtas-cart", JSON.stringify([{ id: 7, quantity: 1 }]));
    setCartOwner("member-a");
    expect(readStoredCart()).toEqual([{ id: 7, quantity: 1 }]);
  });
});
