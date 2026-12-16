import { describe, expect, it, beforeAll } from "vitest";
import { readFileSync, mkdtempSync, readdirSync, mkdirSync, utimesSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { validateUpload, UploadError } from "@/lib/upload/validate";
import { extractDocument, sweepStaleTemp, TEMP_PREFIX } from "@/lib/extract";
import { analyzeText } from "@/lib/analysis/analyze";
import { redact } from "@/lib/analysis/redact";
import { hasOverclaim } from "@/lib/ai/guard";

const fx = (f: string) => new Uint8Array(readFileSync(path.join(__dirname, "../fixtures", f)));

let tmp: string;
beforeAll(() => {
  tmp = mkdtempSync(path.join(os.tmpdir(), "lpm-test-base-"));
  process.env.LPM_TMP_DIR = tmp;
});

describe("upload validation", () => {
  it("accepts PDF and PNG by magic bytes", () => {
    expect(validateUpload(fx("aluguel.pdf"))).toBe("pdf");
    expect(validateUpload(fx("aluguel-foto.png"))).toBe("png");
  });
  it("rejects a fake PDF, empty files and oversized files", () => {
    expect(() => validateUpload(fx("falso.pdf"))).toThrow(UploadError);
    expect(() => validateUpload(new Uint8Array())).toThrow(/vazio/);
    expect(() => validateUpload(new Uint8Array(11 * 1024 * 1024).fill(0x25))).toThrow(/grande demais/);
  });
});

describe("extraction", () => {
  it("reads text from a digital PDF without OCR", async () => {
    const r = await extractDocument(fx("aluguel.pdf"), "pdf");
    expect(r.method).toBe("pdf-texto");
    expect(r.text).toContain("CONTRATO DE LOCAÇÃO");
  });
  it("OCRs a scanned PDF and a photo, and leaves no temp files", async () => {
    const scanned = await extractDocument(fx("aluguel-escaneado.pdf"), "pdf");
    expect(scanned.method).toBe("ocr");
    expect(scanned.text.toLowerCase()).toMatch(/loca[cç][aã]o/);
    expect(scanned.text).toMatch(/caução|caucao/i);
    const photo = await extractDocument(fx("financeiro-foto.png"), "png");
    expect(photo.method).toBe("ocr");
    expect(photo.text.toLowerCase()).toContain("empréstimo");
    expect(readdirSync(tmp).filter((n) => n.startsWith(TEMP_PREFIX))).toEqual([]);
  });
  it("sweeper removes stale temp dirs", async () => {
    const stale = path.join(tmp, `${TEMP_PREFIX}stale`);
    mkdirSync(stale);
    const old = new Date(Date.now() - 60 * 60_000);
    utimesSync(stale, old, old);
    expect(await sweepStaleTemp()).toBe(1);
  });
});

describe("redaction", () => {
  it("masks CPF, CNPJ, phone, e-mail, CEP and bank account", () => {
    const r = redact("CPF 123.456.789-09, CNPJ 12.345.678/0001-90, tel (21) 99876-5432, x@y.com, CEP 20000-000, conta 123456-7");
    expect(r).not.toMatch(/123\.456|12\.345\.678|99876|x@y|20000-000|123456-7/);
    expect(r).toContain("[CPF]");
  });
});

describe("rental analysis (rules, no AI)", () => {
  it("flags the expected clauses with sources and never calls them confirmed violations", async () => {
    const { text } = await extractDocument(fx("aluguel.pdf"), "pdf");
    const a = await analyzeText(text, "pdf-texto", { provider: null });
    expect(a.docType).toBe("aluguel");
    const ids = a.flags.map((f) => f.id);
    for (const id of ["garantia-dupla", "caucao-acima-3", "aluguel-antecipado", "reajuste-menor-anual", "multa-rescisoria-integral", "renuncia-benfeitorias", "despesas-extraordinarias"])
      expect(ids).toContain(id);
    for (const f of a.flags) {
      expect(f.citations.length).toBeGreaterThan(0);
      expect(f.citations.every((c) => c.url.startsWith("https://"))).toBe(true);
      expect(f.excerpt).not.toMatch(/123\.456\.789/); // redacted
    }
    expect(a.keyFacts.find((k) => k.label === "Valor do aluguel")?.value).toBe("R$ 900,00");
    expect(a.uncertainty.join(" ")).toMatch(/Nenhum deles é uma violação confirmada/);
    for (const f of a.flags) expect(hasOverclaim(`${f.title} ${f.explanation} ${f.whyItMatters}`)).toBe(false);
    expect(ids).not.toContain("renuncia-generica"); // benfeitoria waiver must not also be flagged as generic waiver
    expect(a.mode).toBe("regras");
  });
  it("analyzes the scanned version too (OCR path end-to-end)", async () => {
    const ex = await extractDocument(fx("aluguel-escaneado.pdf"), "pdf");
    const a = await analyzeText(ex.text, ex.method, { provider: null, ocrNote: ex.ocrConfidenceNote });
    expect(a.docType).toBe("aluguel");
    expect(a.flags.length).toBeGreaterThanOrEqual(5);
    expect(a.uncertainty[0]).toMatch(/OCR/);
  });
});

describe("financial analysis (rules, no AI)", () => {
  it("flags late fee >2%, prepayment ban, tied sale, missing CET and rate", async () => {
    const { text } = await extractDocument(fx("financeiro.pdf"), "pdf");
    const a = await analyzeText(text, "pdf-texto", { provider: null });
    expect(a.docType).toBe("financeiro");
    const titles = a.flags.map((f) => f.id);
    for (const id of ["multa-mora-acima-2", "quitacao-antecipada", "venda-casada", "vencimento-antecipado", "renuncia-generica"]) expect(titles).toContain(id);
    expect(a.flags.some((f) => f.title.includes("Custo Efetivo Total"))).toBe(true);
    expect(a.nextSteps.join(" ")).toMatch(/Procon/);
  });
  it("does not invent findings for a non-contract", async () => {
    const { text } = await extractDocument(fx("nao-contrato.pdf"), "pdf");
    const a = await analyzeText(text, "pdf-texto", { provider: null });
    expect(a.docType).toBe("desconhecido");
    expect(a.flags).toEqual([]);
    expect(a.summary).toMatch(/Não conseguimos identificar/);
  });
});
