import { getSource } from "../legal/sources";
import { norm } from "../legal/retrieve";
import type { Citation, DocType, Flag, FlagLevel, KeyFact } from "./types";

export function cite(...ids: string[]): Citation[] {
  return ids.map((id) => {
    const s = getSource(id);
    if (!s) throw new Error(`Fonte desconhecida: ${id}`);
    return { sourceId: s.id, title: s.title, reference: s.reference, url: s.url };
  });
}

/** Split text into sentence-ish clauses, keeping original text for excerpts. */
export function clauses(text: string): string[] {
  return text
    .replace(/\n+/g, " ")
    .split(/(?<=[.;:])\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ0-9§])|(?=\b(?:CL[ÁA]USULA|Cl[áa]usula)\s+\d)/)
    .map((c) => c.trim())
    .filter((c) => c.length > 15);
}

const NUM_WORDS: Record<string, number> = {
  um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, doze: 12,
};
function toNum(s: string): number {
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) ? n : NUM_WORDS[norm(s)] ?? NaN;
}
const NUM = "(\\d+(?:[.,]\\d+)?|um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|doze)";

export function detectDocType(text: string): DocType {
  const t = norm(text);
  const rent = ["locacao", "locador", "locatario", "inquilino", "aluguel", "imovel", "fiador"].reduce((a, w) => a + (t.split(w).length - 1), 0);
  const fin = ["emprestimo", "financiamento", "credito", "parcela", "juros", "mutuario", "credor", "devedor", "cet", "consignado", "banco"].reduce(
    (a, w) => a + (t.split(w).length - 1),
    0,
  );
  if (rent < 2 && fin < 2) return "desconhecido";
  return rent >= fin ? "aluguel" : "financeiro";
}

export const DOC_TYPE_LABEL: Record<DocType, string> = {
  aluguel: "Contrato de aluguel",
  financeiro: "Contrato financeiro (empréstimo, financiamento ou crédito)",
  desconhecido: "Tipo de documento não identificado",
};

interface RuleCtx {
  text: string;
  n: string; // normalized full text
  cls: string[];
  ncls: string[];
}

type Rule = {
  id: string;
  appliesTo: DocType[];
  run: (c: RuleCtx) => Omit<Flag, "id" | "origin"> | null;
};

function findClause(c: RuleCtx, re: RegExp): string | null {
  const i = c.ncls.findIndex((x) => re.test(x));
  return i >= 0 ? c.cls[i] : null;
}
function flag(level: FlagLevel, title: string, excerpt: string, explanation: string, whyItMatters: string, citations: Citation[]) {
  return { level, title, excerpt: excerpt.slice(0, 400), explanation, whyItMatters, citations };
}

