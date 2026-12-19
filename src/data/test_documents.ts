import type { DemoDocument, DocBlock } from "@/data/demo_samples";

/* ═══════════════════════════════════════════════════════════════════════
 * Test library: 100 fictional documents (25 scenarios × 4 variants).
 *
 * These are raw documents only — there is no reference extraction and no
 * expected result. In the app each one is rendered to an image and sent
 * through the same path as a camera photo, so every run is analyzed live.
 * Real company names / public CNPJs appear only to exercise the official
 * lookups; every document is fictional.
 * ═══════════════════════════════════════════════════════════════════════ */

export type TestDocumentCategory = "contratos" | "credito" | "energia_agua" | "aluguel" | "servicos";

export const TEST_DOCUMENT_CATEGORY_LABELS: Record<TestDocumentCategory, string> = {
  contratos: "Contratos",
  credito: "Crédito e dívidas",
  energia_agua: "Luz e água",
  aluguel: "Aluguel",
  servicos: "Telefonia e serviços",
};

export interface TestDocument {
  /** Stable id, e.g. "teste_007". */
  id: string;
  number: number;
  category: TestDocumentCategory;
  title: string;
  description: string;
  document: DemoDocument;
}

/* ───────────────────────── helpers ───────────────────────── */

function brl(value: number): string {
  const [int, dec] = value.toFixed(2).split(".");
  return `R$ ${int.replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${dec}`;
}

function pct(value: number): string {
  return `${String(value).replace(".", ",")}%`;
}

const title = (text: string): DocBlock => ({ style: "title", text });
const meta = (text: string): DocBlock => ({ style: "meta", text });
const heading = (text: string): DocBlock => ({ style: "heading", text });
const body = (text: string): DocBlock => ({ style: "body", text });
const small = (text: string): DocBlock => ({ style: "small", text });
const promo = (text: string): DocBlock => ({ style: "promo", text });
const row = (text: string): DocBlock => ({ style: "row", text });
const alert = (text: string): DocBlock => ({ style: "alert", text });
const signature = (left: string, right: string): DocBlock => ({ style: "signature", text: `${left}|${right}` });

interface Scenario<P> {
  category: TestDocumentCategory;
  title: (p: P) => string;
  description: (p: P) => string;
  build: (p: P) => DemoDocument;
  variants: readonly P[];
}

type ScenarioOutput = Omit<TestDocument, "id" | "number">;

function expand<P>(scenario: Scenario<P>): ScenarioOutput[] {
  return scenario.variants.map((p) => ({
    category: scenario.category,
    title: scenario.title(p),
    description: scenario.description(p),
    document: scenario.build(p),
  }));
}

/* ───────────────────────── contratos ───────────────────────── */

const artistAgency = expand({
  category: "contratos",
  title: (p) => `Agenciamento artístico — ${p.role}`,
  description: (p) => `${p.agency}: ${p.months} meses, ${pct(p.share)} dos cachês e meta mínima.`,
  variants: [
    { agency: "Agência Estrela Sul Produções", role: "cantor sertanejo", months: 24, share: 30, goal: 3500, penalty: 18000, accent: "#1E3A8A" },
    { agency: "Palco Norte Entretenimento", role: "banda de pagode", months: 36, share: 35, goal: 5000, penalty: 25000, accent: "#7C2D12" },
    { agency: "Batida Viva Agenciamento", role: "DJ", months: 18, share: 25, goal: 2500, penalty: 12000, accent: "#4C1D95" },
    { agency: "Rima Forte Produções", role: "grupo de rap", months: 48, share: 40, goal: 6000, penalty: 40000, accent: "#14532D" },
  ],
  build: (p) => ({
    letterhead: p.agency.toUpperCase(),
    letterheadSub: "Agenciamento e gestão de carreira artística",
    accent: p.accent,
    blocks: [
      title("CONTRATO DE AGENCIAMENTO ARTÍSTICO"),
      meta(`Contrato nº ${p.months}17/2026 · São Paulo/SP`),
      body(`AGENCIADORA: ${p.agency}. AGENCIADO: artista (${p.role}), doravante ARTISTA.`),
      heading("CLÁUSULA 1ª — PRAZO E EXCLUSIVIDADE"),
      body(`O presente contrato vigora por ${p.months} meses, com exclusividade total. O ARTISTA não poderá aceitar apresentações sem autorização prévia e por escrito da AGENCIADORA.`),
      heading("CLÁUSULA 2ª — REMUNERAÇÃO"),
      body(`A AGENCIADORA receberá ${pct(p.share)} de todos os cachês, patrocínios e direitos recebidos pelo ARTISTA, inclusive de trabalhos que ela não intermediou.`),
      heading("CLÁUSULA 3ª — META MÍNIMA"),
      body(`O ARTISTA deverá gerar faturamento mínimo de ${brl(p.goal)} por mês. Não atingida a meta, a diferença será cobrada do ARTISTA no mês seguinte.`),
      heading("CLÁUSULA 4ª — RESCISÃO"),
      body(`Em caso de rescisão antecipada pelo ARTISTA, será devida multa de ${brl(p.penalty)}, sem prejuízo das comissões futuras. A AGENCIADORA poderá rescindir a qualquer tempo, sem multa.`),
      signature("AGENCIADORA", "ARTISTA"),
    ],
  }),
});

const venueMusician = expand({
  category: "contratos",
  title: (p) => `Músico em casa de show — ${p.venue}`,
  description: (p) => `${brl(p.fee)} por noite, ${p.nights} noites/mês e tarefas extras.`,
  variants: [
    { venue: "Bar Recanto de Perus", fee: 250, nights: 8, extra: "carregar e montar o som, limpar o palco e ajudar no bar", months: 12, accent: "#92400E" },
    { venue: "Casa de Shows Vila Jaraguá", fee: 400, nights: 6, extra: "distribuir panfletos do evento e cuidar da portaria", months: 6, accent: "#1F2937" },
    { venue: "Restaurante Sabor da Serra", fee: 180, nights: 12, extra: "servir mesas nos intervalos e lavar copos", months: 12, accent: "#065F46" },
    { venue: "Espaço Cultural Anhanguera", fee: 300, nights: 4, extra: "fazer a limpeza do salão ao fim de cada evento", months: 24, accent: "#831843" },
  ],
  build: (p) => ({
    letterhead: p.venue.toUpperCase(),
    letterheadSub: "Música ao vivo · Eventos",
    accent: p.accent,
    blocks: [
      title("CONTRATO DE PRESTAÇÃO DE SERVIÇOS MUSICAIS"),
      meta(`Vigência: ${p.months} meses a partir de 01/02/2026`),
      body(`CONTRATANTE: ${p.venue}. CONTRATADO: músico profissional autônomo.`),
      heading("1. DO SERVIÇO"),
      body(`O CONTRATADO fará ${p.nights} apresentações por mês, de até 4 horas cada, nas datas definidas pela CONTRATANTE com 24 horas de antecedência.`),
      heading("2. DO CACHÊ"),
      body(`Cachê de ${brl(p.fee)} por apresentação, pago em até 30 dias após o mês trabalhado.`),
      heading("3. OBRIGAÇÕES ADICIONAIS"),
      body(`Sem acréscimo no cachê, o CONTRATADO deverá ${p.extra}.`),
      heading("4. FALTAS"),
      body(`Cada falta, mesmo justificada, gera desconto de duas apresentações. Três faltas permitem rescisão imediata sem pagamento dos valores pendentes.`),
      signature("CONTRATANTE", "CONTRATADO"),
    ],
  }),
});

