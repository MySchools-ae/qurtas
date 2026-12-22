import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { DISPOSABLE_EMAIL_DOMAINS, isDisposableEmail, memberDirectoryGroup } from "@/lib/membership";

describe("member directory stages", () => {
  it("keeps unconfirmed registrations out of both members and awaiting approval", () => {
    expect(memberDirectoryGroup({ email_verified: false, approved_at: null })).toBe("unconfirmed");
    expect(memberDirectoryGroup({ email_verified: false, approved_at: "2026-12-22" })).toBe("unconfirmed");
  });
  it("moves confirmed self-registrations to awaiting approval, not to members", () => {
    expect(memberDirectoryGroup({ email_verified: true, approved_at: null })).toBe("pending");
  });
  it("includes confirmed approved accounts only in the member list", () => {
    expect(memberDirectoryGroup({ email_verified: true, approved_at: "2026-12-22" })).toBe("members");
  });
});

describe("known temporary email domains", () => {
  it("rejects known temporary addresses regardless of case or whitespace", () => {
    expect(isDisposableEmail(" member@10MINUTEMAIL.com ")).toBe(true);
    expect(isDisposableEmail("member@mailinator.com")).toBe(true);
  });
  it("does not reject a normal email or a lookalike domain", () => {
    expect(isDisposableEmail("member@gmail.com")).toBe(false);
    expect(isDisposableEmail("member@notmailinator.com")).toBe(false);
  });
  it("enforces every client-blocked domain in the Auth lifecycle trigger too", () => {
    const sql = readFileSync("drizzle/migrations/0031_member_directory_and_verified_approval.sql", "utf8");
    for (const domain of DISPOSABLE_EMAIL_DOMAINS) expect(sql).toContain(`'${domain}'`);
  });
});
