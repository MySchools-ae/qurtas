import { describe, it, expect } from "vitest";
import {
  sanitizePolicy,
  policyChanged,
  policyDate,
  policySchema,
  policyTranslationInput,
  type SitePolicy,
} from "@/lib/site-policies";
const saved: SitePolicy = {
  slug: "terms",
  title_ar: "الشروط",
  title_en: "Terms",
  description_ar: "مقدمة",
  description_en: "Intro",
  body_ar: "<p>النص</p>",
  body_en: "<p>Text</p>",
  revision: 1,
  updated_at: "2026-12-21T03:00:00Z",
};
describe("site policy rules", () => {
  it("includes the source title, introduction and formatted body in both translation directions", () => {
    expect(policyTranslationInput(saved, "en")).toBe("<h2>الشروط</h2><p>مقدمة</p><p>النص</p>");
    expect(policyTranslationInput(saved, "ar")).toBe("<h2>Terms</h2><p>Intro</p><p>Text</p>");
  });
  it("preserves supported text size, colour, weight and strikethrough", () => {
    const html = sanitizePolicy(
      '<p><span style="color:#B68A35;font-size:24px;font-weight:300"><s>شرط</s></span></p>',
    );
    expect(html).toContain("color:#B68A35");
    expect(html).toContain("font-size:24px");
    expect(html).toContain("font-weight:300");
    expect(html).toContain("<s>شرط</s>");
  });
  it("rejects executable markup and unsafe CSS", () => {
    const html = sanitizePolicy(
      '<script>alert(1)</script><p onclick="alert(1)" style="position:fixed; background:url(javascript:alert(1))">النص</p>',
    );
    expect(html).toBe("<p>النص</p>");
  });
  it("makes safe external links safe to open", () => {
    const html = sanitizePolicy('<a href="https://qurtas.net" rel="opener">قرطاس</a>');
    expect(html).toContain('href="https://qurtas.net"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('target="_blank"');
    expect(sanitizePolicy('<a href="javascript:alert(1)">رابط</a>')).not.toContain("href=");
  });
  it("preserves selected image width and alignment while refusing data images", () => {
    const html = sanitizePolicy(
      '<img src="https://qurtas.net/test.png" alt="عملة" style="width:50%;margin-left:auto;margin-right:0" onerror="alert(1)"/>',
    );
    expect(html).toContain("width:50%");
    expect(html).toContain("margin-left:auto");
    expect(html).toContain("margin-right:0");
    expect(html).not.toContain("onerror");
    expect(sanitizePolicy('<img src="data:image/svg+xml,evil"/>')).not.toContain("src=");
  });
  it("marks body or title changes as unsaved, not metadata changes", () => {
    expect(policyChanged({ ...saved, body_ar: "<p>تعديل</p>" }, saved)).toBe(true);
    expect(policyChanged({ ...saved, title_en: "Updated terms" }, saved)).toBe(true);
    expect(policyChanged({ ...saved, revision: 2, updated_at: "2026-12-22" }, saved)).toBe(false);
  });
  it("formats the update date in the owner's day/month/year format", () => {
    expect(policyDate(saved.updated_at)).toBe("21/12/2026");
    expect(policyDate("bad")).toBe("");
  });
  it("requires both policy titles and a revision for safe saving", () => {
    expect(policySchema.safeParse(saved).success).toBe(true);
    expect(policySchema.safeParse({ ...saved, title_ar: "" }).success).toBe(false);
    expect(policySchema.safeParse({ ...saved, revision: 0 }).success).toBe(false);
  });
});