const vocationalCourse = expand({
  category: "contratos",
  title: (p) => `Curso profissionalizante — ${p.course}`,
  description: (p) => `${p.months} parcelas de ${brl(p.monthly)} com multa de ${pct(p.penaltyPct)} na desistência.`,
  variants: [
    { school: "Instituto Técnico Bairro Novo", course: "Técnico em Enfermagem", monthly: 289, months: 24, enrollment: 150, penaltyPct: 50, accent: "#0E7490" },
    { school: "Escola Profissional Futuro Já", course: "Informática e Administração", monthly: 149, months: 18, enrollment: 99, penaltyPct: 100, accent: "#1D4ED8" },
    { school: "Centro de Cursos Mãos à Obra", course: "Elétrica Residencial", monthly: 199, months: 12, enrollment: 120, penaltyPct: 30, accent: "#B45309" },
    { school: "Academia de Beleza Perfil", course: "Cabeleireiro Profissional", monthly: 239, months: 15, enrollment: 200, penaltyPct: 40, accent: "#9D174D" },
  ],
  build: (p) => ({
    letterhead: p.school.toUpperCase(),
    letterheadSub: "Educação profissional · Matrículas abertas",
    accent: p.accent,
    blocks: [
      title("CONTRATO DE PRESTAÇÃO DE SERVIÇOS EDUCACIONAIS"),
      meta(`Curso: ${p.course} · Duração: ${p.months} meses`),
      row(`Taxa de matrícula ............ ${brl(p.enrollment)}`),
      row(`Mensalidade .................. ${brl(p.monthly)}`),
      row(`Total do curso ............... ${brl(p.enrollment + p.monthly * p.months)}`),
      heading("CLÁUSULA 5ª — DESISTÊNCIA"),
      body(`Em caso de desistência ou trancamento, o ALUNO pagará multa de ${pct(p.penaltyPct)} sobre todas as mensalidades restantes até o fim do curso.`),
      heading("CLÁUSULA 6ª — MATERIAL"),
      body("O material didático é obrigatório e adquirido exclusivamente na escola, cobrado à parte a cada módulo."),
      heading("CLÁUSULA 7ª — REAJUSTE"),
      body("A ESCOLA poderá reajustar as mensalidades a qualquer momento, mediante aviso no mural da unidade."),
      signature("ESCOLA", "ALUNO"),
    ],
  }),
});

const gymPlan = expand({
  category: "contratos",
  title: (p) => `Plano de academia — ${p.gym}`,
  description: (p) => `Mensalidade ${brl(p.monthly)}, renovação automática e multa de ${p.penaltyMonths} mensalidades.`,
  variants: [
    { gym: "Academia Força Total", monthly: 99.9, annualFee: 149, penaltyMonths: 3, accent: "#B91C1C" },
    { gym: "Studio Corpo em Movimento", monthly: 129.9, annualFee: 199, penaltyMonths: 4, accent: "#6D28D9" },
    { gym: "Academia Perus Fitness", monthly: 79.9, annualFee: 99, penaltyMonths: 2, accent: "#0F766E" },
    { gym: "Box Treino Funcional Norte", monthly: 159.9, annualFee: 250, penaltyMonths: 6, accent: "#1E293B" },
  ],
  build: (p) => ({
    letterhead: p.gym.toUpperCase(),
    letterheadSub: "Plano anual · Termo de adesão",
    accent: p.accent,
    blocks: [
      title("TERMO DE ADESÃO — PLANO ANUAL"),
      promo(`Mensalidade de ${brl(p.monthly)}!`),
      row(`Taxa de manutenção anual ..... ${brl(p.annualFee)}`),
      row("Fidelidade ................... 12 meses"),
      heading("1. RENOVAÇÃO"),
      body("O plano será renovado automaticamente por mais 12 meses, salvo pedido de cancelamento presencial com 60 dias de antecedência."),
      heading("2. CANCELAMENTO"),
      body(`O cancelamento antes de 12 meses gera multa equivalente a ${p.penaltyMonths} mensalidades, além das parcelas em aberto.`),
      heading("3. REAJUSTE"),
      body("A academia pode alterar valores e horários sem aviso prévio."),
      small("Cobrança recorrente no cartão de crédito informado no ato da adesão."),
      signature("ACADEMIA", "ALUNO"),
    ],
  }),
});

const renovation = expand({
  category: "contratos",
  title: (p) => `Reforma residencial — ${p.service}`,
  description: (p) => `${brl(p.total)} com sinal de ${pct(p.depositPct)} e multa só para o cliente.`,
  variants: [
    { contractor: "Construtora Lar Seguro ME", service: "troca de telhado", total: 14500, depositPct: 60, days: 45, accent: "#78350F" },
    { contractor: "Reformas Rápidas Zona Norte", service: "banheiro completo", total: 9800, depositPct: 70, days: 30, accent: "#334155" },
    { contractor: "JM Pinturas e Acabamentos", service: "pintura da casa", total: 5200, depositPct: 50, days: 20, accent: "#15803D" },
    { contractor: "Obra Certa Engenharia", service: "ampliação de cômodo", total: 32000, depositPct: 80, days: 90, accent: "#1E40AF" },
  ],
  build: (p) => ({
    letterhead: p.contractor.toUpperCase(),
    letterheadSub: "Reformas e construção",
    accent: p.accent,
    blocks: [
      title("CONTRATO DE EMPREITADA"),
      meta(`Serviço: ${p.service} · Prazo estimado: ${p.days} dias`),
      row(`Valor total .................. ${brl(p.total)}`),
      row(`Sinal (${pct(p.depositPct)}) ............... ${brl((p.total * p.depositPct) / 100)}`),
      heading("CLÁUSULA 3 — PRAZO"),
      body("O prazo é apenas estimativo e poderá ser prorrogado pela CONTRATADA sem necessidade de justificativa."),
      heading("CLÁUSULA 4 — DESISTÊNCIA"),
      body("Se o CONTRATANTE desistir, o sinal não será devolvido em nenhuma hipótese, e será cobrada multa de 20% sobre o valor total."),
      heading("CLÁUSULA 5 — MATERIAIS"),
      body("Materiais extras necessários serão comprados pela CONTRATADA e cobrados conforme nota, sem necessidade de aprovação prévia."),
      signature("CONTRATADA", "CONTRATANTE"),
    ],
  }),
});

