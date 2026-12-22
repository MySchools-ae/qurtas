import { describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    const chain = { middleware: () => chain, inputValidator: () => chain, handler: (fn: unknown) => fn };
    return chain;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
import { getAdminMemberPreview } from "@/lib/membership.functions";
describe("read-only member preview authorization", () => {
  it("refuses a member without the administrator role before any privileged read", async () => {
    const rpc = vi.fn(async () => ({ data: false, error: null }));
    const handler = getAdminMemberPreview as unknown as (input: unknown) => Promise<unknown>;
    await expect(handler({ data: { member: "target" }, context: { userId: "actor", supabase: { rpc } } })).rejects.toThrow("Forbidden");
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("has_role", { _user_id: "actor", _role: "admin" });
  });
});
