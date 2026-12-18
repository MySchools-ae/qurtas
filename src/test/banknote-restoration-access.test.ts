import { describe, expect, it, vi } from "vitest";
const { inference } = vi.hoisted(() => ({ inference: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({
    middleware() {
      return this;
    },
    inputValidator() {
      return this;
    },
    handler: (handler: unknown) => handler,
  }),
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/lib/banknote-restoration.server", () => ({ restoreBanknoteCrop: inference }));
import { restoreBanknote } from "@/lib/banknote-restoration.functions";
type Context = {
  data: { image: Blob; mask: Blob; consent: "yes" };
  context: { userId: string; supabase: { rpc: ReturnType<typeof vi.fn> } };
};
// The mocked builder exposes the actual handler, without bypassing its role check.
const handler = restoreBanknote as unknown as (input: Context) => Promise<unknown>;
describe("restoration admin authorization", () => {
  it("refuses a member before invoking inference", async () => {
    inference.mockClear();
    const rpc = vi.fn().mockResolvedValue({ data: false, error: null });
    await expect(
      handler({
        data: { image: new Blob(), mask: new Blob(), consent: "yes" },
        context: { userId: "member", supabase: { rpc } },
      }),
    ).rejects.toThrow("Forbidden");
    expect(inference).not.toHaveBeenCalled();
    expect(rpc).toHaveBeenCalledWith("has_role", { _user_id: "member", _role: "admin" });
  });
  it("refuses failed role checks, even if data is truthy", async () => {
    inference.mockClear();
    const rpc = vi.fn().mockResolvedValue({ data: true, error: { message: "unavailable" } });
    await expect(
      handler({
        data: { image: new Blob(), mask: new Blob(), consent: "yes" },
        context: { userId: "admin", supabase: { rpc } },
      }),
    ).rejects.toThrow();
    expect(inference).not.toHaveBeenCalled();
  });
});
