// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearRememberedIdentifier, forgetRemember, rememberedLogin, setRemember } from "@/lib/remember";

beforeEach(() => {
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe("remembered sign-in identifier", () => {
  it.each(["member@example.com", "9711234"])("remembers %s after successful remembered sign-in", (identifier) => {
    setRemember(true, ` ${identifier} `);
    expect(rememberedLogin()).toEqual({ remember: true, identifier });
    expect(Object.keys(window.localStorage).sort()).toEqual(["qurtas-remember", "qurtas-remembered-identifier"]);
  });
  it("removes the identifier when remembering is not requested", () => {
    setRemember(true, "9711234");
    setRemember(false, "9715678");
    expect(rememberedLogin()).toEqual({ remember: false, identifier: "" });
    expect(window.localStorage.getItem("qurtas-remembered-identifier")).toBeNull();
  });
  it("clears the saved identifier as soon as remember me is unchecked", () => {
    setRemember(true, "9711234");
    clearRememberedIdentifier();
    expect(rememberedLogin().identifier).toBe("");
  });
  it("keeps the requested identifier after session preference cleanup", () => {
    setRemember(true, "9711234");
    forgetRemember();
    expect(rememberedLogin().identifier).toBe("9711234");
  });
  it("does not break sign-in when storage is unavailable", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
    expect(() => setRemember(true, "9711234")).not.toThrow();
    expect(rememberedLogin()).toEqual({ remember: true, identifier: "" });
  });
});