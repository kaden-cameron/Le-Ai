export type DocType = "aluguel" | "financeiro" | "desconhecido";

/**
 * "atencao": worth reading carefully, may be legal.
 * "possivel_problema": may conflict with a legal rule — never a confirmed violation.
 */
export type FlagLevel = "atencao" | "possivel_problema";

export interface Citation {
  sourceId: string;
  title: string;
  reference: string;
  url: string;
}

export interface Flag {
  id: string;
  level: FlagLevel;
  title: string;
  excerpt: string; // passage from the document (already redacted)
  explanation: string; // plain PT-BR
  whyItMatters: string;
  citations: Citation[];
  origin: "regra" | "ia";
}

export interface KeyFact {
  label: string;
  value: string;
}

export interface Analysis {
  docType: DocType;
  docTypeLabel: string;
  summary: string;
  keyFacts: KeyFact[];
  flags: Flag[];
  nextSteps: string[];
  uncertainty: string[];
  mode: "regras" | "ia";
  extractionMethod: "pdf-texto" | "ocr";
  disclaimer: string;
}

export const DISCLAIMER =
  "O Lê Pra Mim dá informação e orientação. Não é advogado nem escritório de advocacia, e esta análise não é parecer jurídico. As fontes foram escolhidas com cuidado, mas isso não garante que a análise esteja correta para o seu caso. Para decisões importantes, procure a Defensoria Pública, o Procon ou um advogado.";
