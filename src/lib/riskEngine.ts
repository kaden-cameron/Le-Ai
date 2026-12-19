import type {
  BcbBenchmark,
  BrasilApiCompany,
  ComplaintStats,
  DeterministicRiskResult,
  ExtractedDocument,
  FinancialImpactMath,
  RiskFactorBreakdown,
} from "@/types/analysis";

/* ═══════════════════════════════════════════════════════════════════════
 * Deterministic financial math + transparent 0–100 attention score.
 * Pure functions, zero AI calls. Every point added is explained.
 * ═══════════════════════════════════════════════════════════════════════ */

/** Monthly rates above this are almost certainly OCR errors (or annual rates) — never scored. */
export const MAX_PLAUSIBLE_MONTHLY_RATE_PCT = 50;
/** Penalties above this are treated as OCR errors (e.g. a misplaced decimal separator). */
export const MAX_PLAUSIBLE_AMOUNT_BRL = 10_000_000;
export const MAX_PLAUSIBLE_DURATION_MONTHS = 600;

export const HIGH_PENALTY_THRESHOLD_BRL = 5000;
export const LONG_CONTRACT_THRESHOLD_MONTHS = 18;
export const YOUNG_COMPANY_THRESHOLD_MONTHS = 6;
export const MANY_CLAUSES_THRESHOLD = 4;
/** CDC art. 52, § 1º: late-payment fines in consumer credit may not exceed 2% of the installment. */
export const LATE_FEE_CAP_PCT = 2;

export type RiskRuleId =
  | "minimum_revenue_penalty_trap"
  | "unpaid_extra_chores_clause"
  | "long_exclusivity_lockin"
  | "high_penalty_exposure"
  | "interest_above_bcb"
  | "hidden_annual_or_admin_fee"
  | "home_utility_stability"
  | "illegal_double_rental_guarantee"
  | "company_not_active"
  | "company_younger_than_6_months"
  | "rights_waiver"
  | "copyright_or_image_rights_transfer"
  | "excessive_exit_penalty"
  | "one_sided_or_unclear_terms"
  | "excessive_late_fee"
  | "many_problem_clauses";

export interface RiskRubricRule {
  ruleId: RiskRuleId;
  labelPtBr: string;
  points: number;
  /** Plain description of when the rule triggers, for the "Como calculamos isso?" screen. */
  triggerPtBr: string;
}

