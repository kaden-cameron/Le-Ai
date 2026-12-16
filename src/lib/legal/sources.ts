/**
 * Seed legal-source corpus (NOT the final dataset — see docs/DECISOES.md).
 * Each entry is a plain-language summary written for this project, pointing to the
 * official text. Summaries were checked against the linked pages on 2026-12-16.
 * `verifiedAt` records the last manual check; `npm run check:links` re-checks reachability.
 */
export type SourceKind = "lei" | "jurisprudencia" | "orgao_publico";

export interface LegalSource {
  id: string;
  title: string; // shown to user
  reference: string; // e.g. "Lei 8.245/1991, art. 37"
  url: string;
  kind: SourceKind;
  summary: string; // own-words PT-BR explanation
  keywords: string[];
  appliesTo: Array<"aluguel" | "financeiro" | "geral">;
  verifiedAt: string;
}

const L8245 = "https://www.planalto.gov.br/ccivil_03/leis/l8245.htm";
const CDC = "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm";
const CC = "https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm";
const L10192 = "https://www.planalto.gov.br/ccivil_03/leis/leis_2001/l10192.htm";
const LC80 = "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp80.htm";
const V = "2026-12-16";

export const LEGAL_SOURCES: LegalSource[] = [
  {
    id: "inq-art37",
    title: "Lei do Inquilinato — tipos de garantia",
    reference: "Lei 8.245/1991, art. 37 e parágrafo único",
    url: L8245,
    kind: "lei",
    summary:
      "O dono do imóvel pode pedir uma garantia: caução, fiador, seguro-fiança ou cessão de quotas de fundo de investimento. A lei proíbe exigir mais de um tipo de garantia no mesmo contrato.",
    keywords: ["garantia", "fiador", "fiança", "caução", "seguro fiança", "seguro-fiança", "capitalização", "duas garantias"],
    appliesTo: ["aluguel"],
    verifiedAt: V,
  },
  {
    id: "inq-art38",
    title: "Lei do Inquilinato — limite da caução",
    reference: "Lei 8.245/1991, art. 38, §2º",
    url: L8245,
    kind: "lei",
    summary:
      "Quando a caução é em dinheiro, ela não pode passar do valor de três meses de aluguel e deve ser depositada em caderneta de poupança.",
    keywords: ["caução", "depósito", "três meses", "poupança", "calção"],
    appliesTo: ["aluguel"],
    verifiedAt: V,
  },
  {
    id: "inq-art20",
    title: "Lei do Inquilinato — aluguel antecipado",
    reference: "Lei 8.245/1991, art. 20",
    url: L8245,
    kind: "lei",
    summary:
      "Em regra, o dono do imóvel não pode cobrar o aluguel adiantado. As exceções são a locação por temporada e o contrato sem nenhuma garantia (art. 42).",
    keywords: ["antecipado", "adiantado", "pagamento antecipado", "aluguel adiantado"],
    appliesTo: ["aluguel"],
    verifiedAt: V,
  },
  {
    id: "inq-art43",
    title: "Lei do Inquilinato — cobranças proibidas",
    reference: "Lei 8.245/1991, art. 43",
    url: L8245,
    kind: "lei",
    summary:
      "A lei trata como contravenção penal cobrar valores acima dos permitidos, exigir mais de uma garantia ou cobrar aluguel antecipado fora das exceções.",
    keywords: ["contravenção", "cobrança indevida", "mais de uma garantia", "antecipado"],
    appliesTo: ["aluguel"],
    verifiedAt: V,
  },
  {
    id: "inq-art4",
    title: "Lei do Inquilinato — saída antes do fim do contrato",
    reference: "Lei 8.245/1991, art. 4º",
    url: L8245,
    kind: "lei",
    summary:
      "Durante o prazo do contrato, o dono não pode pedir o imóvel de volta (salvo exceções da lei). O inquilino pode sair antes pagando a multa combinada, que deve ser proporcional ao tempo que falta para o contrato acabar.",
    keywords: ["multa", "rescisão", "devolução", "sair antes", "proporcional", "desocupação"],
    appliesTo: ["aluguel"],
    verifiedAt: V,
  },
  {
    id: "inq-art22",
    title: "Lei do Inquilinato — deveres do dono do imóvel",
    reference: "Lei 8.245/1991, art. 22",
    url: L8245,
    kind: "lei",
    summary:
      "O dono deve entregar o imóvel em condições de uso, responder por defeitos anteriores, dar recibo com os valores separados e pagar as despesas extraordinárias de condomínio (como obras na estrutura do prédio), entre outros deveres.",
    keywords: ["despesas extraordinárias", "condomínio", "recibo", "defeitos", "locador"],
    appliesTo: ["aluguel"],
    verifiedAt: V,
  },
  {
    id: "inq-art23",
    title: "Lei do Inquilinato — deveres do inquilino",
    reference: "Lei 8.245/1991, art. 23",
    url: L8245,
    kind: "lei",
    summary:
      "O inquilino deve pagar o aluguel e os encargos em dia, usar o imóvel como combinado, devolvê-lo como recebeu (fora o desgaste normal), avisar sobre danos e pagar as contas de consumo, como água e luz.",
    keywords: ["deveres", "inquilino", "locatário", "conservação", "água", "luz"],
    appliesTo: ["aluguel"],
    verifiedAt: V,
  },
  {
    id: "inq-art35",
    title: "Lei do Inquilinato — benfeitorias (melhorias no imóvel)",
    reference: "Lei 8.245/1991, art. 35",
    url: L8245,
    kind: "lei",
    summary:
      "Se o contrato não disser o contrário, melhorias necessárias feitas pelo inquilino devem ser indenizadas, e as úteis também, se o dono autorizou. O contrato pode prever o contrário.",
    keywords: ["benfeitoria", "benfeitorias", "reforma", "melhoria", "indenização", "retenção"],
    appliesTo: ["aluguel"],
    verifiedAt: V,
  },
  {
    id: "stj-sum335",
    title: "STJ — Súmula 335",
    reference: "Superior Tribunal de Justiça, Súmula 335",
    url: "https://scon.stj.jus.br/SCON/sumstj/toc.jsp?sumula=335.num.",
    kind: "jurisprudencia",
    summary:
      "O STJ entende que, em contratos de aluguel, é válida a cláusula em que o inquilino abre mão da indenização por benfeitorias e do direito de retenção.",
    keywords: ["benfeitoria", "renúncia", "retenção", "súmula"],
    appliesTo: ["aluguel"],
    verifiedAt: V,
  },
  {
    id: "inq-art45",
    title: "Lei do Inquilinato — cláusulas nulas",
    reference: "Lei 8.245/1991, art. 45",
    url: L8245,
    kind: "lei",
    summary: "São nulas as cláusulas do contrato de aluguel que tentem driblar os objetivos da Lei do Inquilinato.",
    keywords: ["nula", "renúncia", "cláusula nula", "renovação"],
    appliesTo: ["aluguel"],
    verifiedAt: V,
  },
  {
    id: "l10192-art2",
    title: "Reajuste só uma vez por ano",
    reference: "Lei 10.192/2001, art. 2º, §1º",
    url: L10192,
    kind: "lei",
    summary: "É nula a cláusula que prevê reajuste ou correção monetária em intervalo menor que um ano.",
    keywords: ["reajuste", "correção", "semestral", "trimestral", "mensal", "IGP-M", "IPCA", "anual"],
    appliesTo: ["aluguel", "financeiro"],
    verifiedAt: V,
  },
  {
    id: "cdc-art6",
    title: "Código de Defesa do Consumidor — direitos básicos",
    reference: "Lei 8.078/1990, art. 6º, III e V",
    url: CDC,
    kind: "lei",
    summary:
      "O consumidor tem direito a informação clara sobre preço, impostos e riscos, e pode pedir a revisão de cláusulas que criem obrigações desproporcionais ou que fiquem pesadas demais por fatos novos.",
    keywords: ["informação", "clara", "revisão", "desproporcional", "onerosa"],
    appliesTo: ["financeiro", "geral"],
    verifiedAt: V,
  },
  {
    id: "cdc-art39",
    title: "CDC — venda casada",
    reference: "Lei 8.078/1990, art. 39, I e V",
    url: CDC,
    kind: "lei",
    summary:
      "O fornecedor não pode condicionar um produto ou serviço à compra de outro (venda casada), nem exigir vantagem claramente exagerada.",
    keywords: ["venda casada", "seguro obrigatório", "obrigatório", "condicionado", "vantagem excessiva"],
    appliesTo: ["financeiro"],
    verifiedAt: V,
  },
  {
    id: "cdc-art46",
    title: "CDC — contrato difícil de entender",
    reference: "Lei 8.078/1990, art. 46",
    url: CDC,
    kind: "lei",
    summary:
      "O contrato não obriga o consumidor se ele não teve chance de conhecer o conteúdo antes, ou se o texto foi escrito de um jeito que dificulta entender o seu sentido.",
    keywords: ["entender", "conhecimento prévio", "redação", "difícil"],
    appliesTo: ["financeiro", "geral"],
    verifiedAt: V,
  },
  {
    id: "cdc-art49",
    title: "CDC — direito de arrependimento",
    reference: "Lei 8.078/1990, art. 49",
    url: CDC,
    kind: "lei",
    summary:
      "Se a contratação foi feita fora do estabelecimento (por telefone, internet ou em casa), o consumidor pode desistir em até 7 dias e receber de volta o que pagou, corrigido.",
    keywords: ["arrependimento", "desistir", "7 dias", "sete dias", "telefone", "internet"],
    appliesTo: ["financeiro"],
    verifiedAt: V,
  },
  {
    id: "cdc-art51",
    title: "CDC — cláusulas abusivas",
    reference: "Lei 8.078/1990, art. 51",
    url: CDC,
    kind: "lei",
    summary:
      "São nulas as cláusulas que colocam o consumidor em desvantagem exagerada, que vão contra a boa-fé ou que tiram a responsabilidade do fornecedor por defeitos.",
    keywords: ["abusiva", "abusivas", "desvantagem", "boa-fé", "nula", "renúncia", "foro"],
    appliesTo: ["financeiro"],
    verifiedAt: V,
  },
  {
    id: "cdc-art52",
    title: "CDC — crédito e financiamento",
    reference: "Lei 8.078/1990, art. 52, caput, §1º e §2º",
    url: CDC,
    kind: "lei",
    summary:
      "Antes de dar crédito, o fornecedor deve informar preço à vista, juros, taxa efetiva anual, número e valor das parcelas e o total a pagar. A multa por atraso não pode passar de 2% da parcela. O consumidor pode quitar a dívida antes, com redução proporcional dos juros.",
    keywords: ["multa", "2%", "juros", "parcela", "financiamento", "empréstimo", "quitação antecipada", "liquidação antecipada", "taxa"],
    appliesTo: ["financeiro"],
    verifiedAt: V,
  },
  {
    id: "cdc-art54",
    title: "CDC — contratos de adesão",
    reference: "Lei 8.078/1990, art. 54, §3º e §4º",
    url: CDC,
    kind: "lei",
    summary:
      "Contratos prontos (de adesão) devem ter letra legível, de tamanho no mínimo 12, e as cláusulas que limitam direitos do consumidor devem aparecer em destaque.",
    keywords: ["adesão", "letra", "destaque", "tamanho 12", "limitação"],
    appliesTo: ["financeiro", "geral"],
    verifiedAt: V,
  },
  {
    id: "cdc-art54b",
    title: "CDC — informações obrigatórias no crédito (superendividamento)",
    reference: "Lei 8.078/1990, arts. 54-B e 54-D (incluídos pela Lei 14.181/2021)",
    url: CDC,
    kind: "lei",
    summary:
      "Antes de oferecer crédito, o fornecedor deve informar o custo efetivo total (CET), a taxa mensal, os encargos por atraso e o direito de quitar antes, explicar as consequências de não pagar e avaliar de forma responsável se a pessoa consegue pagar.",
    keywords: ["custo efetivo total", "CET", "superendividamento", "crédito", "consignado", "informação"],
    appliesTo: ["financeiro"],
    verifiedAt: V,
  },
  {
    id: "cc-art412-413",
    title: "Código Civil — limite e redução de multas",
    reference: "Lei 10.406/2002, arts. 412 e 413",
    url: CC,
    kind: "lei",
    summary:
      "A multa de um contrato não pode valer mais que a obrigação principal, e o juiz deve reduzi-la se parte do contrato já foi cumprida ou se ela for claramente exagerada.",
    keywords: ["multa", "cláusula penal", "redução", "excessiva"],
    appliesTo: ["aluguel", "financeiro", "geral"],
    verifiedAt: V,
  },
  {
    id: "cc-art423-424",
    title: "Código Civil — contratos de adesão",
    reference: "Lei 10.406/2002, arts. 423 e 424",
    url: CC,
    kind: "lei",
    summary:
      "Em contratos prontos, cláusulas confusas devem ser interpretadas a favor de quem só aderiu, e é nula a cláusula em que essa pessoa abre mão, antes, de direitos próprios daquele tipo de negócio.",
    keywords: ["adesão", "renúncia", "ambígua", "confusa", "interpretação"],
    appliesTo: ["aluguel", "financeiro", "geral"],
    verifiedAt: V,
  },
  {
    id: "lc80-defensoria",
    title: "Defensoria Pública — orientação jurídica gratuita",
    reference: "Lei Complementar 80/1994, arts. 1º e 4º",
    url: LC80,
    kind: "orgao_publico",
    summary:
      "A Defensoria Pública dá orientação jurídica e defende, de graça, pessoas que não podem pagar advogado. Casos de aluguel e de dívidas costumam ser atendidos pela Defensoria Pública do seu estado.",
    keywords: ["defensoria", "advogado", "gratuito", "ajuda", "orientação"],
    appliesTo: ["geral"],
    verifiedAt: V,
  },
  {
    id: "procon-sindec",
    title: "Procons — mapa de unidades (Senacon)",
    reference: "Secretaria Nacional do Consumidor — Sindec",
    url: "https://sindecnacional.mj.gov.br/report/Mapa",
    kind: "orgao_publico",
    summary: "Os Procons atendem reclamações de consumidores contra empresas, como bancos e financeiras. O mapa da Senacon lista os Procons integrados.",
    keywords: ["procon", "reclamação", "consumidor", "banco"],
    appliesTo: ["financeiro", "geral"],
    verifiedAt: V,
  },
  {
    id: "consumidor-gov",
    title: "Consumidor.gov.br",
    reference: "Plataforma pública de reclamações (Senacon)",
    url: "https://www.consumidor.gov.br/",
    kind: "orgao_publico",
    summary: "Site público onde o consumidor registra reclamação contra empresas cadastradas e acompanha a resposta.",
    keywords: ["reclamação", "online", "empresa", "consumidor"],
    appliesTo: ["financeiro", "geral"],
    verifiedAt: V,
  },
];

export const SOURCE_IDS = new Set(LEGAL_SOURCES.map((s) => s.id));
export function getSource(id: string): LegalSource | undefined {
  return LEGAL_SOURCES.find((s) => s.id === id);
}
