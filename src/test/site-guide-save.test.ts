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
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
import "@/lib/site-guides.functions";
const saveHandler = () => {
  const fn = mock.handlers[2];
  if (!fn) throw new Error("Missing save handler");
  return fn;
};
const record = {
  slug: "rewards",
  revision: 1,
  title_ar: "نقاط",
  title_en: "Rewards",
  description_ar: "",
  description_en: "",
  example_ar: '<p onclick="evil()">مثال</p><script>x()</script>',
  example_en: "<p>Example</p>",
  example_visible: true,
  notice_ar: "<p>قسائم</p>",
  notice_en: "<p>Vouchers</p>",
  notice_visible: false,
};
function context(admin: boolean) {
  const builder = {
    update: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    select: vi.fn(() => builder),
    maybeSingle: vi.fn(async () => ({ data: record, error: null })),
  };
  return {
    builder,
    context: {
      userId: "test-member",
      supabase: { rpc: vi.fn(async () => ({ data: admin, error: null })), from: vi.fn(() => builder) },
    },
  };
}
describe("saving a guide", () => {
  it("refuses anyone who is not an administrator", async () => {
    const { builder, context: ctx } = context(false);
    await expect(saveHandler()({ data: record, context: ctx })).rejects.toThrow("Forbidden");
    expect(builder.update).not.toHaveBeenCalled();
  });
  it("strips executable markup and keeps the visibility choice", async () => {
    const { builder, context: ctx } = context(true);
    await saveHandler()({ data: record, context: ctx });
    expect(builder.update).toHaveBeenCalledWith(
      expect.objectContaining({ example_ar: "<p>مثال</p>", notice_visible: false }),
    );
    expect(builder.eq).toHaveBeenCalledWith("revision", 1);
  });
});
