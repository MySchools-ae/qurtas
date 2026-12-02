import { queryOptions } from "@tanstack/react-query";
import { getAdminNotes, getPublicNotes } from "./qurtapedia.functions";
export const adminNotesOptions = queryOptions({
  queryKey: ["qurtapedia", "admin"],
  queryFn: () => getAdminNotes(),
});
export const publicNotesOptions = queryOptions({
  queryKey: ["qurtapedia", "public"],
  queryFn: () => getPublicNotes(),
});
