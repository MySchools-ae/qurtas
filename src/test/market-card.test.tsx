import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MarketCard, type PublicNote } from "@/components/souq/market-card";
import type { SouqItem } from "@/lib/souq";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));
vi.mock("@/components/storefront/currency-mark", () => ({
  CurrencyMark: () => <span>AED</span>,
}));
vi.mock("@/lib/currency", () => ({
  useCurrency: () => ({ currency: "AED" }),
  formatAmount: (value: number) => value.toFixed(2),
}));

const item = {
  id: 1, unit_price: 150, discount: 25, discount_type: "amount",
  discount_start: null, discount_end: null, stock: 1, published: true,
  deleted_at: null, is_demo: false, sold: false, condition_ids: [],
  front_face: "/front.png", back_face: "", additional_images: [],
  serial: "123456", serial_color: "default",
} as unknown as SouqItem;
const note = {
  id: 1, name_ar: "درهم واحد", name_en: "One dirham", slug: "one-dirham",
  denomination: "1", year_released: 1973, pick_id: "1a",
} as unknown as PublicNote;

function show(sold: boolean, is_demo = false) {
  render(<MarketCard item={{ ...item, sold, is_demo }} note={note} country={undefined}
    headlines={[]} grades={[]} conditions={[]} onAdd={() => {}} onVisit={() => {}} />);
  return screen.getByTestId("market-price-slot");
}

describe("Sold market card prices", () => {
  afterEach(cleanup);

  it("renders the prefix to the left of the serial in an Arabic card", () => {
    render(<MarketCard item={{ ...item, prefix: "2F", serial: "1234567" }} note={note}
      country={undefined} headlines={[]} grades={[]} conditions={[]}
      onAdd={() => {}} onVisit={() => {}} />);
    expect(screen.getByTestId("market-serial")).toHaveTextContent("2F 1234567");
    expect(screen.getByTestId("market-serial")).toHaveAttribute("dir", "ltr");
  });

  it("renders only the serial without a blank prefix", () => {
    show(false);
    expect(screen.getByTestId("market-serial").textContent).toBe("123456");
  });

  it("omits unavailable serial and grade instead of displaying dashes", () => {
    render(<MarketCard item={{ ...item, prefix: "", serial: "  " }} note={note}
      country={undefined} headlines={[]} grades={[]} conditions={[]}
      onAdd={() => {}} onVisit={() => {}} />);
    expect(screen.queryByTestId("market-serial")).not.toBeInTheDocument();
    expect(screen.queryByText("—")).not.toBeInTheDocument();
    expect(screen.getByText("1973")).toBeInTheDocument();
    expect(screen.getByText("1a")).toBeInTheDocument();
  });

  it("isolates an Arabic prefix from the serial so it stays on the left", () => {
    render(<MarketCard item={{ ...item, prefix: "أ 5", serial: "701529" }} note={note}
      country={undefined} headlines={[]} grades={[]} conditions={[]}
      onAdd={() => {}} onVisit={() => {}} />);
    expect(screen.getByTestId("market-serial")).toHaveTextContent("أ 5 701529");
    const prefix = screen.getByTestId("market-serial-prefix");
    const serial = screen.getByTestId("market-serial-number");
    expect(prefix.tagName).toBe("BDI");
    expect(serial).toHaveAttribute("dir", "ltr");
    expect(prefix.parentElement).toHaveAttribute("dir", "ltr");
  });

  it("hides both the sale price and original discounted price for a sold piece", () => {
    const slot = show(true);
    expect(within(slot).queryByText("125.00")).not.toBeInTheDocument();
    expect(within(slot).queryByText("150.00")).not.toBeInTheDocument();
    expect(within(slot).queryByText("AED")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "تم البيع" })).toBeDisabled();
  });

  it("keeps both prices visible for an available discounted piece", () => {
    const slot = show(false);
    expect(within(slot).getByText("125.00")).toBeInTheDocument();
    expect(within(slot).getByText("150.00")).toBeInTheDocument();
    expect(screen.queryByTestId("sold-ribbon")).not.toBeInTheDocument();
  });

  it("hides both prices for a display-only sample and prevents purchasing", () => {
    const slot = show(false, true);
    expect(within(slot).queryByText("125.00")).not.toBeInTheDocument();
    expect(within(slot).queryByText("150.00")).not.toBeInTheDocument();
    expect(within(slot).queryByText("AED")).not.toBeInTheDocument();
    expect(within(slot).getByText("للعرض فقط")).toBeInTheDocument();
    expect(screen.getByTestId("display-only-ribbon")).toHaveTextContent("للعرض فقط");
    expect(screen.getByRole("button", { name: "للعرض فقط" })).toBeDisabled();
  });

  it("uses display-only status consistently when both flags are selected", () => {
    const slot = show(true, true);
    expect(within(slot).getByText("للعرض فقط")).toBeInTheDocument();
    expect(screen.getByTestId("display-only-ribbon")).toHaveTextContent("للعرض فقط");
    expect(screen.queryByText("تم البيع")).not.toBeInTheDocument();
  });
});