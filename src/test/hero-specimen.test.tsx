import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeroSpecimen } from "@/components/home/hero-specimen";
import type { HomeNote } from "@/lib/home";

vi.mock("@/lib/i18n", () => ({ useLang: () => ({ t: (ar: string) => ar, pick: (ar: string) => ar || "" }) }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, params, search, ...props }: { to: string; params: { slug: string }; search: { from: string } }) =>
    <a {...props} href={`${to.replace("$slug", params.slug)}?from=${search.from}`} />,
}));
const notes = [1, 2, 3].map((id) => ({ id, slug: `note-${id}`, name_ar: `ورقة ${id}`, front_face: `/note-${id}.png` }) as HomeNote);
const open = (items = notes) => render(<HeroSpecimen notes={items} countries={[]} seed={0} />);
const tick = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe("Hero random slideshow", () => {
  beforeEach(() => { vi.useFakeTimers(); vi.spyOn(Math, "random").mockReturnValue(0.75); });
  afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });
  it("keeps the seeded note until ten seconds, then changes without repeating and updates its link", () => {
    open();
    tick(9999);
    expect(screen.getByRole("img")).toHaveAttribute("src", "/note-1.png");
    tick(1);
    expect(screen.getByRole("img")).toHaveAttribute("src", "/note-3.png");
    expect(screen.getByRole("link")).toHaveAttribute("href", "/qurtapedia/note-3?from=home");
    tick(10000);
    expect(screen.getByRole("img")).toHaveAttribute("src", "/note-2.png");
  });
  it("pauses on hover and keyboard focus and resumes on leaving", () => {
    const { container } = open();
    const card = container.firstElementChild!;
    fireEvent.mouseEnter(card); tick(20000);
    expect(screen.getByRole("img")).toHaveAttribute("src", "/note-1.png");
    fireEvent.mouseLeave(card);
    fireEvent.focus(screen.getByRole("link")); tick(10000);
    expect(screen.getByRole("img")).toHaveAttribute("src", "/note-1.png");
    fireEvent.blur(screen.getByRole("link")); tick(10000);
    expect(screen.getByRole("img")).toHaveAttribute("src", "/note-3.png");
  });
  it("lets visitors stop and restart and stops autoplay on manual shuffle", () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "إيقاف التبديل" })); tick(20000);
    expect(screen.getByRole("img")).toHaveAttribute("src", "/note-1.png");
    fireEvent.click(screen.getByRole("button", { name: "تشغيل التبديل" })); tick(10000);
    expect(screen.getByRole("img")).toHaveAttribute("src", "/note-3.png");
    fireEvent.click(screen.getByRole("button", { name: "ورقة أخرى" })); tick(20000);
    expect(screen.getByRole("img")).toHaveAttribute("src", "/note-2.png");
    expect(screen.getByRole("button", { name: "تشغيل التبديل" })).toBeInTheDocument();
  });
  it("does not start automatically with reduced motion", () => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    vi.spyOn(window, "matchMedia").mockReturnValue({ ...media, matches: true });
    open(); tick(20000);
    expect(screen.getByRole("img")).toHaveAttribute("src", "/note-1.png");
    expect(screen.getByRole("button", { name: "تشغيل التبديل" })).toBeInTheDocument();
  });
  it("keeps a single published image stable without offering a slideshow", () => {
    open(notes.slice(0, 1)); tick(20000);
    expect(screen.getByRole("img")).toHaveAttribute("src", "/note-1.png");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});