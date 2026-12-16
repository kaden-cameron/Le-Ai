import { getProvider, parseJsonObject, type LlmProvider } from "../ai/provider";
import { hasOverclaim, mentionsUnknownLaw, validCitations } from "../ai/guard";
import { LEGAL_SOURCES } from "../legal/sources";
import { retrieveSources } from "../legal/retrieve";
import { redact } from "./redact";
import { DOC_TYPE_LABEL, detectDocType, extractKeyFacts, runRules } from "./rules";
import { DISCLAIMER, type Analysis, type DocType, type Flag, type KeyFact } from "./types";

export const MAX_AI_CHARS = 24_000;

function ruleSummary(docType: DocType, facts: KeyFact[], flags: Flag[]): string {
  const intro =
    docType === "aluguel"
      ? "Este documento parece ser um contrato de aluguel de imóvel."
      : docType === "financeiro"
        ? "Este documento parece ser um contrato de crédito, empréstimo ou financiamento."
        : "Não conseguimos identificar com segurança o tipo deste documento. A análise abaixo pode ser limitada.";
  const factLine = facts.length ? ` Pelo que conseguimos ler: ${facts.map((f) => `${f.label.toLowerCase()}: ${f.value}`).join("; ")}.` : "";
  const p = flags.filter((f) => f.level === "possivel_problema").length;
  const a = flags.length - p;
  const flagLine = flags.length
    ? ` Encontramos ${flags.length} ponto(s) para você olhar com calma${p ? `, sendo ${p} que podem ir contra alguma regra da lei` : ""}${a && p ? ` e ${a} que merecem atenção` : ""}.`
    : " Não encontramos, nas regras que verificamos, pontos que pareçam problemáticos. Isso não quer dizer que o contrato esteja livre de problemas.";
  return intro + factLine + flagLine;
}

function nextSteps(docType: DocType, flags: Flag[]): string[] {
  const steps = [
    "Leia de novo os trechos marcados no seu documento original, com calma.",
    "Se ainda não assinou: peça por escrito a explicação ou a mudança das cláusulas que preocupam você antes de assinar.",
    "Guarde uma cópia do contrato e de todos os comprovantes de pagamento.",
  ];
  if (flags.some((f) => f.level === "possivel_problema"))
    steps.push("Como encontramos possíveis problemas, procure orientação gratuita na Defensoria Pública do seu estado antes de tomar uma decisão.");
  if (docType === "financeiro")
    steps.push("Se a empresa não resolver, você pode reclamar no Procon da sua cidade ou no site consumidor.gov.br.");
  if (docType === "aluguel") steps.push("Faça fotos e uma vistoria por escrito do estado do imóvel ao entrar e ao sair.");
  return steps;
}

const BASE_UNCERTAINTY = [
  "Esta análise automática pode errar ou deixar passar pontos importantes. Ela não substitui a leitura do documento inteiro.",
  "Marcamos pontos como \"possível problema\" ou \"atenção\". Nenhum deles é uma violação confirmada: só um advogado, a Defensoria ou a Justiça podem avaliar o seu caso concreto.",
  "Leis e entendimentos dos tribunais mudam. Confira a data e a fonte de cada referência.",
];

const SYSTEM_PROMPT = `Você ajuda pessoas no Brasil a entender contratos de aluguel e contratos financeiros. Escreva em português do Brasil simples, frases curtas, sem juridiquês, com respeito e sem estereótipos.
Regras obrigatórias:
- Use SOMENTE as fontes fornecidas (pelo id). Nunca invente leis, artigos, súmulas, links ou números.
- Nunca diga que algo é ilegal, crime ou nulo com certeza. Diga "pode ser", "parece", "vale confirmar".
- Diferencie "possivel_problema" (pode ir contra uma regra) de "atencao" (merece cuidado, pode ser permitido).
- Se não tiver certeza, diga isso.
- Responda APENAS com JSON no formato: {"resumo": string, "pontos": [{"titulo": string, "trecho": string, "explicacao": string, "porque_importa": string, "nivel": "atencao"|"possivel_problema", "fontes": [id]}], "incertezas": [string]}`;

interface AiPoint {
  titulo?: unknown;
  trecho?: unknown;
  explicacao?: unknown;
  porque_importa?: unknown;
  nivel?: unknown;
  fontes?: unknown;
}