/** The complete, public scoring rubric (SPEC §5.B). Order = display order. */
export const RISK_RUBRIC: readonly RiskRubricRule[] = [
  {
    ruleId: "minimum_revenue_penalty_trap",
    labelPtBr: "Cláusula de meta financeira com cobrança de diferença do bolso",
    points: 35,
    triggerPtBr: "O documento cobra de você a diferença quando uma meta de faturamento não é atingida.",
  },
  {
    ruleId: "unpaid_extra_chores_clause",
    labelPtBr: "Exigência de tarefas fora do escopo combinado sem remuneração clara",
    points: 20,
    triggerPtBr: "O documento pede tarefas extras sem dizer quanto você recebe por elas.",
  },
  {
    ruleId: "long_exclusivity_lockin",
    labelPtBr: "Prazo longo de fidelidade ou exclusividade",
    points: 15,
    triggerPtBr: `Há exclusividade/fidelidade longa ou o contrato dura ${LONG_CONTRACT_THRESHOLD_MONTHS} meses ou mais.`,
  },
  {
    ruleId: "high_penalty_exposure",
    labelPtBr: "Multa ou exposição financeira elevada",
    points: 15,
    triggerPtBr: "A multa ou cobrança citada é de R$ 5.000 ou mais.",
  },
  {
    ruleId: "interest_above_bcb",
    labelPtBr: "Juros mensais acima da média do Banco Central",
    points: 25,
    triggerPtBr: "Os juros por mês do documento são maiores que a média do Banco Central para o rotativo do cartão.",
  },
  {
    ruleId: "hidden_annual_or_admin_fee",
    labelPtBr: "Tarifas ou anuidade nas letras miúdas",
    points: 15,
    triggerPtBr: "Há tarifas ou anuidade escondidas em letras pequenas.",
  },
  {
    ruleId: "home_utility_stability",
    labelPtBr: "Risco direto à estabilidade de energia/água na residência",
    points: 25,
    triggerPtBr: "O documento fala em corte, irregularidade no medidor ou disputa sobre energia solar.",
  },
  {
    ruleId: "illegal_double_rental_guarantee",
    labelPtBr: "Possível exigência duplicada de garantia de aluguel",
    points: 30,
    triggerPtBr: "O aluguel parece pedir mais de uma garantia ao mesmo tempo (ex.: caução e fiador).",
  },
  {
    ruleId: "rights_waiver",
    labelPtBr: "Cláusula em que você abre mão de direitos",
    points: 30,
    triggerPtBr: "O documento diz que você renuncia a direitos, como reclamar, cancelar ou pedir indenização.",
  },
  {
    ruleId: "copyright_or_image_rights_transfer",
    labelPtBr: "Entrega de direitos autorais, de gravações ou de imagem",
    points: 25,
    triggerPtBr: "O documento passa para a outra parte os direitos sobre suas obras, gravações, nome ou imagem.",
  },
  {
    ruleId: "excessive_exit_penalty",
    labelPtBr: "Multa para sair do contrato antes do fim",
    points: 20,
    triggerPtBr: "O documento cobra multa ou pagamento de quem cancelar ou sair antes do prazo.",
  },
  {
    ruleId: "excessive_late_fee",
    labelPtBr: "Multa por atraso acima de 2%",
    points: 15,
    triggerPtBr: "A multa por atraso é maior que 2% da parcela, o limite do Código de Defesa do Consumidor para compras a prazo e crédito.",
  },
  {
    ruleId: "one_sided_or_unclear_terms",
    labelPtBr: "Regras confusas ou que dão poder só para um lado",
    points: 15,
    triggerPtBr: "Há regras que só um lado pode mudar ou cancelar quando quiser, ou um texto confuso ou contraditório.",
  },
  {
    ruleId: "company_not_active",
    labelPtBr: "Situação cadastral da empresa na Receita Federal não está ATIVA",
    points: 30,
    triggerPtBr: "A consulta à Receita Federal mostra situação diferente de ATIVA.",
  },
  {
    ruleId: "company_younger_than_6_months",
    labelPtBr: "Empresa aberta há menos de 6 meses",
    points: 15,
    triggerPtBr: "A Receita Federal mostra que a empresa foi aberta há menos de 6 meses.",
  },
  {
    ruleId: "many_problem_clauses",
    labelPtBr: `Muitos trechos que merecem atenção (${MANY_CLAUSES_THRESHOLD} ou mais)`,
    points: 10,
    triggerPtBr: `O documento tem ${MANY_CLAUSES_THRESHOLD} ou mais trechos marcados para revisão.`,
  },
];

const RUBRIC_BY_ID = new Map(RISK_RUBRIC.map((rule) => [rule.ruleId, rule]));

export const RISK_LEVEL_LABELS: Record<DeterministicRiskResult["level"], string> = {
  low: "Atenção baixa — Leia com calma antes de decidir",
  moderate: "Atenção moderada — Alguns pontos valem revisão",
  high: "Atenção alta — Vale revisar com um profissional antes de assinar",
};

/* ───────────────────────── Formatting & guards ───────────────────────── */

const brlFormatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const numberFormatter = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

/** "R$ 1.412,74" — normalizes the non-breaking space Intl inserts after "R$". */
export function formatBrl(value: number): string {
  return brlFormatter.format(value).replace(/\u00a0/g, " ");
}

export function formatPct(value: number): string {
  return `${numberFormatter.format(value)}%`;
}

