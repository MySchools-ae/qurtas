import { beforeEach, describe, expect, it, vi } from "vitest";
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
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
import "@/lib/site-policies.functions";
const saveHandler = () => {
  const fn = mock.handlers[2];
  if (!fn) throw new Error("Missing save handler");
  return fn;
};
const record = {
  slug: "terms",
  revision: 1,
  title_ar: "شروط",
  title_en: "Terms",
  description_ar: "",
  description_en: "",
  body_ar: '<p onclick="evil()">النص</p>',
  body_en: "<p>Text</p>",
};
function context(admin: boolean, result: { data: unknown; error: unknown }) {
  const builder = {
    update: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    select: vi.fn(() => builder),
    maybeSingle: vi.fn(async () => result),
  };
  return {
    builder,
    context: {
      userId: "test-member",
      supabase: {
        rpc: vi.fn(async () => ({ data: admin, error: null })),
        from: vi.fn(() => builder),
      },
    },
  };
}
describe("policy save permissions and revision rules", () => {
  beforeEach(() => vi.clearAllMocks());
  it("refuses a member without the administrator role before any write", async () => {
    const test = context(false, { data: record, error: null });
    await expect(saveHandler()({ data: record, context: test.context })).rejects.toThrow(
      "Forbidden",
    );
    expect(test.context.supabase.from).not.toHaveBeenCalled();
  });
  it("saves only the requested revision and removes executable attributes", async () => {
    const test = context(true, { data: record, error: null });
    await expect(saveHandler()({ data: record, context: test.context })).resolves.toEqual(record);
    expect(test.builder.eq).toHaveBeenCalledWith("slug", "terms");
    expect(test.builder.eq).toHaveBeenCalledWith("revision", 1);
    expect(test.builder.update).toHaveBeenCalledWith(
      expect.objectContaining({ body_ar: "<p>النص</p>" }),
    );
  });
  it("refuses a stale revision rather than overwriting another administrator", async () => {
    const test = context(true, { data: null, error: null });
    await expect(saveHandler()({ data: record, context: test.context })).rejects.toThrow(
      "reload before saving",
    );
  });
});
