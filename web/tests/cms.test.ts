import { describe, expect, it } from "vitest";
import { parseLegalBody } from "@/lib/cms/legal-body";
import { LEGAL_DEFAULTS } from "@/lib/cms/legal-defaults";
import { z } from "zod";
import { consentFields } from "@/lib/auth/consents";

describe("legal page text", () => {
  it("turns headings, bullets and paragraphs into blocks", () => {
    const blocks = parseLegalBody("## Who we are\nLine one\nline two\n\n- first\n- second\nAfter list");
    expect(blocks).toEqual([
      { kind: "h", text: "Who we are" },
      { kind: "p", text: "Line one line two" },
      { kind: "ul", items: ["first", "second"] },
      { kind: "p", text: "After list" },
    ]);
  });

  it("reads ### as a sub-heading", () => {
    expect(parseLegalBody("## 2. Collect\n### 2.1. Identity\nText")).toEqual([
      { kind: "h", text: "2. Collect" },
      { kind: "h3", text: "2.1. Identity" },
      { kind: "p", text: "Text" },
    ]);
  });

  it("keeps markup as plain text", () => {
    const [block] = parseLegalBody("<script>alert(1)</script>");
    expect(block).toEqual({ kind: "p", text: "<script>alert(1)</script>" });
  });

  it("ships starter text for both pages in both languages", () => {
    for (const page of ["privacy", "terms"] as const) {
      for (const lang of ["en", "bn"] as const) {
        const text = LEGAL_DEFAULTS[page][lang];
        expect(text.title).not.toBe("");
        expect(parseLegalBody(text.body).filter((b) => b.kind === "h").length).toBeGreaterThan(3);
        expect(text.body).not.toMatch(/Krishi|Steward/);
      }
    }
  });
});

describe("sign-up consents", () => {
  const schema = z.object(consentFields);

  it("requires terms and privacy, promotional messages optional", () => {
    expect(schema.safeParse({ acceptTerms: true, acceptPrivacy: true }).success).toBe(true);
    expect(schema.parse({ acceptTerms: true, acceptPrivacy: true }).marketingOptIn).toBe(false);
    expect(schema.safeParse({ acceptTerms: true, acceptPrivacy: false }).success).toBe(false);
    expect(schema.safeParse({ acceptPrivacy: true }).success).toBe(false);
  });
});
