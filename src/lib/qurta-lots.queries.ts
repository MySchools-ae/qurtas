import { queryOptions } from "@tanstack/react-query";
import { getPublicLots, getAdminLots } from "./qurta-lots.functions";
export const publicLotsOptions = (data: { page?: number; ids?: number[]; note?: number } = {}) =>
  queryOptions({
    queryKey: ["qurta-lots", "public", data],
    queryFn: () => getPublicLots({ data }),
  });
export const adminLotsOptions = (page = 1) =>
  queryOptions({
    queryKey: ["qurta-lots", "admin", page],
    queryFn: () => getAdminLots({ data: { page } }),
  });
