import { describe, expect, it } from "vitest";
import { renderPaperSvg, renderPlainText } from "@/data/demo_samples";
import { TEST_DOCUMENTS, TEST_DOCUMENT_CATEGORY_LABELS, getTestDocument } from "@/data/test_documents";
import { VERDICT_PATTERNS } from "@/lib/plainOrientation";

describe("test document library (100 raw documents)", () => {
  it("has exactly 100 documents with sequential, unique ids", () => {
    expect(TEST_DOCUMENTS).toHaveLength(100);
    TEST_DOCUMENTS.forEach((doc, index) => {
      expect(doc.number).toBe(index + 1);
      expect(doc.id).toBe(`teste_${String(index + 1).padStart(3, "0")}`);
    });
    expect(new Set(TEST_DOCUMENTS.map((d) => d.id)).size).toBe(100);
    expect(new Set(TEST_DOCUMENTS.map((d) => d.title)).size).toBe(100);
  });

  it("covers every category", () => {
    for (const category of Object.keys(TEST_DOCUMENT_CATEGORY_LABELS)) {
      expect(TEST_DOCUMENTS.some((d) => d.category === category)).toBe(true);
    }
  });

  it("ships no reference extraction or expected result (always analyzed live)", () => {
    for (const doc of TEST_DOCUMENTS) {
      expect(Object.keys(doc).sort()).toEqual(["category", "description", "document", "id", "number", "title"]);
      expect(doc.document.blocks.some((b) => b.highlight)).toBe(false);
    }
  });

  it("renders every document to a valid SVG image and readable text", () => {
    for (const doc of TEST_DOCUMENTS) {
      const uri = renderPaperSvg(doc.document);
      expect(uri.startsWith("data:image/svg+xml;charset=utf-8,")).toBe(true);
      const svg = decodeURIComponent(uri.slice(uri.indexOf(",") + 1));
      expect(svg).toMatch(/^<svg [^>]*height="\d+"/);
      expect(svg).not.toContain("NaN");
      expect(svg).not.toContain("undefined");

      const text = renderPlainText(doc.document);
      expect(text.length).toBeGreaterThan(300);
      expect(text).toMatch(/FICTÍCIO/);
    }
  });

  it("keeps rendered pages short enough to stay legible after compression", () => {
    for (const doc of TEST_DOCUMENTS) {
      const uri = renderPaperSvg(doc.document);
      const svg = decodeURIComponent(uri.slice(uri.indexOf(",") + 1));
      const height = Number(svg.match(/height="(\d+)"/)?.[1]);
      expect(height).toBeLessThan(1500);
    }
  });

  it("does not contain verdict language in the source documents", () => {
    for (const doc of TEST_DOCUMENTS) {
      const text = renderPlainText(doc.document);
      for (const pattern of VERDICT_PATTERNS) {
        expect(text).not.toMatch(pattern);
      }
    }
  });

  it("looks documents up by id", () => {
    expect(getTestDocument("teste_042")?.number).toBe(42);
    expect(getTestDocument("teste_999")).toBeUndefined();
  });
});