const plannedFurniture = expand({
  category: "contratos",
  title: (p) => `Móveis planejados — ${p.store}`,
  description: (p) => `${brl(p.total)} em ${p.installments}x, entrega em até ${p.days} dias úteis.`,
  variants: [
    { store: "Planejados Casa Bela", total: 18900, installments: 12, days: 90, accent: "#7C2D12" },
    { store: "Móveis Sob Medida Jaraguá", total: 7600, installments: 10, days: 60, accent: "#365314" },
    { store: "Cozinhas Modernas Brasil", total: 24500, installments: 18, days: 120, accent: "#1E3A8A" },
    { store: "Marcenaria Arte & Madeira", total: 5400, installments: 6, days: 45, accent: "#713F12" },
  ],
  build: (p) => ({
    letterhead: p.store.toUpperCase(),
    letterheadSub: "Projetos e móveis planejados",
    accent: p.accent,
    blocks: [
      title("PEDIDO DE VENDA E CONTRATO"),
      row(`Valor do projeto ............. ${brl(p.total)}`),
      row(`Pagamento .................... ${p.installments}x ${brl(p.total / p.installments)}`),
      row(`Prazo de entrega ............. até ${p.days} dias úteis`),
      heading("CONDIÇÕES GERAIS"),
      body("1. O cancelamento após a assinatura implica perda de 30% do valor total, a título de custos de projeto."),
      body("2. Atrasos na entrega por parte da LOJA não geram qualquer indenização ou desconto."),
      body("3. A montagem será agendada pela LOJA; a ausência do cliente gera taxa de reagendamento de R$ 250,00."),
      body("4. A garantia de 90 dias cobre apenas defeitos de fabricação constatados pelo técnico da LOJA."),
      signature("LOJA", "CLIENTE"),
    ],
  }),
});

const privateSchool = expand({
  category: "contratos",
  title: (p) => `Matrícula escolar — ${p.school}`,
  description: (p) => `Anuidade de ${brl(p.annual)} com taxa de material de ${brl(p.material)}.`,
  variants: [
    { school: "Colégio Pequeno Saber", annual: 9600, material: 890, accent: "#1D4ED8" },
    { school: "Escola Infantil Arco-Íris", annual: 7200, material: 650, accent: "#BE185D" },
    { school: "Colégio Horizonte Perus", annual: 12600, material: 1200, accent: "#047857" },
    { school: "Centro Educacional Primeiros Passos", annual: 6000, material: 480, accent: "#B45309" },
  ],
  build: (p) => ({
    letterhead: p.school.toUpperCase(),
    letterheadSub: "Educação infantil e fundamental",
    accent: p.accent,
    blocks: [
      title("CONTRATO DE MATRÍCULA — ANO LETIVO 2026"),
      row(`Anuidade ..................... ${brl(p.annual)}`),
      row(`Parcelas ..................... 12x ${brl(p.annual / 12)}`),
      row(`Taxa de material ............. ${brl(p.material)}`),
      heading("CLÁUSULA 8ª — LISTA DE MATERIAL"),
      body("A lista de material inclui itens de uso coletivo, como papel higiênico, produtos de limpeza e copos descartáveis."),
      heading("CLÁUSULA 9ª — INADIMPLÊNCIA"),
      body("Em caso de atraso superior a 30 dias, o aluno ficará impedido de realizar provas e receber boletins até a quitação."),
      heading("CLÁUSULA 10ª — TRANSFERÊNCIA"),
      body("A transferência durante o ano obriga ao pagamento integral da anuidade restante."),
      signature("ESCOLA", "RESPONSÁVEL"),
    ],
  }),
});

/* ───────────────────────── crédito ───────────────────────── */

const storeCard = expand({
  category: "credito",
  title: (p) => `Cartão de loja — ${p.card}`,
  description: (p) => `Rotativo de ${pct(p.revolving)} ao mês e tarifa de ${brl(p.fee)}.`,
  variants: [
    { card: "Cartão Renner", issuer: "Realize Crédito", revolving: 19.2, fee: 14.9, bill: 1240.5, accent: "#B91C1C" },
    { card: "Cartão Riachuelo", issuer: "Midway Financeira", revolving: 17.5, fee: 12.9, bill: 860.3, accent: "#1F2937" },
    { card: "Cartão Pernambucanas", issuer: "Pefisa", revolving: 16.8, fee: 9.9, bill: 590.0, accent: "#1D4ED8" },
    { card: "Cartão Casas Bahia", issuer: "Casas Bahia Pay", revolving: 20.1, fee: 16.9, bill: 1580.75, accent: "#1E3A8A" },
  ],
  build: (p) => ({
    letterhead: `${p.card.toUpperCase()} (DOCUMENTO FICTÍCIO)`,
    letterheadSub: `Emitido por ${p.issuer}`,
    accent: p.accent,
    blocks: [
      title("FATURA MENSAL — VENCIMENTO 10/03/2026"),
      row(`Total da fatura .............. ${brl(p.bill)}`),
      row(`Pagamento mínimo ............. ${brl(p.bill * 0.15)}`),
      row(`Tarifa mensal do cartão ...... ${brl(p.fee)}`),
      row("Seguro Proteção Premiada ..... R$ 7,99"),
      heading("ENCARGOS PARA O PRÓXIMO PERÍODO"),
      row(`Juros do rotativo ............ ${pct(p.revolving)} a.m.`),
      row(`CET rotativo ................. ${pct(Math.round(((1 + p.revolving / 100) ** 12 - 1) * 1000) / 10)} a.a.`),
      row("Parcelamento da fatura ....... 12,4% a.m."),
      promo("Pague só o mínimo e fique tranquilo!"),
      small("O seguro Proteção Premiada é incluído automaticamente. Para cancelar, ligue para a central."),
    ],
  }),
});

