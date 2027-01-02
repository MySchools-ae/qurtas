export const RATING_DEVICE_KEY = "qurtas-rating-device-v1";

export type NoteRating = {
  note_id: number;
  average: number;
  ratings: number;
  my_stars: number | null;
  device_rated: boolean;
  member_rated: boolean;
};

export type RatingConflict = {
  reason: "device" | "member";
  stars: number;
};

export type ExistingRating = {
  device_id: string;
  member_id: string | null;
  stars: number;
};

/** A member conflict wins when both limits match, so the message names the account rule. */
export function findRatingConflict(
  rows: readonly ExistingRating[],
  deviceId: string,
  memberId: string | null,
): RatingConflict | null {
  const member = memberId ? rows.find((row) => row.member_id === memberId) : undefined;
  const device = rows.find((row) => row.device_id === deviceId);
  const found = member ?? device;
  if (!found) return null;
  return { reason: member ? "member" : "device", stars: found.stars };
}

export function isRatingDeviceId(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
