import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, readdir, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { extractText, getDocumentProxy } from "unpdf";
import { type FileKind, UploadError } from "../upload/validate";

const run = promisify(execFile);
export const TEMP_PREFIX = "lpm-";
export const MAX_PAGES = Number(process.env.MAX_PAGES ?? 20);
const MIN_TEXT_CHARS_PER_PAGE = 40;

export interface Extraction {
  text: string;
  pages: number;
  method: "pdf-texto" | "ocr";
  ocrConfidenceNote?: string;
}

/** Returns the base directory for temporary files (overridable for tests). */
export function tempBase(): string {
  return process.env.LPM_TMP_DIR || os.tmpdir();
}

async function pdfText(buf: Uint8Array): Promise<{ text: string; pages: number }> {
  try {
    const pdf = await getDocumentProxy(new Uint8Array(buf));
    const { totalPages, text } = await extractText(pdf, { mergePages: true });
    return { text: (text as string) ?? "", pages: totalPages };
  } catch {
    throw new UploadError("Não conseguimos abrir este PDF. Ele pode estar danificado ou protegido por senha.");
  }
}

async function tesseract(imagePath: string): Promise<string> {
  const bin = process.env.TESSERACT_PATH || "tesseract";
  const { stdout } = await run(bin, [imagePath, "stdout", "-l", "por", "--psm", "3"], { maxBuffer: 20 * 1024 * 1024, timeout: 120_000 });
  return stdout;
}

/**
 * OCR for photos and scanned PDFs, using local Tesseract (free, open source).
 * All intermediate files live in a private temp dir that is ALWAYS removed in `finally`.
 */
async function ocr(buf: Uint8Array, kind: FileKind, pages: number): Promise<string> {
  const dir = await mkdtemp(path.join(tempBase(), TEMP_PREFIX));
  try {
    if (kind === "pdf") {
      if (pages > MAX_PAGES) throw new UploadError(`O documento tem mais de ${MAX_PAGES} páginas. Envie só as páginas principais.`);
      const input = path.join(dir, "in.pdf");
      await writeFile(input, buf, { mode: 0o600 });
      const bin = process.env.PDFTOPPM_PATH || "pdftoppm";
      await run(bin, ["-r", "200", "-gray", "-png", input, path.join(dir, "p")], { timeout: 120_000 });
      const imgs = (await readdir(dir)).filter((f) => f.startsWith("p") && f.endsWith(".png")).sort();
      const parts: string[] = [];
      for (const img of imgs) parts.push(await tesseract(path.join(dir, img)));
      return parts.join("\n");
    }
    const input = path.join(dir, `in.${kind === "jpeg" ? "jpg" : kind}`);
    await writeFile(input, buf, { mode: 0o600 });
    return await tesseract(input);
  } catch (e) {
    if (e instanceof UploadError) throw e;
    throw new UploadError("Não conseguimos ler o texto da imagem. Tente uma foto mais nítida, com boa luz e o papel reto.");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export async function extractDocument(buf: Uint8Array, kind: FileKind): Promise<Extraction> {
  if (kind === "pdf") {
    const { text, pages } = await pdfText(buf);
    if (pages > MAX_PAGES) throw new UploadError(`O documento tem mais de ${MAX_PAGES} páginas. Envie só as páginas principais.`);
    if (text.replace(/\s/g, "").length >= MIN_TEXT_CHARS_PER_PAGE * pages) {
      return { text: cleanText(text), pages, method: "pdf-texto" };
    }
    const t = await ocr(buf, kind, pages);
    return { text: cleanText(t), pages, method: "ocr", ocrConfidenceNote: OCR_NOTE };
  }
  const t = await ocr(buf, kind, 1);
  return { text: cleanText(t), pages: 1, method: "ocr", ocrConfidenceNote: OCR_NOTE };
}

const OCR_NOTE =
  "O texto foi lido de uma imagem (OCR). Algumas palavras ou números podem ter sido lidos errado. Confira os valores no documento original.";

export function cleanText(t: string): string {
  return t.replace(/\r/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

/** Safety net: removes temp dirs left behind by a crash (older than maxAgeMs). */
export async function sweepStaleTemp(maxAgeMs = 10 * 60_000): Promise<number> {
  let removed = 0;
  const base = tempBase();
  for (const name of await readdir(base).catch(() => [] as string[])) {
    if (!name.startsWith(TEMP_PREFIX)) continue;
    const p = path.join(base, name);
    const s = await stat(p).catch(() => null);
    if (s && Date.now() - s.mtimeMs > maxAgeMs) {
      await rm(p, { recursive: true, force: true });
      removed++;
    }
  }
  return removed;
}