const personalLoan = expand({
  category: "credito",
  title: (p) => `Empréstimo pessoal — ${p.lender}`,
  description: (p) => `${brl(p.amount)} a ${pct(p.rate)} ao mês com seguro embutido.`,
  variants: [
    { lender: "Crefisa", amount: 3000, rate: 22, installments: 12, insurance: 189, accent: "#0369A1" },
    { lender: "Agibank", amount: 5000, rate: 14.5, installments: 18, insurance: 240, accent: "#15803D" },
    { lender: "Banco Pan", amount: 8000, rate: 11.9, installments: 24, insurance: 410, accent: "#1E40AF" },
    { lender: "Facta Financeira", amount: 2000, rate: 9.8, installments: 10, insurance: 95, accent: "#7F1D1D" },
  ],
  build: (p) => {
    const i = p.rate / 100;
    const installment = (p.amount * i) / (1 - (1 + i) ** -p.installments);
    return {
      letterhead: `${p.lender.toUpperCase()} (DOCUMENTO FICTÍCIO)`,
      letterheadSub: "Cédula de Crédito Bancário — Empréstimo Pessoal",
      accent: p.accent,
      blocks: [
        title("CÉDULA DE CRÉDITO BANCÁRIO"),
        row(`Valor liberado ............... ${brl(p.amount)}`),
        row(`Taxa de juros ................ ${pct(p.rate)} a.m.`),
        row(`Parcelas ..................... ${p.installments}x ${brl(installment)}`),
        row(`Seguro prestamista ........... ${brl(p.insurance)}`),
        row(`Total a pagar ................ ${brl(installment * p.installments + p.insurance)}`),
        heading("CLÁUSULA 7 — SEGURO"),
        body("O seguro prestamista é contratado junto com o empréstimo e financiado no valor das parcelas."),
        heading("CLÁUSULA 9 — DÉBITO EM CONTA"),
        body("O EMITENTE autoriza o débito das parcelas em qualquer conta de sua titularidade, inclusive sobre salário."),
        heading("CLÁUSULA 11 — ATRASO"),
        body("Em caso de atraso: multa de 2%, juros de mora de 1% ao mês e comissão de permanência à taxa do contrato."),
        signature("CREDOR", "EMITENTE"),
      ],
    };
  },
});

const payrollCard = expand({
  category: "credito",
  title: (p) => `Cartão consignado (RMC) — ${p.bank}`,
  description: (p) => `Desconto de ${brl(p.monthly)} no benefício via reserva de margem.`,
  variants: [
    { bank: "Banco BMG", benefit: 1518, monthly: 75.9, withdrawal: 1800, accent: "#EA580C" },
    { bank: "Banco Pan", benefit: 2200, monthly: 110, withdrawal: 2600, accent: "#1E40AF" },
    { bank: "Agibank", benefit: 1650, monthly: 82.5, withdrawal: 2000, accent: "#15803D" },
    { bank: "Banco Mercantil do Brasil", benefit: 3100, monthly: 155, withdrawal: 4000, accent: "#1E3A8A" },
  ],
  build: (p) => ({
    letterhead: `${p.bank.toUpperCase()} (DOCUMENTO FICTÍCIO)`,
    letterheadSub: "Cartão de crédito consignado — aposentados e pensionistas INSS",
    accent: p.accent,
    blocks: [
      title("TERMO DE ADESÃO — CARTÃO CONSIGNADO"),
      meta(`Benefício INSS: ${brl(p.benefit)} · Reserva de Margem Consignável (RMC): 5%`),
      row(`Saque autorizado ............. ${brl(p.withdrawal)}`),
      row(`Desconto mensal no benefício . ${brl(p.monthly)}`),
      row("Juros ........................ 2,46% a.m."),
      row("Prazo ........................ indeterminado"),
      heading("CLÁUSULA 3 — PAGAMENTO"),
      body("O desconto mensal corresponde ao pagamento mínimo da fatura. O saldo restante será refinanciado automaticamente com os encargos do contrato."),
      heading("CLÁUSULA 6 — CANCELAMENTO"),
      body("O cartão só poderá ser cancelado após a quitação integral do saldo devedor."),
      alert("Este documento não é empréstimo consignado tradicional."),
      signature("BANCO", "CLIENTE"),
    ],
  }),
});

const installmentPlan = expand({
  category: "credito",
  title: (p) => `Crediário — ${p.product}`,
  description: (p) => `${p.installments} parcelas de ${brl(p.installment)} com garantia estendida.`,
  variants: [
    { store: "MagaluPay", product: "geladeira frost free", cash: 2899, installments: 18, installment: 249.9, warranty: 389, accent: "#1D4ED8" },
    { store: "Quero-Quero Verdecard", product: "máquina de lavar", cash: 1999, installments: 15, installment: 198.5, warranty: 260, accent: "#15803D" },
    { store: "Credsystem", product: "smart TV 50 polegadas", cash: 2499, installments: 20, installment: 199.9, warranty: 320, accent: "#7C3AED" },
    { store: "Banco CSF (Cartão Carrefour)", product: "notebook", cash: 3299, installments: 24, installment: 219.9, warranty: 450, accent: "#0E7490" },
  ],
  build: (p) => ({
    letterhead: `${p.store.toUpperCase()} (DOCUMENTO FICTÍCIO)`,
    letterheadSub: "Carnê de pagamento · Crediário",
    accent: p.accent,
    blocks: [
      title("CONTRATO DE CREDIÁRIO E CARNÊ"),
      meta(`Produto: ${p.product}`),
      row(`Preço à vista ................ ${brl(p.cash)}`),
      row(`Garantia estendida ........... ${brl(p.warranty)}`),
      row(`Parcelas ..................... ${p.installments}x ${brl(p.installment)}`),
      row(`Total a prazo ................ ${brl(p.installments * p.installment)}`),
      row("Juros ........................ 4,99% a.m."),
      heading("CONDIÇÕES"),
      body("A garantia estendida e o seguro desemprego estão incluídos no carnê para sua comodidade."),
      body("Parcelas pagas com atraso terão multa de 10% e juros de 15% ao mês."),
      body("O nome do cliente poderá ser enviado aos órgãos de proteção ao crédito no 1º dia de atraso."),
      signature("LOJA", "COMPRADOR"),
    ],
  }),
});

