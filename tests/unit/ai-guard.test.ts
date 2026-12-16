import { describe, expect, it } from "vitest";
import { analyzeText } from "@/lib/analysis/analyze";
import { answerQuestion, relevantExcerpts } from "@/lib/chat/answer";
import { getProvider, type LlmProvider } from "@/lib/ai/provider";
import { hasOverclaim, mentionsUnknownLaw, validCitations } from "@/lib/ai/guard";
import { retrieveSources } from "@/lib/legal/retrieve";
import { LEGAL_SOURCES } from "@/lib/legal/sources";
import { rateLimit } from "@/lib/ratelimit";

const RENT = `CONTRATO DE LOCAÇÃO RESIDENCIAL. O LOCADOR aluga o imóvel ao LOCATÁRIO, CPF 123.456.789-09. O aluguel mensal será de R$ 800,00. Como garantia, o LOCATÁRIO apresentará fiador. O valor será reajustado anualmente pelo IPCA. O LOCATÁRIO pagará o IPTU e as contas de água e luz do imóvel.`;

function fakeProvider(reply: string, seen: string[] = []): LlmProvider {
  return { name: "fake", complete: async (msgs) => (seen.push(msgs.map((m) => m.content).join("\n")), reply) };
}

describe("AI guardrails", () => {
  it("drops citations the model was not given and points with invented laws or overclaims", async () => {
    const reply = JSON.stringify({
      resumo: "Contrato de aluguel simples de 800 reais por mês.",
      pontos: [
        { titulo: "IPTU pago pelo inquilino", trecho: "pagará o IPTU", explicacao: "O contrato passa o IPTU para você. Isso pode ser combinado.", porque_importa: "É um custo a mais.", nivel: "atencao", fontes: ["inq-art22"] },
        { titulo: "Cláusula inventada", explicacao: "Pela Lei 99.999/2030 isto não vale.", nivel: "possivel_problema", fontes: ["inq-art22"] },
        { titulo: "Exagero", explicacao: "Esta cláusula é ilegal.", nivel: "possivel_problema", fontes: ["inq-art22"] },
        { titulo: "Fonte falsa", explicacao: "Algo.", nivel: "atencao", fontes: ["lei-inexistente"] },
      ],
      incertezas: ["Não sabemos se há aditivos."],
    });
    const seen: string[] = [];
    const a = await analyzeText(RENT, "pdf-texto", { provider: fakeProvider(reply, seen) });
    expect(a.mode).toBe("ia");
    const ai = a.flags.filter((f) => f.origin === "ia");
    expect(ai.map((f) => f.title)).toEqual(["IPTU pago pelo inquilino"]);
    expect(ai[0].citations[0].url).toMatch(/^https:\/\/www\.planalto\.gov\.br/);
    expect(seen[0]).not.toContain("123.456.789-09"); // only redacted text is sent
    expect(seen[0]).toContain("[CPF]");
    expect(a.uncertainty.join(" ")).toMatch(/inteligência artificial e pode conter erros/);
  });

  it("falls back to rules when the AI fails or returns garbage", async () => {
    const broken: LlmProvider = { name: "x", complete: async () => "não é json" };
    const a = await analyzeText(RENT, "pdf-texto", { provider: broken });
    expect(a.mode).toBe("regras");
    expect(a.uncertainty.join(" ")).toMatch(/não funcionou desta vez/);
  });

  it("detects overclaims and unknown laws", () => {
    expect(hasOverclaim("Essa cláusula é ilegal.")).toBe(true);
    expect(hasOverclaim("Essa cláusula pode ser abusiva, vale confirmar.")).toBe(false);
    const allowed = new Set(["inq-art37"]);
    expect(mentionsUnknownLaw("Segundo a Lei 8.245/1991…", allowed)).toBe(false);
    expect(mentionsUnknownLaw("Segundo a Lei 12.345/2019…", allowed)).toBe(true);
    expect(validCitations(["inq-art37", "x", 3], allowed).map((c) => c.sourceId)).toEqual(["inq-art37"]);
  });

  it("provider factory: none by default, null when key missing, sends correct request when configured", async () => {
    expect(getProvider({})).toBeNull();
    expect(getProvider({ AI_PROVIDER: "openai-compatible" })).toBeNull();
    let url = "";
    let body: Record<string, unknown> = {};
    const fakeFetch = (async (u: string, init: RequestInit) => {
      url = u;
      body = JSON.parse(init.body as string);
      return new Response(JSON.stringify({ choices: [{ message: { content: "ok" } }] }));
    }) as unknown as typeof fetch;
    const p = getProvider({ AI_PROVIDER: "openai-compatible", AI_API_KEY: "k", AI_MODEL: "m", AI_BASE_URL: "http://x/v1" }, fakeFetch)!;
    expect(await p.complete([{ role: "user", content: "oi" }])).toBe("ok");
    expect(url).toBe("http://x/v1/chat/completions");
    expect(body.model).toBe("m");
    const fa = (async () => new Response(JSON.stringify({ content: [{ type: "text", text: "olá" }] }))) as unknown as typeof fetch;
    expect(await getProvider({ AI_PROVIDER: "anthropic", AI_API_KEY: "k", AI_MODEL: "m" }, fa)!.complete([{ role: "user", content: "oi" }])).toBe("olá");
  });
});

