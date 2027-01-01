import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  ALBUM_CONDITIONS,
  ALBUM_NOTE_COLUMNS,
  ALBUM_NOTE_MAX,
  ALBUM_PAGE_SIZE,
  ALBUM_QUANTITY_MAX,
  albumCondition,
  isUuid,
  type AlbumEntry,
  type AlbumNote,
} from "./album";

const noteId = z.number().int().positive();

/** Banknote ids in the signed-in member's album, and whether the account may use the album. */
export const getMyAlbumIds = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const profile = await context.supabase
      .from("profiles")
      .select("approved_at,disabled_at")
      .eq("id", context.userId)
      .maybeSingle();
    const usable = Boolean(profile.data && profile.data.approved_at && !profile.data.disabled_at);
    const ids: number[] = [];
    if (!usable) return { usable, ids };
    for (let offset = 0; ; offset += 1000) {
      const page = await context.supabase
        .from("member_album_items")
        .select("note_id")
        .eq("member_id", context.userId)
        .order("note_id")
        .range(offset, offset + 999);
      if (page.error) throw new Error(page.error.message);
      ids.push(...page.data.map((row) => row.note_id));
      if (page.data.length < 1000) break;
    }
    return { usable, ids };
  });

/** Adds or removes one banknote; row-level rules keep every member inside their own album. */
export const setAlbumItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({ note_id: noteId, in_album: z.boolean() }).parse(v))
  .handler(async ({ data, context }) => {
    const table = context.supabase.from("member_album_items");
    const result = data.in_album
      ? await table
          .upsert(
            { member_id: context.userId, note_id: data.note_id },
            { onConflict: "member_id,note_id", ignoreDuplicates: true },
          )
          .select("note_id")
      : await table.delete().eq("member_id", context.userId).eq("note_id", data.note_id).select("note_id");
    if (result.error) throw new Error("تعذر تحديث الألبوم / Could not update the album");
    return { ok: true };
  });

export const updateAlbumItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z
      .object({
        note_id: noteId,
        quantity: z.number().int().min(1).max(ALBUM_QUANTITY_MAX).optional(),
        condition: z.enum(ALBUM_CONDITIONS).optional(),
        note: z.string().trim().max(ALBUM_NOTE_MAX).optional(),
      })
      .parse(v),
  )
  .handler(async ({ data, context }) => {
    if (data.quantity === undefined && data.condition === undefined && data.note === undefined) return { ok: true };
    const result = await context.supabase
      .from("member_album_items")
      // Only the edited field is written, so two quick edits never overwrite each other.
      .update({
        ...(data.quantity !== undefined ? { quantity: data.quantity } : {}),
        ...(data.condition !== undefined ? { condition: data.condition } : {}),
        ...(data.note !== undefined ? { note: data.note } : {}),
      })
      .eq("member_id", context.userId)
      .eq("note_id", data.note_id)
      .select("note_id");
    if (result.error || !result.data.length) throw new Error("تعذر حفظ التعديل / Could not save the change");
    return { ok: true };
  });

/** One album with live encyclopedia details. Another member's album is readable by administrators only. */
export const getAlbum = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({ member: z.string().max(60).optional() }).parse(v))
  .handler(async ({ data, context }) => {
    const own = !data.member || data.member === context.userId;
    const memberId = own ? context.userId : (data.member ?? "");
    if (!own) {
      const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
      if (role.error || !role.data) throw new Error("Forbidden");
      if (!isUuid(memberId)) return null;
    }
    const owner = await context.supabase
      .from("profiles")
      .select("id,member_no,full_name,approved_at")
      .eq("id", memberId)
      .maybeSingle();
    if (owner.error) throw new Error(owner.error.message);
    if (!owner.data) return null;
    const entries: AlbumEntry[] = [];
    for (let offset = 0; ; offset += 1000) {
      const page = await context.supabase
        .from("member_album_items")
        .select(`note_id,quantity,condition,note,created_at,banknote:qurtapedias!inner(${ALBUM_NOTE_COLUMNS})`)
        .eq("member_id", memberId)
        .eq("banknote.published", true)
        .is("banknote.deleted_at", null)
        .order("note_id")
        .range(offset, offset + 999);
      if (page.error) throw new Error(page.error.message);
      for (const row of page.data) {
        entries.push({
          note_id: row.note_id,
          quantity: row.quantity,
          condition: albumCondition(row.condition),
          note: row.note,
          created_at: row.created_at,
          banknote: row.banknote as unknown as AlbumNote,
        });
      }
      if (page.data.length < 1000) break;
    }
    return {
      own,
      owner: {
        id: owner.data.id,
        member_no: owner.data.member_no,
        full_name: owner.data.full_name,
        approved: owner.data.approved_at !== null,
      },
      entries,
    };
  });

const summarySchema = z.object({
  total: z.coerce.number(),
  rows: z.array(
    z.object({
      id: z.string(),
      member_no: z.string(),
      full_name: z.string(),
      email: z.string(),
      tier_level: z.number(),
      notes: z.number(),
      pieces: z.number(),
      countries: z.number(),
      last_added: z.string(),
      note_quantity: z.number(),
    }),
  ),
});
export type AlbumSummaryRow = z.infer<typeof summarySchema>["rows"][number];

/** Administrator table: every member with an album, optionally only owners of one banknote. */
export const getAlbumSummary = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z
      .object({
        search: z.string().trim().max(100).default(""),
        note: noteId.nullable().default(null),
        page: z.number().int().min(1).max(100000).default(1),
      })
      .parse(v),
  )
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (role.error || !role.data) throw new Error("Forbidden");
    const result = await context.supabase.rpc("admin_album_summary", {
      p_search: data.search,
      // The generated type marks the argument as required; null means "all banknotes".
      p_note: data.note as unknown as number,
      p_limit: ALBUM_PAGE_SIZE,
      p_offset: (data.page - 1) * ALBUM_PAGE_SIZE,
    });
    if (result.error) throw new Error(result.error.message);
    return summarySchema.parse(result.data);
  });
