import { describe, expect, it, vi } from "vitest";
const mock = vi.hoisted(() => ({ handlers: [] as ((input: unknown) => Promise<unknown>)[] }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    const chain = {
      middleware: () => chain,
      inputValidator: () => chain,
      handler: (fn: (input: unknown) => Promise<unknown>) => {
        mock.handlers.push(fn);
        return fn;
      },
    };
    return chain;
  },
}));
vi.mock("@tanstack/react-start/server", () => ({
  getRequest: () => new Request("https://qurtas.test"),
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
import "@/lib/login-attempts.functions";

/** Declaration order in login-attempts.functions.ts: report, resend, list, delete, clear. */
describe("failed sign-in log is for administrators only", () => {
  it.each([
    ["list", 2],
    ["delete", 3],
    ["clear", 4],
  ])("refuses to %s for a member without the administrator role", async (_name, index) => {
    const handler = mock.handlers[index];
    if (!handler) throw new Error("Missing handler");
    const rpc = vi.fn(async () => ({ data: false, error: null }));
    const from = vi.fn();
    await expect(
      handler({ data: { id: 1 }, context: { userId: "member", supabase: { rpc, from } } }),
    ).rejects.toThrow("Forbidden");
    expect(rpc).toHaveBeenCalledWith("has_role", { _user_id: "member", _role: "admin" });
    expect(from).not.toHaveBeenCalled();
  });
});