describe("follow-up chat", () => {
  it("rule mode answers from document excerpts with official sources", async () => {
    const r = await answerQuestion({ docText: RENT, docType: "aluguel", question: "Posso ter fiador e caução ao mesmo tempo?" }, null);
    expect(r.mode).toBe("regras");
    expect(r.excerpts.join(" ")).toMatch(/fiador/);
    expect(r.citations.map((c) => c.sourceId)).toContain("inq-art37");
    expect(r.answer).not.toContain("123.456.789-09");
  });
  it("AI mode strips unknown citation ids and rejects overclaims", async () => {
    const ok = await answerQuestion({ docText: RENT, docType: "aluguel", question: "o fiador é obrigatório?" }, fakeProvider("O contrato pede fiador. A lei permite um tipo de garantia [inq-art37] [inventada]."));
    expect(ok.mode).toBe("ia");
    expect(ok.answer).toContain("Lei 8.245/1991, art. 37");
    expect(ok.answer).not.toContain("inventada");
    const bad = await answerQuestion({ docText: RENT, docType: "aluguel", question: "o fiador é obrigatório?" }, fakeProvider("Isso é ilegal, você vai ganhar."));
    expect(bad.mode).toBe("regras");
  });
  it("finds relevant excerpts by keyword", () => {
    expect(relevantExcerpts(RENT, "quanto é o aluguel?")[0]).toMatch(/R\$ 800,00/);
  });
});

describe("retrieval + corpus integrity", () => {
  it("every source has an https official link and a PT-BR summary", () => {
    for (const s of LEGAL_SOURCES) {
      expect(s.url).toMatch(/^https:\/\/(www\.)?(planalto\.gov\.br|scon\.stj\.jus\.br|sindecnacional\.mj\.gov\.br|consumidor\.gov\.br)/);
      expect(s.summary.length).toBeGreaterThan(40);
    }
  });
  it("retrieves guarantee sources for a guarantee question", () => {
    expect(retrieveSources("posso exigir fiador e caução?", "aluguel").map((s) => s.id)).toContain("inq-art37");
  });
});

describe("rate limiting", () => {
  it("blocks after the limit and resets after the window", () => {
    const k = "test-" + Math.random();
    for (let i = 0; i < 3; i++) expect(rateLimit(k, 3, 1000, 0).ok).toBe(true);
    expect(rateLimit(k, 3, 1000, 10).ok).toBe(false);
    expect(rateLimit(k, 3, 1000, 1001).ok).toBe(true);
  });
});