const RULES: Rule[] = [
  {
    id: "garantia-dupla",
    appliesTo: ["aluguel"],
    run: (c) => {
      const kinds = [
        /\bcaucao\b|\bdeposito (de|em) garantia\b|titulo de capitalizacao/.test(c.n) && "caução",
        /\bfiador|\bfianca\b(?! bancaria)/.test(c.n.replace(/seguro[- ]fianca/g, "")) && "fiador",
        /seguro[- ]fianca/.test(c.n) && "seguro-fiança",
      ].filter(Boolean) as string[];
      if (kinds.length < 2) return null;
      const ex = findClause(c, /garantia|caucao|fiador/) ?? "";
      return flag(
        "possivel_problema",
        "O contrato parece pedir mais de uma garantia",
        ex,
        `Encontramos mais de um tipo de garantia no texto: ${kinds.join(" e ")}. A Lei do Inquilinato permite só um tipo de garantia por contrato.`,
        "Se o contrato realmente exige duas garantias ao mesmo tempo, isso pode ser proibido. Vale confirmar se as duas são obrigatórias ou se uma é alternativa à outra.",
        cite("inq-art37", "inq-art43"),
      );
    },
  },
  {
    id: "caucao-acima-3",
    appliesTo: ["aluguel"],
    run: (c) => {
      const re = new RegExp(`caucao[^.;]{0,120}?${NUM}\\s*(\\(\\w+\\)\\s*)?(meses|alugueis|aluguel)`);
      for (let i = 0; i < c.ncls.length; i++) {
        const m = c.ncls[i].match(re);
        if (m && toNum(m[1]) > 3) {
          return flag(
            "possivel_problema",
            "Caução maior que três aluguéis",
            c.cls[i],
            `O contrato fala em caução de ${m[1]} meses de aluguel. Quando a caução é em dinheiro, a lei limita esse valor a três meses de aluguel.`,
            "Você pode estar sendo cobrado acima do limite. Pergunte também se o dinheiro será depositado em poupança, como a lei manda.",
            cite("inq-art38"),
          );
        }
      }
      return null;
    },
  },
  {
    id: "aluguel-antecipado",
    appliesTo: ["aluguel"],
    run: (c) => {
      const ex = findClause(c, /aluguel[^.;]{0,80}(antecipad|adiantad)|(antecipad|adiantad)[^.;]{0,80}aluguel/);
      if (!ex) return null;
      return flag(
        "atencao",
        "Cobrança de aluguel adiantado",
        ex,
        "O contrato parece pedir pagamento do aluguel adiantado. Em regra a lei proíbe isso, mas há exceções: aluguel por temporada e contrato sem nenhuma garantia.",
        "Se o seu contrato tem garantia e não é por temporada, essa cobrança pode não ser permitida.",
        cite("inq-art20", "inq-art43"),
      );
    },
  },
  {
    id: "reajuste-menor-anual",
    appliesTo: ["aluguel", "financeiro"],
    run: (c) => {
      for (let i = 0; i < c.ncls.length; i++) {
        const s = c.ncls[i];
        if (!/reajust|corrigid|correcao/.test(s)) continue;
        const m = s.match(/a cada (\d+)\s*(\(\w+\)\s*)?meses/);
        const short = /\b(semestral|semestralmente|trimestral|trimestralmente|mensalmente|bimestral)\b/.test(s) || (m && Number(m[1]) < 12);
        if (short) {
          return flag(
            "possivel_problema",
            "Reajuste em prazo menor que um ano",
            c.cls[i],
            "O contrato parece prever reajuste do valor em menos de 12 meses. A lei diz que cláusula de reajuste com intervalo menor que um ano é nula.",
            "Reajustes mais frequentes fazem a dívida ou o aluguel subirem mais rápido do que a lei permite.",
            cite("l10192-art2"),
          );
        }
      }
      return null;
    },
  },
  {
    id: "multa-rescisoria-integral",
    appliesTo: ["aluguel"],
    run: (c) => {
      for (let i = 0; i < c.ncls.length; i++) {
        const s = c.ncls[i];
        if (/multa/.test(s) && /(rescis|devolucao antecipada|desocup|antes do (termino|fim|prazo))/.test(s) && !/proporcional/.test(s)) {
          return flag(
            "atencao",
            "Multa por sair antes do fim do contrato",
            c.cls[i],
            "A cláusula fala em multa se você devolver o imóvel antes do prazo, mas não diz que ela é proporcional ao tempo que falta. A lei diz que essa multa deve ser proporcional.",
            "Se você precisar sair antes, pode ser cobrado o valor cheio da multa. Pela lei, ele deveria diminuir conforme o tempo que você já cumpriu.",
            cite("inq-art4", "cc-art412-413"),
          );
        }
      }
      return null;
    },
  },
  {
    id: "renuncia-benfeitorias",
    appliesTo: ["aluguel"],
    run: (c) => {
      const ex = findClause(c, /benfeitori[^.;]{0,160}(renunci|nao (sera|serao|tera) direito|sem direito|nao indeniz|incorporad)|(renunci|sem direito)[^.;]{0,120}benfeitori/);
      if (!ex) return null;
      return flag(
        "atencao",
        "Você abre mão de ser pago por melhorias no imóvel",
        ex,
        "O contrato diz que melhorias feitas por você (reformas, consertos) não serão indenizadas. A Justiça (STJ) costuma considerar esse tipo de cláusula válido em contratos de aluguel.",
        "Antes de gastar com reformas, combine por escrito com o dono do imóvel quem vai pagar, porque você provavelmente não poderá cobrar depois.",
        cite("inq-art35", "stj-sum335"),
      );
    },
  },
  {
    id: "despesas-extraordinarias",
    appliesTo: ["aluguel"],
    run: (c) => {
      const ex = findClause(c, /despesas extraordinarias[^.;]{0,160}(locatari[oa]|inquilin[oa])|(locatari[oa]|inquilin[oa])[^.;]{0,160}despesas extraordinarias/);
      if (!ex) return null;
      return flag(
        "atencao",
        "Despesas extraordinárias de condomínio cobradas do inquilino",
        ex,
        "A cláusula parece passar ao inquilino as despesas extraordinárias de condomínio (como obras na estrutura do prédio). A lei lista essas despesas como dever do dono do imóvel.",
        "Essas despesas podem ser altas. Vale perguntar e conferir se a cláusula é mesmo sobre despesas extraordinárias ou só sobre as ordinárias (do dia a dia).",
        cite("inq-art22"),
      );
    },
  },
  {
    id: "renuncia-generica",
    appliesTo: ["aluguel", "financeiro"],
    run: (c) => {
      // Benfeitoria waivers are handled by their own rule (valid per STJ Súmula 335) — skip them here to avoid contradictory flags.
      const ex = findClause(c, /^(?!.*benfeitori).*renuncia(ndo)?\s+(expressamente\s+)?(a\s+)?(qualquer|todo|todos|quaisquer)/);
      if (!ex) return null;
      return flag(
        "atencao",
        "Renúncia ampla a direitos",
        ex,
        "O texto diz que você abre mão de direitos de forma ampla. Em contratos prontos (de adesão), a lei considera nula a renúncia antecipada a direitos que fazem parte daquele tipo de negócio.",
        "Uma cláusula assim pode tentar impedir você de reclamar depois. Ela pode não valer, mas é melhor pedir orientação antes de assinar.",
        cite("cc-art423-424", "inq-art45"),
      );
    },
  },
  // ---------- financial ----------
  {
    id: "multa-mora-acima-2",
    appliesTo: ["financeiro"],
    run: (c) => {
      for (let i = 0; i < c.ncls.length; i++) {
        const m = c.ncls[i].match(/multa[^.;%]{0,80}?(\d+(?:[.,]\d+)?)\s*%/);
        if (m && /atras|mora|inadimpl|venciment/.test(c.ncls[i]) && toNum(m[1]) > 2) {
          return flag(
            "possivel_problema",
            "Multa por atraso acima de 2%",
            c.cls[i],
            `O contrato prevê multa de ${m[1]}% por atraso. Em contratos de crédito com consumidor, o Código de Defesa do Consumidor limita a multa por atraso a 2% da parcela.`,
            "Se você atrasar, pode pagar uma multa maior do que a lei permite. Isso vale para relações de consumo, como com bancos e financeiras.",
            cite("cdc-art52"),
          );
        }
      }
      return null;
    },
  },
  {
    id: "quitacao-antecipada",
    appliesTo: ["financeiro"],
    run: (c) => {
      const ex = findClause(
        c,
        /(nao (sera|e) (permitid|admitid|possivel)\w*[^.;]{0,60}(quitacao|liquidacao|pagamento) antecipad)|((quitacao|liquidacao|pagamento) antecipad[^.;]{0,120}(sem (reducao|desconto|abatimento)|integral(idade)? dos juros|nao (sera|e) permitid))/,
      );
      if (!ex) return null;
      return flag(
        "possivel_problema",
        "Limite para quitar a dívida antes",
        ex,
        "A cláusula parece impedir que você pague a dívida antes ou cobrar os juros inteiros mesmo assim. O consumidor tem direito de quitar antes, com redução proporcional dos juros.",
        "Se você conseguir dinheiro para quitar antes, deve pagar menos juros. Esta cláusula pode tirar essa economia.",
        cite("cdc-art52"),
      );
    },
  },
  {
    id: "venda-casada",
    appliesTo: ["financeiro"],
    run: (c) => {
      const ex = findClause(c, /(seguro|titulo de capitalizacao|pacote|cesta)[^.;]{0,100}(obrigatori|condicao para|exigid)|(obrigatori|condicao para)[^.;]{0,100}(seguro|titulo de capitalizacao)/);
      if (!ex) return null;
      return flag(
        "atencao",
        "Produto extra obrigatório (possível venda casada)",
        ex,
        "O contrato parece exigir a compra de outro produto (como seguro ou título de capitalização) para liberar o crédito. A lei proíbe condicionar um serviço à compra de outro.",
        "Você pode estar pagando por algo que não queria. Pergunte se o produto é opcional e se pode ser retirado.",
        cite("cdc-art39"),
      );
    },
  },
  {
    id: "vencimento-antecipado",
    appliesTo: ["financeiro"],
    run: (c) => {
      const ex = findClause(c, /vencimento antecipado|vencera antecipadamente|vencimento imediato de todas/);
      if (!ex) return null;
      return flag(
        "atencao",
        "Toda a dívida pode vencer de uma vez",
        ex,
        "A cláusula diz que, em certos casos (como atraso de parcela), toda a dívida pode ser cobrada de uma vez. Isso é comum, mas pode ser abusivo dependendo das condições.",
        "Um atraso pode virar a cobrança do valor total. Leia com atenção quantos dias de atraso disparam essa regra.",
        cite("cdc-art51"),
      );
    },
  },
];

