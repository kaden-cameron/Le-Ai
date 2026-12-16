import { getProvider, type LlmProvider } from "../ai/provider";
import { hasOverclaim, mentionsUnknownLaw, validCitations } from "../ai/guard";
import { norm, retrieveSources, tokenize } from "../legal/retrieve";
import { clauses } from "../analysis/rules";
import { redact } from "../analysis/redact";
import type { Citation, DocType } from "../analysis/types";
import { getSource } from "../legal/sources";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}
export interface ChatAnswer {
  answer: string;
  excerpts: string[];
  citations: Citation[];
  mode: "regras" | "ia";
}

const STOP = new Set(["que", "para", "com", "uma", "como", "por", "mais", "isso", "esse", "essa", "meu", "minha", "posso", "pode", "sobre", "qual", "quais", "tem", "ter", "sao", "nao", "sim", "contrato"]);

/** Finds the document passages most related to the question (keyword overlap). */
export function relevantExcerpts(docText: string, question: string, k = 3): string[] {
  const q = tokenize(question).filter((t) => !STOP.has(t));
  if (!q.length) return [];
  const stem = (t: string) => t.slice(0, 6);
  const qs = new Set(q.map(stem));
  return clauses(docText)
    .map((c) => ({ c, score: tokenize(c).filter((t) => qs.has(stem(t))).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .map((x) => x.c.slice(0, 450));
}

const SYSTEM = `Você responde dúvidas sobre UM documento enviado pela pessoa (contrato de aluguel ou financeiro), em português do Brasil simples.
- Responda só com base nos trechos do documento e nas fontes fornecidas. Se a resposta não estiver lá, diga que não encontrou.
- Nunca invente leis, artigos ou links. Cite fontes apenas pelo id entre colchetes, ex.: [inq-art37].
- Nunca afirme que algo é ilegal ou nulo com certeza; diga "pode", "parece", e recomende a Defensoria Pública ou um advogado em casos complexos.
- Não dê garantias de resultado. Seja breve (até 8 frases).`;

export async function answerQuestion(
  input: { docText: string; docType: DocType; question: string; history?: ChatTurn[] },
  provider: LlmProvider | null = getProvider(),
): Promise<ChatAnswer> {
  const doc = redact(input.docText);
  const question = input.question.trim().slice(0, 1000);
  const excerpts = relevantExcerpts(doc, question);
  const sources = retrieveSources(`${question} ${excerpts.join(" ")}`, input.docType, 3);
  const allowed = new Set(sources.map((s) => s.id));

  if (provider) {
    try {
      const ctx = `Trechos do documento:\n${excerpts.map((e, i) => `(${i + 1}) ${e}`).join("\n") || "(nenhum trecho relacionado encontrado)"}\n\nFontes permitidas:\n${sources.map((s) => `[${s.id}] ${s.reference} — ${s.summary}`).join("\n") || "(nenhuma)"}`;
      const history = (input.history ?? []).slice(-6).map((h) => ({ role: h.role, content: h.content.slice(0, 1500) }));
      const raw = await provider.complete([{ role: "system", content: SYSTEM }, ...history, { role: "user", content: `${ctx}\n\nPergunta: ${question}` }], { maxTokens: 700 });
      const used = [...raw.matchAll(/\[([a-z0-9-]+)\]/g)].map((m) => m[1]);
      if (!hasOverclaim(raw) && !mentionsUnknownLaw(raw, allowed)) {
        const answer = raw.replace(/\[([a-z0-9-]+)\]/g, (m, id) => (allowed.has(id) ? `[${getSource(id)!.reference}]` : "")).trim();
        return { answer, excerpts, citations: validCitations(used, allowed), mode: "ia" };
      }
    } catch (e) {
      console.warn("[ai] chat falhou; usando resposta por regras:", (e as Error).message);
    }
  }
  return { ...ruleAnswer(question, excerpts, sources.map((s) => s.id), allowed), mode: "regras" };
}

function ruleAnswer(question: string, excerpts: string[], ids: string[], allowed: Set<string>): Omit<ChatAnswer, "mode"> {
  const parts: string[] = [];
  if (excerpts.length) parts.push("Encontrei estes trechos do seu documento ligados à sua pergunta. Leia com atenção:");
  else parts.push("Não encontrei no seu documento um trecho claramente ligado a essa pergunta. Tente usar outras palavras, como as que aparecem no contrato.");
  const cits = validCitations(ids, allowed);
  if (cits.length) {
    parts.push("Estas fontes oficiais podem ajudar a entender o assunto:");
    for (const id of ids) {
      const s = getSource(id)!;
      parts.push(`• ${s.reference}: ${s.summary}`);
    }
  }
  if (/advogad|processar|justi[cç]a|despejo|cobran[cç]a|defensoria/.test(norm(question)))
    parts.push("Para uma situação como essa, procure a Defensoria Pública do seu estado, que oferece orientação jurídica gratuita.");
  parts.push("Esta resposta foi montada automaticamente, sem inteligência artificial, e pode não responder tudo. Não é orientação jurídica para o seu caso.");
  return { answer: parts.join("\n"), excerpts, citations: cits };
}
