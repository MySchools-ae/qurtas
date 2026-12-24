import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { QurtaLot, LotLink } from "./qurta-lots";
export async function readLots(
  client: SupabaseClient<Database>,
  input: { page?: number | undefined; ids?: number[] | undefined; note?: number | undefined },
  admin = false,
) {
  const page = Math.max(1, input.page ?? 1);
  let query = client
    .from("qurta_lot_catalog")
    .select("*", { count: "exact" })
    .is("deleted_at", null)
    .order("sort_key")
    .order("id");
  if (!admin) query = query.eq("published", true).gte("available_count", 2).gt("stock", 0);
  if (input.ids) query = query.in("id", input.ids);
  if (input.note) {
    const s = await client.from("souq_items").select("id").eq("qurtapedia_id", input.note);
    if (s.error) throw new Error(s.error.message);
    const links = await client
      .from("qurta_lot_items")
      .select("lot_id")
      .in(
        "item_id",
        s.data.map((i) => i.id),
      );
    if (links.error) throw new Error(links.error.message);
    query = query.in(
      "id",
      links.data.map((l) => l.lot_id),
    );
  }
  const size = input.ids ? 100 : 24;
  const r = await query.range((page - 1) * size, page * size - 1);
  if (r.error) throw new Error(r.error.message);
  const lots: QurtaLot[] = r.data.map((l) => ({
    id: l.id!,
    name_ar: l.name_ar ?? "",
    name_en: l.name_en ?? "",
    sort_code: l.sort_code ?? "",
    sort_key: l.sort_key,
    discount_percent: Number(l.discount_percent ?? 0),
    published: l.published ?? false,
    created_at: l.created_at!,
    updated_at: l.updated_at!,
    deleted_at: l.deleted_at,
  }));
  const links: LotLink[] = [];
  if (lots.length)
    for (let offset = 0; ;) {
      const x = await client
        .from("qurta_lot_items")
        .select("*")
        .in(
          "lot_id",
          lots.map((l) => l.id),
        )
        .order("lot_id")
        .order("position")
        .order("item_id")
        .range(offset, offset + 999);
      if (x.error) throw new Error(x.error.message);
      links.push(...x.data);
      if (!x.data.length) break;
      offset += x.data.length;
    }
  return { lots, links, total: r.count ?? 0, page };
}

export async function verifyLotCart(
  client: SupabaseClient<Database>,
  entries: { id: number; quantity: number }[],
) {
  const { lotSummary, cartStockFits } = await import("./qurta-lots");
  const { cartQuantity, salePrice } = await import("./souq");
  const { round2 } = await import("./checkout");
  const ids = entries.filter((e) => e.id < 0).map((e) => -e.id);
  const lots = await readLots(client, { ids });
  if (lots.lots.length !== ids.length) return { ok: false, total: 0 };
  const itemIds = [
    ...entries.filter((e) => e.id > 0).map((e) => e.id),
    ...lots.links.map((l) => l.item_id),
  ];
  const result = await client.from("souq_items").select("*").in("id", itemIds);
  if (result.error) throw new Error(result.error.message);
  const notes = await client
    .from("qurtapedias")
    .select("id")
    .eq("published", true)
    .is("deleted_at", null)
    .in(
      "id",
      result.data.map((i) => i.qurtapedia_id),
    );
  if (notes.error) throw new Error(notes.error.message);
  const items = result.data.filter((i) => notes.data.some((n) => n.id === i.qurtapedia_id));
  const stock: { id: number; units: number }[] = [];
  let total = 0;
  for (const e of entries) {
    if (e.id < 0) {
      const l = lots.lots.find((l) => l.id === -e.id);
      if (!l) return { ok: false, total: 0 };
      const s = lotSummary(l, lots.links, items);
      if (!s.visible || s.stock < e.quantity) return { ok: false, total: 0 };
      total += s.price * e.quantity;
      stock.push(...s.rows.map((r) => ({ id: r.item.id, units: r.units * e.quantity })));
    } else {
      const i = items.find((i) => i.id === e.id);
      if (!i || cartQuantity(i, e.quantity) !== e.quantity) return { ok: false, total: 0 };
      total += salePrice(i) * e.quantity;
      stock.push({ id: i.id, units: e.quantity });
    }
  }
  return { ok: cartStockFits(stock, items), total: round2(total) };
}
