import { queryOptions } from "@tanstack/react-query";
import { getMembershipTiers, getMyMembership } from "./membership.functions";
export const membershipTiersOptions = queryOptions({
  queryKey: ["membership-tiers"],
  queryFn: () => getMembershipTiers(),
});
export const myMembershipOptions = queryOptions({
  queryKey: ["membership", "mine"],
  queryFn: () => getMyMembership(),
});
