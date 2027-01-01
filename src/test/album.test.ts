import { describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    const chain = { middleware: () => chain, inputValidator: () => chain, handler: (fn: unknown) => fn };
    return chain;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
import { albumImage, albumStats, sortAlbum, type AlbumEntry } from "@/lib/album";
import { getAlbum, getAlbumSummary } from "@/lib/album.functions";

const entry = (id: number, country: number, quantity: number, year = 2000, q_id = `X-${id}`) =>
  ({ note_id: id, quantity, banknote: { id, country_id: country, year_released: year, q_id } }) as unknown as AlbumEntry;

describe("ألبوم عملاتي", () => {
  it("counts total banknotes, total pieces and countries separately", () => {
    // Two different banknotes from one country (3 + 1 pieces) and one from another (2 pieces).
    expect(albumStats([entry(1, 10, 3), entry(2, 10, 1), entry(3, 20, 2)])).toEqual({ notes: 3, pieces: 6, countries: 2 });
    expect(albumStats([])).toEqual({ notes: 0, pieces: 0, countries: 0 });
  });

  it("orders the album by country name from أ to ي, then by year", () => {
    const names: Record<number, string> = { 1: "مصر", 2: "الأردن", 3: "قطر" };
    const sorted = sortAlbum([entry(1, 1, 1), entry(2, 3, 1), entry(3, 2, 1, 1995), entry(4, 2, 1, 1975)], (id) => names[id] ?? "", "ar");
    expect(sorted.map((e) => e.note_id)).toEqual([4, 3, 2, 1]);
  });

  it("orders by the English country name when the page is English", () => {
    const names: Record<number, string> = { 1: "Egypt", 2: "Jordan", 3: "Qatar" };
    const sorted = sortAlbum([entry(1, 3, 1), entry(2, 2, 1), entry(3, 1, 1)], (id) => names[id] ?? "", "en");
    expect(sorted.map((e) => e.note_id)).toEqual([3, 2, 1]);
  });

  it("asks storage for a lighter image and leaves other links untouched", () => {
    expect(albumImage("https://x.test/storage/v1/object/public/qurtapedia-media/a.png", 1000)).toBe(
      "https://x.test/storage/v1/render/image/public/qurtapedia-media/a.png?width=1000&quality=75&resize=contain",
    );
    expect(albumImage("/front.png", 1000)).toBe("/front.png");
    expect(albumImage(null, 1000)).toBe("");
  });

  it("refuses to open another member's album without the administrator role", async () => {
    const rpc = vi.fn(async () => ({ data: false, error: null }));
    const from = vi.fn();
    const handler = getAlbum as unknown as (input: unknown) => Promise<unknown>;
    await expect(
      handler({ data: { member: "11111111-1111-4111-8111-111111111111" }, context: { userId: "actor", supabase: { rpc, from } } }),
    ).rejects.toThrow("Forbidden");
    expect(rpc).toHaveBeenCalledWith("has_role", { _user_id: "actor", _role: "admin" });
    expect(from).not.toHaveBeenCalled();
  });

  it("refuses the all-members album table without the administrator role", async () => {
    const rpc = vi.fn(async () => ({ data: false, error: null }));
    const handler = getAlbumSummary as unknown as (input: unknown) => Promise<unknown>;
    await expect(handler({ data: { search: "", note: null, page: 1 }, context: { userId: "actor", supabase: { rpc } } })).rejects.toThrow("Forbidden");
    expect(rpc).toHaveBeenCalledTimes(1);
  });
});