const debtRenegotiation = expand({
  category: "credito",
  title: (p) => `Renegociação de dívida — ${p.bank}`,
  description: (p) => `Dívida de ${brl(p.debt)} em ${p.installments}x com multa por quebra do acordo.`,
  variants: [
    { bank: "Nubank", debt: 4800, entry: 300, installments: 24, rate: 6.5, accent: "#6D28D9" },
    { bank: "Itaú Unibanco", debt: 12500, entry: 900, installments: 36, rate: 4.9, accent: "#EA580C" },
    { bank: "Santander", debt: 7300, entry: 500, installments: 30, rate: 5.8, accent: "#B91C1C" },
    { bank: "Bradesco", debt: 2600, entry: 150, installments: 12, rate: 7.2, accent: "#BE123C" },
  ],
  build: (p) => {
    const financed = p.debt - p.entry;
    const i = p.rate / 100;
    const installment = (financed * i) / (1 - (1 + i) ** -p.installments);
    return {
      letterhead: `${p.bank.toUpperCase()} (DOCUMENTO FICTÍCIO)`,
      letterheadSub: "Proposta de acordo — recuperação de crédito",
      accent: p.accent,
      blocks: [
        title("TERMO DE CONFISSÃO E RENEGOCIAÇÃO DE DÍVIDA"),
        row(`Saldo devedor atualizado ..... ${brl(p.debt)}`),
        row(`Entrada ...................... ${brl(p.entry)}`),
        row(`Parcelas ..................... ${p.installments}x ${brl(installment)}`),
        row(`Taxa de juros ................ ${pct(p.rate)} a.m.`),
        heading("1. CONFISSÃO"),
        body("O DEVEDOR reconhece a dívida como líquida, certa e exigível, renunciando a qualquer questionamento sobre valores anteriores."),
        heading("2. QUEBRA DO ACORDO"),
        body("O atraso de uma única parcela cancela o acordo, restabelece a dívida original com todos os encargos e autoriza a cobrança judicial imediata."),
        promo("Oferta válida somente hoje!"),
        signature("CREDOR", "DEVEDOR"),
      ],
    };
  },
});

/* ───────────────────────── luz e água ───────────────────────── */

const ENEL = { name: "ENEL DISTRIBUIÇÃO SÃO PAULO", cnpj: "61.695.227/0001-93" };
const SABESP = { name: "SABESP", cnpj: "43.776.517/0001-80" };

const energyBill = expand({
  category: "energia_agua",
  title: (p) => `Conta de luz — ${p.kwh} kWh`,
  description: (p) => `Fatura de energia de ${brl(p.total)}, ${p.flag}.`,
  variants: [
    { kwh: 142, total: 128.4, flag: "bandeira verde", accent: "#0F766E" },
    { kwh: 238, total: 221.9, flag: "bandeira amarela", accent: "#0F766E" },
    { kwh: 95, total: 89.15, flag: "bandeira verde", accent: "#0F766E" },
    { kwh: 410, total: 412.6, flag: "bandeira vermelha patamar 1", accent: "#0F766E" },
  ],
  build: (p) => ({
    letterhead: `${ENEL.name} (DOCUMENTO FICTÍCIO)`,
    letterheadSub: `CNPJ ${ENEL.cnpj} · Nota fiscal / conta de energia elétrica`,
    accent: p.accent,
    blocks: [
      title("CONTA DE ENERGIA — REFERÊNCIA FEV/2026"),
      meta("Classe: Residencial B1 · Instalação 0045219873 · Perus, São Paulo/SP"),
      row(`Consumo do mês ............... ${p.kwh} kWh`),
      row(`Bandeira tarifária ........... ${p.flag}`),
      row("Contribuição iluminação ...... R$ 14,32"),
      row(`TOTAL A PAGAR ................ ${brl(p.total)}`),
      row("Vencimento ................... 15/03/2026"),
      heading("INFORMAÇÕES AO CONSUMIDOR"),
      body("Leitura realizada em 02/02/2026. Próxima leitura prevista para 04/03/2026."),
      small("Em caso de dúvidas, ligue 0800 72 72 196 ou procure a ouvidoria da distribuidora."),
    ],
  }),
});

const energyCutNotice = expand({
  category: "energia_agua",
  title: (p) => `Aviso de corte de energia — ${p.weekday}`,
  description: (p) => `Débito de ${brl(p.debt)} com corte marcado para ${p.date} (${p.weekday}).`,
  variants: [
    { debt: 342.18, date: "13/03/2026", weekday: "sexta-feira", notice: 3, accent: "#991B1B" },
    { debt: 158.9, date: "14/03/2026", weekday: "sábado", notice: 5, accent: "#991B1B" },
    { debt: 615.44, date: "17/03/2026", weekday: "terça-feira", notice: 15, accent: "#991B1B" },
    { debt: 89.7, date: "06/04/2026", weekday: "segunda-feira", notice: 2, accent: "#991B1B" },
  ],
  build: (p) => ({
    letterhead: `${ENEL.name} (DOCUMENTO FICTÍCIO)`,
    letterheadSub: `CNPJ ${ENEL.cnpj} · Aviso de débito`,
    accent: p.accent,
    blocks: [
      title("AVISO DE SUSPENSÃO DO FORNECIMENTO"),
      alert(`Débito em aberto: ${brl(p.debt)} (fatura de dezembro/2025).`),
      body(`Informamos que o fornecimento de energia será suspenso em ${p.date} (${p.weekday}), ${p.notice} dias após a entrega deste aviso, caso o débito não seja quitado.`),
      body("A religação após o pagamento será cobrada na próxima fatura, com taxa de religação de urgência."),
      heading("COMO EVITAR O CORTE"),
      body("Pague pelo aplicativo, lotéricas ou bancos e envie o comprovante pelos canais de atendimento."),
      small("Este aviso também foi impresso no verso da fatura do mês corrente."),
    ],
  }),
});

const meterIrregularity = expand({
  category: "energia_agua",
  title: (p) => `Irregularidade no medidor (TOI) — ${p.months} meses`,
  description: (p) => `Cobrança retroativa de ${brl(p.amount)} após inspeção.`,
  variants: [
    { months: 12, amount: 2870.4, accent: "#7F1D1D" },
    { months: 36, amount: 9415.0, accent: "#7F1D1D" },
    { months: 6, amount: 1120.55, accent: "#7F1D1D" },
    { months: 24, amount: 5980.3, accent: "#7F1D1D" },
  ],
  build: (p) => ({
    letterhead: `${ENEL.name} (DOCUMENTO FICTÍCIO)`,
    letterheadSub: `CNPJ ${ENEL.cnpj} · Recuperação de consumo`,
    accent: p.accent,
    blocks: [
      title("TERMO DE OCORRÊNCIA E INSPEÇÃO — TOI"),
      meta("Inspeção realizada em 20/01/2026 · Responsável: equipe terceirizada"),
      body("Constatou-se desvio de energia no medidor. O medidor foi retirado e não foi entregue ao consumidor cópia do laudo."),
      row(`Período recuperado ........... ${p.months} meses`),
      row(`Valor de recuperação ......... ${brl(p.amount)}`),
      row("Custo administrativo ......... R$ 350,00"),
      heading("PAGAMENTO"),
      body("O valor será incluído na próxima fatura. O não pagamento acarretará suspensão do fornecimento."),
      small("Prazo para recurso: 5 dias corridos, somente presencialmente na agência."),
      signature("INSPETOR", "CONSUMIDOR (recusou-se a assinar)"),
    ],
  }),
});