/** Checks of what is MISSING — only for financial contracts. */
function missingInfoFlags(c: RuleCtx): Omit<Flag, "id" | "origin">[] {
  const out: Omit<Flag, "id" | "origin">[] = [];
  if (!/custo efetivo total|\bcet\b/.test(c.n)) {
    out.push(
      flag(
        "atencao",
        "Não encontramos o Custo Efetivo Total (CET)",
        "",
        "Não achamos no texto o CET, que é o custo total do crédito com juros, taxas e seguros. A lei manda informar esse valor antes da contratação. Pode ser que ele esteja em outro documento ou que não tenha sido lido.",
        "Sem o CET fica difícil comparar ofertas e saber quanto você vai pagar no total. Peça esse número por escrito.",
        cite("cdc-art52", "cdc-art54b"),
      ),
    );
  }
  if (!/%\s*(ao mes|a\.?\s?m\.?|ao ano|a\.?\s?a\.?)/.test(c.n)) {
    out.push(
      flag(
        "atencao",
        "Não encontramos a taxa de juros",
        "",
        "Não achamos a taxa de juros mensal ou anual no texto. A lei manda informar a taxa antes da contratação. Ela pode estar em outra página ou não ter sido lida.",
        "Sem a taxa de juros você não sabe quanto o crédito realmente custa.",
        cite("cdc-art52"),
      ),
    );
  }
  return out;
}

