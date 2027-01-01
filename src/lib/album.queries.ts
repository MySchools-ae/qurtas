import { queryOptions, useQuery } from "@tanstack/react-query";
import { getAlbum, getMyAlbumIds } from "./album.functions";
import { useSessionUser } from "./session";

export const albumOptions = (member?: string) =>
  queryOptions({
    queryKey: ["album", "detail", member ?? "mine"],
    queryFn: () => getAlbum({ data: member ? { member } : {} }),
  });

export const albumIdsKey = (userId: string) => ["album", "ids", userId] as const;

/** Album membership for the signed-in member; visitors and unapproved accounts get `usable: false`. */
export function useAlbumIds() {
  const { data: user } = useSessionUser();
  const query = useQuery({
    queryKey: albumIdsKey(user?.id ?? ""),
    enabled: Boolean(user),
    queryFn: () => getMyAlbumIds(),
    staleTime: 60_000,
  });
  const usable = Boolean(user && query.data?.usable);
  return { userId: user?.id ?? "", usable, ids: new Set(usable ? (query.data?.ids ?? []) : []) };
}