const solarEnergy = expand({
  category: "energia_agua",
  title: (p) => `Energia solar — ${p.issue}`,
  description: (p) => `Sistema de ${p.kwp} kWp: ${p.issue}.`,
  variants: [
    { kwp: 4.2, issue: "créditos não compensados", body: "Os créditos de energia injetada não foram compensados neste ciclo por pendência cadastral.", accent: "#CA8A04" },
    { kwp: 6.0, issue: "homologação negada", body: "A solicitação de acesso da microgeração foi indeferida por ausência de capacidade na rede, sem apresentação de estudo técnico.", accent: "#CA8A04" },
    { kwp: 3.3, issue: "troca de medidor cobrada", body: "A troca do medidor bidirecional será cobrada do consumidor no valor de R$ 980,00.", accent: "#CA8A04" },
    { kwp: 8.1, issue: "prazo de vistoria vencido", body: "A vistoria será realizada em até 120 dias após a solicitação, conforme disponibilidade da equipe.", accent: "#CA8A04" },
  ],
  build: (p) => ({
    letterhead: `${ENEL.name} (DOCUMENTO FICTÍCIO)`,
    letterheadSub: `CNPJ ${ENEL.cnpj} · Micro e minigeração distribuída`,
    accent: p.accent,
    blocks: [
      title("COMUNICADO — GERAÇÃO DISTRIBUÍDA"),
      meta(`Sistema fotovoltaico: ${p.kwp} kWp · Unidade consumidora 0038812207`),
      body(p.body),
      row("Energia injetada no mês ...... 412 kWh"),
      row("Energia compensada ........... 0 kWh"),
      row("Custo de disponibilidade ..... R$ 52,40"),
      row("Valor da fatura .............. R$ 287,90"),
      heading("PRÓXIMOS PASSOS"),
      body("O consumidor deverá aguardar nova análise. Reclamações devem ser feitas apenas pelo site da distribuidora."),
    ],
  }),
});

const waterRetroactive = expand({
  category: "energia_agua",
  title: (p) => `Conta de água retroativa — ${p.months} meses`,
  description: (p) => `Diferença de ${brl(p.amount)} por consumo "não faturado".`,
  variants: [
    { months: 6, m3: 48, amount: 640.2, accent: "#0369A1" },
    { months: 12, m3: 110, amount: 1580.0, accent: "#0369A1" },
    { months: 3, m3: 22, amount: 296.75, accent: "#0369A1" },
    { months: 18, m3: 160, amount: 2210.4, accent: "#0369A1" },
  ],
  build: (p) => ({
    letterhead: `${SABESP.name} (DOCUMENTO FICTÍCIO)`,
    letterheadSub: `CNPJ ${SABESP.cnpj} · Conta de água e esgoto`,
    accent: p.accent,
    blocks: [
      title("CONTA DE ÁGUA E ESGOTO — MAR/2026"),
      meta("Ligação 7781203 · Residencial · Perus, São Paulo/SP"),
      row("Consumo do mês ............... 14 m³"),
      row("Valor do mês ................. R$ 118,40"),
      row(`Diferença de consumo anterior  ${p.m3} m³`),
      row(`Cobrança retroativa .......... ${brl(p.amount)}`),
      heading("OBSERVAÇÃO"),
      body(`Foram identificados ${p.months} meses de consumo não faturado por leitura estimada. A diferença foi incluída nesta conta em parcela única.`),
      small("Atendimento: 195 ou agência virtual."),
    ],
  }),
});

const waterCutNotice = expand({
  category: "energia_agua",
  title: (p) => `Aviso de corte de água — ${brl(p.debt)}`,
  description: (p) => `${brl(p.debt)} em aberto, corte previsto para ${p.date}.`,
  variants: [
    { debt: 412.3, date: "20/03/2026", notice: 30, accent: "#075985" },
    { debt: 96.4, date: "11/03/2026", notice: 2, accent: "#075985" },
    { debt: 1250.0, date: "27/03/2026", notice: 10, accent: "#075985" },
    { debt: 188.6, date: "13/03/2026", notice: 5, accent: "#075985" },
  ],
  build: (p) => ({
    letterhead: `${SABESP.name} (DOCUMENTO FICTÍCIO)`,
    letterheadSub: `CNPJ ${SABESP.cnpj} · Notificação de débito`,
    accent: p.accent,
    blocks: [
      title("NOTIFICAÇÃO DE INTERRUPÇÃO DO ABASTECIMENTO"),
      alert(`Valor em aberto: ${brl(p.debt)}`),
      body(`O abastecimento será interrompido a partir de ${p.date}, ${p.notice} dias após esta notificação, caso o débito não seja pago.`),
      body("Após a interrupção, a religação ocorrerá em até 48 horas úteis após a confirmação do pagamento."),
      heading("PARCELAMENTO"),
      body("O débito pode ser parcelado em até 6 vezes com entrada de 30%, mediante solicitação na agência."),
      small("Imóveis com pessoas que dependem de equipamentos médicos devem informar a companhia."),
    ],
  }),
});

/* ───────────────────────── aluguel ───────────────────────── */

