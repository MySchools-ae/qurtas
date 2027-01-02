import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { findRatingConflict, type NoteRating } from "./note-ratings";

const deviceId = z.string().uuid();
const noteIds = z.array(z.number().int().positive()).min(1).max(100);
const overviewSchema = z.array(
  z.object({
    note_id: z.coerce.number().int(),
    average: z.coerce.number(),
    ratings: z.coerce.number().int(),
    my_stars: z.coerce.number().int().nullable(),
    device_rated: z.boolean(),
    member_rated: z.boolean(),
  }),
);

async function currentMemberId() {
  const { ratingMemberId } = await import("./note-ratings.server");
  return ratingMemberId();
}

/** Public aggregates plus the caller's own device/member state; individual raters stay private. */
export const getNoteRatings = createServerFn({ method: "GET" })
  .inputValidator((value: unknown) => z.object({ device_id: deviceId, note_ids: noteIds }).parse(value))
  .handler(async ({ data }): Promise<NoteRating[]> => {
    const memberId = await currentMemberId();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const result = await supabaseAdmin.rpc("qurtapedia_rating_overview", {
      p_device: data.device_id,
      // The SQL function accepts NULL; the generated RPC type marks this argument as required.
      p_member: memberId as unknown as string,
      p_notes: data.note_ids,
    });
    if (result.error) throw new Error("تعذر تحميل التقييمات / Could not load ratings");
    return overviewSchema.parse(result.data);
  });

export const submitNoteRating = createServerFn({ method: "POST" })
  .inputValidator((value: unknown) =>
    z.object({ note_id: z.number().int().positive(), device_id: deviceId, stars: z.number().int().min(1).max(5) }).parse(value),
  )
  .handler(async ({ data }) => {
    const memberId = await currentMemberId();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const note = await supabaseAdmin
      .from("qurtapedias")
      .select("id")
      .eq("id", data.note_id)
      .eq("published", true)
      .is("deleted_at", null)
      .maybeSingle();
    if (note.error) throw new Error("تعذر حفظ التقييم / Could not save the rating");
    if (!note.data) throw new Error("العملة غير متاحة / Banknote unavailable");

    const filter = memberId
      ? `device_id.eq.${data.device_id},member_id.eq.${memberId}`
      : `device_id.eq.${data.device_id}`;
    const conflictFor = async () => {
      const existing = await supabaseAdmin
        .from("qurtapedia_ratings")
        .select("device_id,member_id,stars")
        .eq("note_id", data.note_id)
        .or(filter)
        .limit(2);
      if (existing.error) throw new Error("تعذر حفظ التقييم / Could not save the rating");
      return findRatingConflict(existing.data, data.device_id, memberId);
    };

    const conflict = await conflictFor();
    if (conflict) return { ok: false as const, ...conflict };

    const inserted = await supabaseAdmin
      .from("qurtapedia_ratings")
      .insert({ note_id: data.note_id, device_id: data.device_id, member_id: memberId, stars: data.stars })
      .select("stars")
      .single();
    if (inserted.error) {
      // The unique indexes close the race between two simultaneous submissions.
      if (inserted.error.code === "23505") {
        const raced = await conflictFor();
        if (raced) return { ok: false as const, ...raced };
      }
      throw new Error("تعذر حفظ التقييم / Could not save the rating");
    }
    return { ok: true as const, stars: data.stars };
  });