async function aiEnrich(
  provider: LlmProvider,
  redacted: string,
  docType: DocType,
  ruleFlags: Flag[],
): Promise<{ summary?: string; extraFlags: Flag[]; uncertainty: string[] }> {
  const retrieved = new Map(retrieveSources(redacted.slice(0, 8000), docType, 8).map((s) => [s.id, s]));
  for (const f of ruleFlags) for (const c of f.citations) retrieved.set(c.sourceId, LEGAL_SOURCES.find((s) => s.id === c.sourceId)!);
  const allowed = new Set(retrieved.keys());
  const sourcesBlock = [...retrieved.values()].map((s) => `[${s.id}] ${s.reference} — ${s.summary}`).join("\n");
  const rulesBlock = ruleFlags.map((f) => `- (${f.level}) ${f.title}`).join("\n") || "(nenhum)";
  const user = `Tipo provável: ${DOC_TYPE_LABEL[docType]}
Fontes permitidas:
${sourcesBlock}

Pontos já encontrados por regras automáticas (não repita, apenas acrescente outros se houver):
${rulesBlock}

Documento (dados pessoais mascarados):
"""
${redacted.slice(0, MAX_AI_CHARS)}
"""`;
  const raw = await provider.complete(
    [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: user },
    ],
    { json: true },
  );
  const data = parseJsonObject(raw) as { resumo?: unknown; pontos?: unknown; incertezas?: unknown };
  const extraFlags: Flag[] = [];
  const points = Array.isArray(data.pontos) ? (data.pontos as AiPoint[]) : [];
  points.slice(0, 8).forEach((p, i) => {
    const text = `${p.titulo ?? ""} ${p.explicacao ?? ""} ${p.porque_importa ?? ""}`;
    const citations = validCitations(p.fontes, allowed);
    // Discard points without a verifiable source, with overclaiming, or citing laws we did not supply.
    if (!citations.length || hasOverclaim(text) || mentionsUnknownLaw(text, allowed)) return;
    if (typeof p.titulo !== "string" || typeof p.explicacao !== "string") return;
    extraFlags.push({
      id: `ia-${i}`,
      level: p.nivel === "possivel_problema" ? "possivel_problema" : "atencao",
      title: p.titulo.slice(0, 140),
      excerpt: typeof p.trecho === "string" ? redact(p.trecho).slice(0, 400) : "",
      explanation: p.explicacao.slice(0, 900),
      whyItMatters: typeof p.porque_importa === "string" ? p.porque_importa.slice(0, 600) : "",
      citations,
      origin: "ia",
    });
  });
  const summary = typeof data.resumo === "string" && !hasOverclaim(data.resumo) && !mentionsUnknownLaw(data.resumo, allowed) ? data.resumo.slice(0, 1500) : undefined;
  const uncertainty = Array.isArray(data.incertezas) ? data.incertezas.filter((x): x is string => typeof x === "string" && !hasOverclaim(x)).slice(0, 4) : [];
  return { summary, extraFlags, uncertainty };
}

export async function analyzeText(
  text: string,
  extractionMethod: "pdf-texto" | "ocr",
  opts: { provider?: LlmProvider | null; ocrNote?: string } = {},
): Promise<Analysis> {
  const redacted = redact(text);
  const docType = detectDocType(redacted);
  const flags = runRules(redacted, docType);
  const keyFacts = extractKeyFacts(redacted, docType);
  const uncertainty = [...BASE_UNCERTAINTY];
  if (opts.ocrNote) uncertainty.unshift(opts.ocrNote);
  if (docType === "desconhecido") uncertainty.unshift("Não identificamos se é um contrato de aluguel ou financeiro. As verificações automáticas foram limitadas.");
  if (redacted.length > MAX_AI_CHARS) uncertainty.push("O documento é longo; a análise por IA considerou só a primeira parte do texto.");

  let summary = ruleSummary(docType, keyFacts, flags);
  let mode: Analysis["mode"] = "regras";
  const provider = opts.provider === undefined ? getProvider() : opts.provider;
  if (provider && docType !== "desconhecido") {
    try {
      const ai = await aiEnrich(provider, redacted, docType, flags);
      if (ai.summary) summary = ai.summary;
      flags.push(...ai.extraFlags);
      uncertainty.push(...ai.uncertainty);
      uncertainty.push("Parte deste texto foi escrita por inteligência artificial e pode conter erros.");
      mode = "ia";
    } catch (e) {
      console.warn("[ai] falha na análise por IA; mantendo regras:", (e as Error).message);
      uncertainty.push("A análise por inteligência artificial não funcionou desta vez. Mostramos só as verificações automáticas.");
    }
  }
  if (mode === "regras")
    uncertainty.push("Esta análise usou só verificações automáticas por regras, sem inteligência artificial.");

  return {
    docType,
    docTypeLabel: DOC_TYPE_LABEL[docType],
    summary,
    keyFacts,
    flags,
    nextSteps: nextSteps(docType, flags),
    uncertainty,
    mode,
    extractionMethod,
    disclaimer: DISCLAIMER,
  };
}