const rentDoubleGuarantee = expand({
  category: "aluguel",
  title: (p) => `Aluguel com caução e fiador — ${p.neighborhood}`,
  description: (p) => `${brl(p.rent)}/mês exigindo caução de ${p.depositMonths} meses e fiador.`,
  variants: [
    { neighborhood: "Perus", rent: 1200, depositMonths: 3, accent: "#57534E" },
    { neighborhood: "Jaraguá", rent: 1450, depositMonths: 4, accent: "#57534E" },
    { neighborhood: "Pirituba", rent: 1800, depositMonths: 3, accent: "#57534E" },
    { neighborhood: "Brasilândia", rent: 950, depositMonths: 5, accent: "#57534E" },
  ],
  build: (p) => ({
    letterhead: "IMOBILIÁRIA LAR DOCE LAR (DOCUMENTO FICTÍCIO)",
    letterheadSub: `Locação residencial · ${p.neighborhood}, São Paulo/SP`,
    accent: p.accent,
    blocks: [
      title("CONTRATO DE LOCAÇÃO RESIDENCIAL"),
      row(`Aluguel mensal ............... ${brl(p.rent)}`),
      row("Prazo ........................ 30 meses"),
      row(`Caução ....................... ${brl(p.rent * p.depositMonths)} (${p.depositMonths} aluguéis)`),
      heading("CLÁUSULA 12 — GARANTIAS"),
      body("Além da caução, o LOCATÁRIO apresentará fiador proprietário de imóvel quitado na cidade de São Paulo."),
      heading("CLÁUSULA 14 — REAJUSTE"),
      body("O aluguel será reajustado a cada 12 meses pelo IGP-M ou pelo índice que for maior no período."),
      heading("CLÁUSULA 15 — VISTORIA"),
      body("O LOCATÁRIO declara ter recebido o imóvel em perfeito estado, dispensando a vistoria de entrada."),
      signature("LOCADOR", "LOCATÁRIO"),
    ],
  }),
});

const rentFeesPenalty = expand({
  category: "aluguel",
  title: (p) => `Aluguel com taxas repassadas — ${p.kind}`,
  description: (p) => `${brl(p.rent)}/mês, multa de ${p.penaltyRents} aluguéis e taxa de administração.`,
  variants: [
    { kind: "apartamento", rent: 1600, penaltyRents: 6, adminFee: 160, accent: "#3F3F46" },
    { kind: "casa de fundos", rent: 850, penaltyRents: 4, adminFee: 85, accent: "#3F3F46" },
    { kind: "kitnet", rent: 700, penaltyRents: 5, adminFee: 70, accent: "#3F3F46" },
    { kind: "sobrado", rent: 2300, penaltyRents: 6, adminFee: 230, accent: "#3F3F46" },
  ],
  build: (p) => ({
    letterhead: "ADMINISTRADORA DE IMÓVEIS BOA VISTA (DOCUMENTO FICTÍCIO)",
    letterheadSub: `Locação residencial · ${p.kind}`,
    accent: p.accent,
    blocks: [
      title("CONTRATO DE LOCAÇÃO"),
      row(`Aluguel ...................... ${brl(p.rent)}`),
      row(`Taxa de administração ........ ${brl(p.adminFee)} (paga pelo locatário)`),
      row("Taxa de contrato ............. R$ 450,00"),
      row("IPTU e seguro incêndio ....... por conta do locatário"),
      heading("CLÁUSULA 9 — RESCISÃO"),
      body(`A devolução do imóvel antes do fim do prazo obriga o LOCATÁRIO ao pagamento de multa de ${p.penaltyRents} aluguéis, integral, independentemente do tempo cumprido.`),
      heading("CLÁUSULA 10 — BENFEITORIAS"),
      body("Quaisquer benfeitorias, inclusive necessárias, ficarão incorporadas ao imóvel sem direito a indenização."),
      signature("LOCADOR", "LOCATÁRIO"),
    ],
  }),
});

const rentStandard = expand({
  category: "aluguel",
  title: (p) => `Aluguel padrão — ${p.city}`,
  description: (p) => `${brl(p.rent)}/mês com seguro-fiança e reajuste anual pelo IPCA.`,
  variants: [
    { city: "Caieiras", rent: 1100, accent: "#166534" },
    { city: "Franco da Rocha", rent: 980, accent: "#166534" },
    { city: "Cajamar", rent: 1350, accent: "#166534" },
    { city: "Osasco", rent: 1750, accent: "#166534" },
  ],
  build: (p) => ({
    letterhead: "IMÓVEIS CONFIANÇA (DOCUMENTO FICTÍCIO)",
    letterheadSub: `Locação residencial · ${p.city}/SP`,
    accent: p.accent,
    blocks: [
      title("CONTRATO DE LOCAÇÃO RESIDENCIAL"),
      row(`Aluguel mensal ............... ${brl(p.rent)}`),
      row("Prazo ........................ 30 meses"),
      row("Garantia ..................... seguro-fiança"),
      row("Reajuste ..................... anual, IPCA"),
      heading("CLÁUSULA 8 — RESCISÃO ANTECIPADA"),
      body("Multa de 3 aluguéis, reduzida proporcionalmente ao tempo de contrato já cumprido."),
      heading("CLÁUSULA 11 — VISTORIA"),
      body("Laudo de vistoria com fotos anexado na entrada e repetido na saída, com acompanhamento do LOCATÁRIO."),
      signature("LOCADOR", "LOCATÁRIO"),
    ],
  }),
});

/* ───────────────────────── telefonia e serviços ───────────────────────── */

const internetLoyalty = expand({
  category: "servicos",
  title: (p) => `Internet fibra — ${p.provider}`,
  description: (p) => `${p.speed} por ${brl(p.price)} com fidelidade de ${p.months} meses.`,
  variants: [
    { provider: "Vivo", speed: "500 Mega", price: 119.99, months: 12, penalty: 600, accent: "#6D28D9" },
    { provider: "Claro", speed: "350 Mega", price: 99.9, months: 12, penalty: 480, accent: "#DC2626" },
    { provider: "TIM Brasil", speed: "1 Giga", price: 149.99, months: 24, penalty: 900, accent: "#1D4ED8" },
    { provider: "NetPerus Telecom", speed: "300 Mega", price: 79.9, months: 18, penalty: 720, accent: "#0F766E" },
  ],
  build: (p) => ({
    letterhead: `${p.provider.toUpperCase()} (DOCUMENTO FICTÍCIO)`,
    letterheadSub: "Contrato de permanência — banda larga fixa",
    accent: p.accent,
    blocks: [
      title("TERMO DE CONTRATAÇÃO DE PERMANÊNCIA"),
      promo(`${p.speed} por ${brl(p.price)}/mês!`),
      row(`Preço promocional ............ ${brl(p.price)} por 6 meses`),
      row(`Preço após promoção .......... ${brl(p.price * 1.6)}`),
      row(`Fidelidade ................... ${p.months} meses`),
      row(`Multa por cancelamento ....... ${brl(p.penalty)}`),
      heading("CONDIÇÕES"),
      body("A multa não será proporcional ao período cumprido. A velocidade contratada é a máxima, podendo a entregue ser inferior."),
      body("Mudança de endereço sem viabilidade técnica não isenta a multa de fidelidade."),
      signature("OPERADORA", "ASSINANTE"),
    ],
  }),
});

