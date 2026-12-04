import { queryOptions } from "@tanstack/react-query";
import { getPublicSouq, getAdminSouq } from "./souq.functions";
export const publicSouqOptions = queryOptions({
  queryKey: ["souq", "public"],
  queryFn: () => getPublicSouq(),
});
export const adminSouqOptions = queryOptions({
  queryKey: ["souq", "admin"],
  queryFn: () => getAdminSouq(),
});
