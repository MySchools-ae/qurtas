import { describe, expect, it } from "vitest";
import { visitorIdFromAddress } from "@/lib/souq-visits";

describe("market visit identity", () => {
  it("gives one address one visitor id, whatever the browser sends", async () => {
    const a = await visitorIdFromAddress("203.0.113.7");
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    expect(await visitorIdFromAddress(" 203.0.113.7 , 10.0.0.1")).toBe(a);
    expect(await visitorIdFromAddress("203.0.113.8")).not.toBe(a);
  });
  it("does not count a visit without a known address", async () => {
    expect(await visitorIdFromAddress("")).toBeNull();
    expect(await visitorIdFromAddress(undefined)).toBeNull();
  });
});
