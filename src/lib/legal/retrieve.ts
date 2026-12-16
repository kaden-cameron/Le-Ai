import { LEGAL_SOURCES, type LegalSource } from "./sources";

/** Lowercase, strip accents — so "caução" matches "caucao". */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

export function tokenize(s: string): string[] {
  return norm(s)
    .split(/[^a-z0-9%]+/)
    .filter((t) => t.length > 2);
}

/**
 * Simple keyword retrieval over the seed corpus (MVP).
 * Swap for embeddings/pgvector when the final dataset exists (docs/DECISOES.md).
 */
export function retrieveSources(
  query: string,
  docType: "aluguel" | "financeiro" | "desconhecido",
  k = 4,
): LegalSource[] {
  const q = norm(query);
  const qTokens = new Set(tokenize(query));
  const scored = LEGAL_SOURCES.map((s) => {
    let score = 0;
    for (const kw of s.keywords) {
      const nk = norm(kw);
      if (nk.includes(" ") ? q.includes(nk) : qTokens.has(nk)) score += 3;
      else if (q.includes(nk)) score += 1;
    }
    for (const t of tokenize(s.title + " " + s.summary)) if (qTokens.has(t)) score += 0.3;
    if (docType !== "desconhecido" && s.appliesTo.includes(docType)) score *= 1.3;
    return { s, score };
  });
  return scored
    .filter((x) => x.score >= 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .map((x) => x.s);
}
