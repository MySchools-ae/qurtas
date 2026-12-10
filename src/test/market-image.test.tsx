import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MarketImage } from "@/components/souq/market-image";

vi.mock("@/lib/i18n", () => ({
  useLang: () => ({ t: (ar: string) => ar, dir: "rtl" }),
}));

function openPreview() {
  render(<MarketImage images={["/front.png", "/back.png"]} label="درهم واحد" />);
  fireEvent.click(screen.getByRole("button", { name: "تكبير صور القطعة" }));
  fireEvent.click(screen.getByRole("button", { name: /^تكبير$/ }));
  return screen.getByRole("region", { name: "معاينة العملة المكبّرة" });
}

function pointer(type: string, pointerId: number, clientX: number, clientY: number) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX, clientY });
  Object.defineProperty(event, "pointerId", { value: pointerId });
  return event;
}

describe("Market image panning", () => {
  afterEach(cleanup);

  it("moves the enlarged image with the hand in both directions", () => {
    const preview = openPreview();
    preview.scrollLeft = 100;
    preview.scrollTop = 80;

    fireEvent(preview, pointer("pointerdown", 1, 300, 240));
    expect(preview).toHaveAttribute("data-panning", "true");
    fireEvent(preview, pointer("pointermove", 1, 250, 200));
    expect(preview.scrollLeft).toBe(150);
    expect(preview.scrollTop).toBe(120);

    fireEvent(preview, pointer("pointerup", 1, 250, 200));
    expect(preview).toHaveAttribute("data-panning", "false");
  });

  it("lets the visitor turn hand dragging off and on", () => {
    const preview = openPreview();
    const hand = screen.getByRole("button", { name: "تحريك الصورة بالسحب" });
    expect(hand).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(hand);
    expect(hand).toHaveAttribute("aria-pressed", "false");
    fireEvent(preview, pointer("pointerdown", 2, 100, 100));
    expect(preview).toHaveAttribute("data-panning", "false");

    fireEvent.click(hand);
    expect(hand).toHaveAttribute("aria-pressed", "true");
  });
});