function round(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function plausible(value: number | null | undefined, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0 && value <= max;
}

/** Monthly rate usable for math/scoring, or null if missing or implausible. */
export function usableMonthlyRate(extracted: Pick<ExtractedDocument, "monthlyInterestRatePct">): number | null {
  return plausible(extracted.monthlyInterestRatePct, MAX_PLAUSIBLE_MONTHLY_RATE_PCT)
    ? extracted.monthlyInterestRatePct
    : null;
}

export function scoreToLevel(score: number): DeterministicRiskResult["level"] {
  if (score >= 65) return "high";
  if (score >= 35) return "moderate";
  return "low";
}

/* ───────────────────────── Financial math ───────────────────────── */

/** Pure financial math over extracted numbers, with plain pt-BR highlights. */
export function computeFinancialImpact(
  extracted: ExtractedDocument,
  bcbBenchmark: BcbBenchmark | null,
): FinancialImpactMath {
  const result: FinancialImpactMath = { plainMathHighlights: [] };
  const highlights = result.plainMathHighlights;

  const monthlyPct = usableMonthlyRate(extracted);
  if (monthlyPct !== null) {
    const r = monthlyPct / 100;
    result.annualEffectiveRatePct = round((Math.pow(1 + r, 12) - 1) * 100, 1);
    result.sixMonthDebtOn500Brl = round(500 * Math.pow(1 + r, 6), 2);

    highlights.push(
      `Juros de ${formatPct(monthlyPct)} ao mês viram cerca de ${formatPct(result.annualEffectiveRatePct)} ao ano, porque os juros são cobrados sobre os juros (juros compostos).`,
      `Uma dívida de ${formatBrl(500)} parada por 6 meses com essa taxa vira cerca de ${formatBrl(result.sixMonthDebtOn500Brl)}.`,
    );

    if (bcbBenchmark) {
      const avg = bcbBenchmark.monthlyAvgRatePct;
      result.vsBcbDifferencePctPoints = round(monthlyPct - avg, 2);
      const diff = result.vsBcbDifferencePctPoints;
      const reference = `média do Banco Central para o rotativo do cartão (${formatPct(avg)} ao mês)`;

      if (diff > 0) {
        highlights.push(`A taxa do documento está ${numberFormatter.format(diff)} pontos percentuais acima da ${reference}.`);
      } else if (diff < 0) {
        highlights.push(`A taxa do documento está ${numberFormatter.format(Math.abs(diff))} pontos percentuais abaixo da ${reference}.`);
      } else {
        highlights.push(`A taxa do documento é igual à ${reference}.`);
      }

      if (diff > 0) {
        const atAverage = round(500 * Math.pow(1 + avg / 100, 6), 2);
        highlights.push(
          `Com a taxa média do Banco Central, a mesma dívida de ${formatBrl(500)} chegaria a cerca de ${formatBrl(atAverage)} em 6 meses — ${formatBrl(round(result.sixMonthDebtOn500Brl - atAverage, 2))} a menos.`,
        );
      }
    }

    if (extracted.docType === "credit_card_or_loan" && result.sixMonthDebtOn500Brl > 1000) {
      highlights.push(
        `No cartão de crédito existe um teto: juros e encargos do rotativo e do parcelamento da fatura não podem passar do valor original da dívida. Para ${formatBrl(500)}, o total não deveria passar de ${formatBrl(1000)} — veja a seção Legislação.`,
      );
    }
  } else if (typeof extracted.monthlyInterestRatePct === "number" && extracted.monthlyInterestRatePct > 0) {
    highlights.push(
      `A taxa lida no documento (${formatPct(extracted.monthlyInterestRatePct)} ao mês) parece fora do normal. Confira no papel se é uma taxa mensal ou anual — ela não entrou nas contas.`,
    );
  }

  if (plausible(extracted.annualFeeBrl, MAX_PLAUSIBLE_AMOUNT_BRL)) {
    highlights.push(
      `Tarifas e anuidade somam ${formatBrl(extracted.annualFeeBrl)} por ano (cerca de ${formatBrl(round(extracted.annualFeeBrl / 12, 2))} por mês).`,
    );
  }

  if (plausible(extracted.penaltyAmountBrl, MAX_PLAUSIBLE_AMOUNT_BRL)) {
    result.worstCasePenaltyBrl = extracted.penaltyAmountBrl;
    highlights.push(
      `No pior cenário, o valor de multa ou cobrança citado no documento é de ${formatBrl(extracted.penaltyAmountBrl)}.`,
    );

    if (plausible(extracted.contractDurationMonths, MAX_PLAUSIBLE_DURATION_MONTHS)) {
      result.monthlyBreakEvenTargetBrl = round(extracted.penaltyAmountBrl / extracted.contractDurationMonths, 2);
      highlights.push(
        `Dividindo ${formatBrl(extracted.penaltyAmountBrl)} pelos ${extracted.contractDurationMonths} meses do contrato, dá ${formatBrl(result.monthlyBreakEvenTargetBrl)} por mês de exposição.`,
      );
    }
  }

  return result;
}

/* ───────────────────────── Attention score ───────────────────────── */

export interface RiskInputs {
  extracted: ExtractedDocument;
  companyCheck: BrasilApiCompany | null;
  bcbBenchmark: BcbBenchmark | null;
  /** Shown to the user as context only. Complaint counts never change the score: they indicate service, not illegality. */
  consumerComplaints: ComplaintStats | null;
}

/** Transparent point-based attention score (0–100). Every triggered rule is listed in `breakdown`. */
export function computeDeterministicRisk({
  extracted,
  companyCheck,
  bcbBenchmark,
}: RiskInputs): DeterministicRiskResult {
  const flags = new Set([
    ...extracted.detectedFlags,
    ...extracted.extractedClauses.map((clause) => clause.flagCode),
  ]);
  const breakdown: RiskFactorBreakdown[] = [];
  const add = (ruleId: RiskRuleId, reasonPtBr: string) => {
    const rule = RUBRIC_BY_ID.get(ruleId);
    if (rule) breakdown.push({ ruleId, labelPtBr: rule.labelPtBr, pointsAdded: rule.points, reasonPtBr });
  };

  if (flags.has("minimum_revenue_penalty_trap")) {
    add("minimum_revenue_penalty_trap", "O documento prevê que, se uma meta de faturamento não for atingida, a diferença sai do seu bolso.");
  }

  if (flags.has("unpaid_extra_chores_clause")) {
    add("unpaid_extra_chores_clause", "Há tarefas extras pedidas sem dizer claramente quanto você vai receber por elas.");
  }

  const duration = plausible(extracted.contractDurationMonths, MAX_PLAUSIBLE_DURATION_MONTHS)
    ? extracted.contractDurationMonths
    : null;
  const longDuration = duration !== null && duration >= LONG_CONTRACT_THRESHOLD_MONTHS;
  if (flags.has("long_exclusivity_lockin") || longDuration) {
    add(
      "long_exclusivity_lockin",
      longDuration
        ? `O contrato dura ${duration} meses (${LONG_CONTRACT_THRESHOLD_MONTHS} meses ou mais).`
        : "O documento prevê exclusividade ou fidelidade por um período longo.",
    );
  }

  if (
    plausible(extracted.penaltyAmountBrl, MAX_PLAUSIBLE_AMOUNT_BRL) &&
    extracted.penaltyAmountBrl >= HIGH_PENALTY_THRESHOLD_BRL
  ) {
    add("high_penalty_exposure", `O valor citado é de ${formatBrl(extracted.penaltyAmountBrl)} (R$ 5.000 ou mais).`);
  }

  const monthlyPct = usableMonthlyRate(extracted);
  if (bcbBenchmark && monthlyPct !== null && monthlyPct > bcbBenchmark.monthlyAvgRatePct) {
    add(
      "interest_above_bcb",
      `Taxa do documento: ${formatPct(monthlyPct)} ao mês. Média do Banco Central: ${formatPct(bcbBenchmark.monthlyAvgRatePct)} ao mês${bcbBenchmark.dataSource === "cached_fallback" ? " (valor de referência em cache)" : ""}.`,
    );
  }

  if (flags.has("hidden_annual_or_admin_fee")) {
    add(
      "hidden_annual_or_admin_fee",
      plausible(extracted.annualFeeBrl, MAX_PLAUSIBLE_AMOUNT_BRL)
        ? `Foram encontradas tarifas que somam ${formatBrl(extracted.annualFeeBrl)} por ano.`
        : "Foram encontradas tarifas ou anuidade em letras pequenas.",
    );
  }

  if (
    flags.has("utility_shutoff_warning") ||
    flags.has("power_diversion_accusation") ||
    flags.has("solar_grid_connection_dispute")
  ) {
    add("home_utility_stability", "O documento fala em corte, irregularidade na medição ou disputa sobre energia solar.");
  }

  if (flags.has("illegal_double_rental_guarantee")) {
    add(
      "illegal_double_rental_guarantee",
      "O contrato parece pedir mais de um tipo de garantia ao mesmo tempo (por exemplo, caução e fiador).",
    );
  }

  if (flags.has("rights_waiver")) {
    add("rights_waiver", "O documento tem um trecho em que você abre mão de direitos.");
  }

  if (flags.has("copyright_or_image_rights_transfer")) {
    add(
      "copyright_or_image_rights_transfer",
      "O documento passa para a outra parte direitos sobre suas obras, gravações, nome ou imagem.",
    );
  }

  if (flags.has("excessive_exit_penalty")) {
    add("excessive_exit_penalty", "O documento cobra multa de quem sair do contrato antes do fim.");
  }

  const lateFee = plausible(extracted.lateFeePct ?? null, 100) ? (extracted.lateFeePct as number) : null;
  // The CDC 2% cap applies to consumer credit and services, not to rent (Lei do Inquilinato): never score it on rentals.
  const capApplies = extracted.docType !== "rental_contract";
  if (capApplies && ((lateFee !== null && lateFee > LATE_FEE_CAP_PCT) || (lateFee === null && flags.has("excessive_late_fee")))) {
    add(
      "excessive_late_fee",
      lateFee !== null
        ? `A multa por atraso é de ${formatPct(lateFee)} (acima de ${LATE_FEE_CAP_PCT}%).`
        : `A multa por atraso parece passar de ${LATE_FEE_CAP_PCT}% da parcela.`,
    );
  }

  if (flags.has("unclear_or_one_sided_terms")) {
    add("one_sided_or_unclear_terms", "Há regras que favorecem só um lado ou um texto confuso.");
  }

  const flaggedClauseCount = extracted.extractedClauses.length;
  if (flaggedClauseCount >= MANY_CLAUSES_THRESHOLD) {
    add("many_problem_clauses", `Foram marcados ${flaggedClauseCount} trechos para revisão.`);
  }

  // An unavailable lookup is a network problem, not a company problem: never score it.
  const companyVerified = companyCheck !== null && companyCheck.dataSource !== "unavailable";

  if (companyVerified && companyCheck.situacaoCadastral.trim().toUpperCase() !== "ATIVA") {
    add("company_not_active", `Situação encontrada na Receita Federal: ${companyCheck.situacaoCadastral}.`);
  }

  if (
    companyVerified &&
    companyCheck.companyAgeMonths !== null &&
    companyCheck.companyAgeMonths < YOUNG_COMPANY_THRESHOLD_MONTHS
  ) {
    const months = companyCheck.companyAgeMonths;
    add(
      "company_younger_than_6_months",
      months === 0
        ? "A empresa foi aberta há menos de 1 mês."
        : `A empresa foi aberta há ${months} ${months === 1 ? "mês" : "meses"}.`,
    );
  }

  const rawScore = breakdown.reduce((total, item) => total + item.pointsAdded, 0);
  const score = Math.max(0, Math.min(100, rawScore));
  const level = scoreToLevel(score);

  return { score, level, labelPtBr: RISK_LEVEL_LABELS[level], breakdown };
}
