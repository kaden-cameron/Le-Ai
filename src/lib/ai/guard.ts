import { getSource } from "../legal/sources";
import type { Citation } from "../analysis/types";

/**
 * Keeps only citations to sources the model was actually given.
 * This blocks invented laws/links, but it does NOT prove the model's reasoning is right.
 */
export function validCitations(ids: unknown, allowed: Set<string>): Citation[] {
  if (!Array.isArray(ids)) return [];
  const out: Citation[] = [];
  for (const id of ids) {
    if (typeof id !== "string" || !allowed.has(id)) continue;
    const s = getSource(id);
    if (s && !out.some((c) => c.sourceId === id)) out.push({ sourceId: s.id, title: s.title, reference: s.reference, url: s.url });
  }
  return out;
}

/**
 * Detects language that presents a legal conclusion as established fact.
 * Such text is replaced (not shown) because the product must not present unverified violations as facts.
 */
const OVERCLAIM = [
  /(?:^|[\s,;(])(e|é)\s+(totalmente\s+|claramente\s+|definitivamente\s+)?ilegal\b/iu,
  /\bviola(ção|cao)?\s+(confirmada|comprovada)/iu,
  /\bconfigura\s+crime\b/i,
  /(?:^|[\s,;(])(você|voce)\s+(vai|irá|ira)\s+ganhar\b/iu,
  /\bcom\s+certeza\s+(é|e)\s+(nula|abusiva|ilegal)\b/iu,
  /(?:^|[\s,;(])(é|e)\s+(nula|abusiva)\s+com\s+certeza\b/iu,
  /\bgarant(o|imos)\b/i,
];

export function hasOverclaim(text: string): boolean {
  return OVERCLAIM.some((re) => re.test(text));
}

/** Legal-looking references (art./lei/súmula) that are not in the allowed sources' references. */
export function mentionsUnknownLaw(text: string, allowed: Set<string>): boolean {
  const refs = [...allowed].map((id) => getSource(id)?.reference ?? "").join(" ");
  const laws = text.match(/\b(lei|lc|decreto)\s*(n[ºo°.]*\s*)?\d[\d.]*(\/\d{2,4})?/gi) ?? [];
  const digits = (s: string) => (s.match(/\d[\d.]*/)?.[0] ?? "").replace(/\./g, "");
  return laws.some((l) => {
    const d = digits(l);
    return d.length >= 3 && !refs.replace(/\./g, "").includes(d);
  });
}
