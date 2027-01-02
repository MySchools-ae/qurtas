import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { getNoteRatings } from "./note-ratings.functions";
import { isRatingDeviceId, RATING_DEVICE_KEY } from "./note-ratings";

/** A random, browser-local device id; it is not a member identity or a credential. */
export function useRatingDeviceId() {
  const [deviceId, setDeviceId] = useState("");
  useEffect(() => {
    let value = "";
    try {
      value = window.localStorage.getItem(RATING_DEVICE_KEY) ?? "";
      if (!isRatingDeviceId(value)) {
        value = window.crypto.randomUUID();
        window.localStorage.setItem(RATING_DEVICE_KEY, value);
      }
    } catch {
      // Restricted browser storage still gets a stable id for this page load.
      value = window.crypto.randomUUID();
    }
    setDeviceId(value);
  }, []);
  return deviceId;
}

export function useNoteRatings(noteIds: number[]) {
  const deviceId = useRatingDeviceId();
  const ids = [...new Set(noteIds)].sort((a, b) => a - b);
  const joined = ids.join(",");
  const query = useQuery({
    queryKey: ["qurtapedia", "ratings", deviceId, joined],
    queryFn: () => getNoteRatings({ data: { device_id: deviceId, note_ids: ids } }),
    enabled: Boolean(deviceId && joined),
    staleTime: 30_000,
  });
  return { ...query, deviceId };
}
