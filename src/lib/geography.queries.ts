import { queryOptions } from "@tanstack/react-query";
import { getAdminGeography, getPublicGeography } from "./geography.functions";
export const adminGeographyOptions = queryOptions({
  queryKey: ["geography", "admin"],
  queryFn: () => getAdminGeography(),
});
export const publicGeographyOptions = queryOptions({
  queryKey: ["geography", "public"],
  queryFn: () => getPublicGeography(),
});