export function runRules(text: string, docType: DocType): Flag[] {
  const cls = clauses(text);
  const ctx: RuleCtx = { text, n: norm(text), cls, ncls: cls.map(norm) };
  const flags: Flag[] = [];
  for (const r of RULES) {
    if (!r.appliesTo.includes(docType)) continue;
    const f = r.run(ctx);
    if (f) flags.push({ ...f, id: r.id, origin: "regra" });
  }
  if (docType === "financeiro") missingInfoFlags(ctx).forEach((f, i) => flags.push({ ...f, id: `faltando-${i}`, origin: "regra" }));
  // potential problems first
  return flags.sort((a, b) => (a.level === b.level ? 0 : a.level === "possivel_problema" ? -1 : 1));
}

// ---------- key facts ----------
const MONEY = /R\$\s?\d{1,3}(?:\.\d{3})*(?:,\d{2})?/;
export function extractKeyFacts(text: string, docType: DocType): KeyFact[] {
  const cls = clauses(text);
  const ncls = cls.map(norm);
  const facts: KeyFact[] = [];
  const pick = (label: string, test: RegExp, value: RegExp) => {
    for (let i = 0; i < ncls.length; i++) {
      if (test.test(ncls[i])) {
        const m = cls[i].match(value);
        if (m) {
          facts.push({ label, value: m[0].trim() });
          return;
        }
      }
    }
  };
  if (docType === "aluguel") {
    pick("Valor do aluguel", /aluguel (mensal )?(sera |e )?de|valor (mensal|do aluguel)|aluguel mensal/, MONEY);
    pick("Prazo do contrato", /prazo|vigencia|duracao/, /\d+\s*(\(\w+\)\s*)?(meses|anos)/i);
    pick("Índice de reajuste", /reajust/, /IGP-?M|IPCA|INPC|IGP-?DI/i);
    pick("Dia do pagamento", /venc|pagamento|pago/, /(at[ée] o )?dia \d{1,2}/i);
  } else if (docType === "financeiro") {
    pick("Valor do crédito", /valor (do|total do) (emprestimo|credito|financiamento|liberado)|valor financiado|credito de/, MONEY);
    pick("Parcelas", /parcela|prestac/, /\d+\s*(\(\w+\)\s*)?(parcelas|presta[çc][õo]es)(\s+(mensais|de\s+R\$\s?[\d.,]+))*/i);
    pick("Juros", /juros|taxa/, /\d+(?:[.,]\d+)?\s*%\s*(ao m[êe]s|a\.?\s?m\.?|ao ano|a\.?\s?a\.?)/i);
    pick("CET", /custo efetivo total|\bcet\b/, /\d+(?:[.,]\d+)?\s*%[^.;]{0,20}/);
  }
  return facts;
}
