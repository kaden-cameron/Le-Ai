/**
 * Masks personal identifiers before text is sent to an AI provider, saved, or shown in excerpts.
 * Best effort: OCR noise can defeat patterns, so this reduces exposure but is not a guarantee.
 */
const RULES: Array<[RegExp, string]> = [
  [/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, "[CPF]"],
  [/\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/g, "[CNPJ]"],
  [/\b(RG|R\.G\.|identidade)\s*(n[ºo°.]*)?\s*[:\s]*[\dXx.\-/]{5,}/gi, "$1 [RG]"],
  [/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[E-MAIL]"],
  [/\(?\b\d{2}\)?\s?9?\d{4}-?\d{4}\b/g, "[TELEFONE]"],
  [/\b\d{5}-\d{3}\b/g, "[CEP]"],
  [/\b(ag[êe]ncia|ag\.)\s*[:nº°]*\s*\d{3,5}(-\d)?/gi, "$1 [AGÊNCIA]"],
  [/\b(conta( corrente| poupança)?|c\/c)\s*[:nº°]*\s*\d{4,12}(-[\dxX])?/gi, "$1 [CONTA]"],
];

export function redact(text: string): string {
  let out = text;
  for (const [re, rep] of RULES) out = out.replace(re, rep);
  return out;
}
