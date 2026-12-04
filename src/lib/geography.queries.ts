import { queryOptions } from "@tanstack/react-query";
import {
  getAdminGeography,
  getCurrencyMarks,
  getPublicGeography,
} from "./geography.functions";
export const adminGeographyOptions = queryOptions({
  queryKey: ["geography", "admin"],
  queryFn: () => getAdminGeography(),
});
export const publicGeographyOptions = queryOptions({
  queryKey: ["geography", "public"],
  queryFn: () => getPublicGeography(),
});
export const publicCurrencyMarksOptions = queryOptions({
  queryKey: ["geography", "currency-marks"],
  queryFn: () => getCurrencyMarks(),
  staleTime: 10 * 60 * 1000,
});