const mobileAddOns = expand({
  category: "servicos",
  title: (p) => `Celular com adicionais — ${p.operator} ${brl(p.plan)}`,
  description: (p) => `Plano de ${brl(p.plan)} com ${brl(p.addOns)} em serviços não pedidos.`,
  variants: [
    { operator: "Vivo", plan: 64.99, addOns: 23.97, accent: "#6D28D9" },
    { operator: "Claro", plan: 59.9, addOns: 19.9, accent: "#DC2626" },
    { operator: "TIM Brasil", plan: 54.99, addOns: 29.97, accent: "#1D4ED8" },
    { operator: "Vivo", plan: 89.99, addOns: 34.9, accent: "#6D28D9" },
  ],
  build: (p) => ({
    letterhead: `${p.operator.toUpperCase()} (DOCUMENTO FICTÍCIO)`,
    letterheadSub: "Fatura de telefonia móvel — conta controle",
    accent: p.accent,
    blocks: [
      title("FATURA — REFERÊNCIA FEV/2026"),
      row(`Plano controle 25GB .......... ${brl(p.plan)}`),
      row(`Serviços digitais (SVA) ...... ${brl(p.addOns)}`),
      row("  · Clube de jogos ........... incluso"),
      row("  · Horóscopo SMS ............ incluso"),
      row("  · Antivírus mobile ......... incluso"),
      row(`TOTAL ........................ ${brl(p.plan + p.addOns)}`),
      heading("AVISO"),
      body("Os serviços digitais foram ativados por meio de interação em SMS promocional. Para cancelar, responda SAIR a cada serviço."),
      small("Vencimento 18/03/2026. Débito automático ativo."),
    ],
  }),
});

const consortium = expand({
  category: "servicos",
  title: (p) => `Consórcio — ${p.good}`,
  description: (p) => `Carta de ${brl(p.credit)} com taxa de administração de ${pct(p.adminPct)}.`,
  variants: [
    { administrator: "Consórcio Conquista Já", good: "moto 160cc", credit: 18000, months: 60, adminPct: 22, accent: "#B45309" },
    { administrator: "Consórcio Nossa Casa", good: "imóvel", credit: 180000, months: 200, adminPct: 18, accent: "#1E3A8A" },
    { administrator: "Consórcio Rodas Livres", good: "carro popular", credit: 65000, months: 80, adminPct: 20, accent: "#047857" },
    { administrator: "Consórcio Sonho Fácil", good: "reforma", credit: 30000, months: 50, adminPct: 25, accent: "#9D174D" },
  ],
  build: (p) => ({
    letterhead: `${p.administrator.toUpperCase()} (DOCUMENTO FICTÍCIO)`,
    letterheadSub: "Proposta de adesão a grupo de consórcio",
    accent: p.accent,
    blocks: [
      title("PROPOSTA DE ADESÃO — CONSÓRCIO"),
      promo("Contemplação garantida em até 3 meses!"),
      row(`Crédito ...................... ${brl(p.credit)}`),
      row(`Prazo ........................ ${p.months} meses`),
      row(`Taxa de administração ........ ${pct(p.adminPct)}`),
      row(`Parcela ...................... ${brl((p.credit * (1 + p.adminPct / 100)) / p.months)}`),
      heading("DESISTÊNCIA"),
      body("O consorciado desistente somente receberá os valores pagos após o encerramento do grupo, descontada multa de 20% e a taxa de administração integral."),
      small("A contemplação depende de sorteio ou lance, conforme regulamento."),
      signature("ADMINISTRADORA", "CONSORCIADO"),
    ],
  }),
});

const funeralPlan = expand({
  category: "servicos",
  title: (p) => `Plano de assistência — ${p.company}`,
  description: (p) => `${brl(p.monthly)}/mês com carência de ${p.graceDays} dias.`,
  variants: [
    { company: "Assistência Familiar Paz Eterna", monthly: 49.9, graceDays: 180, accent: "#374151" },
    { company: "Plano Amparo Vida", monthly: 39.9, graceDays: 90, accent: "#374151" },
    { company: "Proteção Total Família", monthly: 69.9, graceDays: 365, accent: "#374151" },
    { company: "Saúde Bem Mais Cartão de Descontos", monthly: 29.9, graceDays: 60, accent: "#0E7490" },
  ],
  build: (p) => ({
    letterhead: `${p.company.toUpperCase()} (DOCUMENTO FICTÍCIO)`,
    letterheadSub: "Plano de assistência familiar",
    accent: p.accent,
    blocks: [
      title("CONTRATO DE ADESÃO — PLANO FAMILIAR"),
      row(`Mensalidade .................. ${brl(p.monthly)}`),
      row(`Carência ..................... ${p.graceDays} dias`),
      row("Dependentes .................. até 6"),
      heading("CLÁUSULA 4 — REAJUSTE"),
      body("A mensalidade poderá ser reajustada a critério da CONTRATADA, inclusive por mudança de faixa etária dos dependentes."),
      heading("CLÁUSULA 6 — CANCELAMENTO"),
      body("O cancelamento exige aviso com 90 dias de antecedência e pagamento das mensalidades do período."),
      heading("CLÁUSULA 7 — ATRASO"),
      body("Atraso superior a 15 dias suspende a cobertura e reinicia a contagem de carência."),
      signature("CONTRATADA", "TITULAR"),
    ],
  }),
});

/* ───────────────────────── catalog ───────────────────────── */

export const TEST_DOCUMENTS: readonly TestDocument[] = [
  ...artistAgency,
  ...venueMusician,
  ...vocationalCourse,
  ...gymPlan,
  ...renovation,
  ...plannedFurniture,
  ...privateSchool,
  ...storeCard,
  ...personalLoan,
  ...payrollCard,
  ...installmentPlan,
  ...debtRenegotiation,
  ...energyBill,
  ...energyCutNotice,
  ...meterIrregularity,
  ...solarEnergy,
  ...waterRetroactive,
  ...waterCutNotice,
  ...rentDoubleGuarantee,
  ...rentFeesPenalty,
  ...rentStandard,
  ...internetLoyalty,
  ...mobileAddOns,
  ...consortium,
  ...funeralPlan,
].map((doc, index) => ({
  ...doc,
  id: `teste_${String(index + 1).padStart(3, "0")}`,
  number: index + 1,
}));

export function getTestDocument(id: string): TestDocument | undefined {
  return TEST_DOCUMENTS.find((doc) => doc.id === id);
}
