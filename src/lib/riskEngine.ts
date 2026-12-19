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
/** 10% a.m. ≈ 214% a.a.: far above any common consumer credit line, including the card rotativo average. */
export const EXTREME_MONTHLY_RATE_PCT = 10;
/** 4% a.m. ≈ 60% a.a.: already expensive for store credit, personal loans and payment plans. */
export const HIGH_MONTHLY_RATE_PCT = 4;

export type RiskRuleId =
  | "minimum_revenue_penalty_trap"
  | "unpaid_extra_chores_clause"
  | "long_exclusivity_lockin"
  | "high_penalty_exposure"
  | "interest_above_bcb"
  | "extreme_interest_rate"
  | "high_interest_rate"
  | "hidden_annual_or_admin_fee"
  | "utility_shutoff_threat"
  | "meter_irregularity_charge"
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
  labelEn: string;
  points: number;
  /** Plain description of when the rule triggers, for the "Como calculamos isso?" screen. */
  triggerPtBr: string;
  triggerEn: string;
}

/** The complete, public scoring rubric (SPEC §5.B). Order = display order. */
export const RISK_RUBRIC: readonly RiskRubricRule[] = [
  {
    ruleId: "minimum_revenue_penalty_trap",
    labelPtBr: "Cláusula de meta financeira com cobrança de diferença do bolso",
    labelEn: "Revenue target where you pay the shortfall out of pocket",
    points: 35,
    triggerPtBr: "O documento cobra de você a diferença quando uma meta de faturamento não é atingida.",
    triggerEn: "The document makes you pay the difference when a revenue target is not reached.",
  },
  {
    ruleId: "unpaid_extra_chores_clause",
    labelPtBr: "Exigência de tarefas fora do escopo combinado sem remuneração clara",
    labelEn: "Extra duties outside the agreed work with no clear pay",
    points: 20,
    triggerPtBr: "O documento pede tarefas extras sem dizer quanto você recebe por elas.",
    triggerEn: "The document asks for extra tasks without saying how much you get paid for them.",
  },
  {
    ruleId: "long_exclusivity_lockin",
    labelPtBr: "Prazo longo de fidelidade ou exclusividade",
    labelEn: "Long loyalty or exclusivity period",
    points: 15,
    triggerPtBr: `Há exclusividade/fidelidade longa ou o contrato dura ${LONG_CONTRACT_THRESHOLD_MONTHS} meses ou mais.`,
    triggerEn: `There is a long exclusivity/loyalty period or the contract lasts ${LONG_CONTRACT_THRESHOLD_MONTHS} months or more.`,
  },
  {
    ruleId: "high_penalty_exposure",
    labelPtBr: "Multa ou exposição financeira elevada",
    labelEn: "High fine or financial exposure",
    points: 15,
    triggerPtBr: "A multa ou cobrança citada é de R$ 5.000 ou mais.",
    triggerEn: "The fine or charge mentioned is R$ 5,000 or more.",
  },
  {
    ruleId: "extreme_interest_rate",
    labelPtBr: `Juros muito altos (${EXTREME_MONTHLY_RATE_PCT}% ao mês ou mais)`,
    labelEn: `Very high interest (${EXTREME_MONTHLY_RATE_PCT}% a month or more)`,
    points: 40,
    triggerPtBr: `Os juros são de ${EXTREME_MONTHLY_RATE_PCT}% ao mês ou mais — mais de 200% ao ano. Uma dívida assim pode dobrar em poucos meses.`,
    triggerEn: `Interest is ${EXTREME_MONTHLY_RATE_PCT}% a month or more — over 200% a year. A debt like this can double in a few months.`,
  },
  {
    ruleId: "high_interest_rate",
    labelPtBr: `Juros altos (${HIGH_MONTHLY_RATE_PCT}% ao mês ou mais)`,
    labelEn: `High interest (${HIGH_MONTHLY_RATE_PCT}% a month or more)`,
    points: 15,
    triggerPtBr: `Os juros ficam entre ${HIGH_MONTHLY_RATE_PCT}% e ${EXTREME_MONTHLY_RATE_PCT}% ao mês — mais de 60% ao ano.`,
    triggerEn: `Interest is between ${HIGH_MONTHLY_RATE_PCT}% and ${EXTREME_MONTHLY_RATE_PCT}% a month — over 60% a year.`,
  },
  {
    ruleId: "interest_above_bcb",
    labelPtBr: "Juros mensais acima da média do Banco Central",
    labelEn: "Monthly interest above the Central Bank average",
    points: 25,
    triggerPtBr: "Os juros por mês do documento são maiores que a média do Banco Central para o rotativo do cartão.",
    triggerEn: "The document's monthly interest is higher than the Central Bank average for credit-card revolving debt.",
  },
  {
    ruleId: "hidden_annual_or_admin_fee",
    labelPtBr: "Tarifas ou anuidade nas letras miúdas",
    labelEn: "Fees or annual charges in the fine print",
    points: 15,
    triggerPtBr: "Há tarifas ou anuidade escondidas em letras pequenas.",
    triggerEn: "There are fees or an annual charge hidden in small print.",
  },
  {
    ruleId: "utility_shutoff_threat",
    labelPtBr: "Ameaça de corte de luz ou água",
    labelEn: "Threat to cut off electricity or water",
    points: 40,
    triggerPtBr: "O documento avisa que a energia ou a água da casa pode ser cortada.",
    triggerEn: "The document warns that the home's electricity or water may be cut off.",
  },
  {
    ruleId: "meter_irregularity_charge",
    labelPtBr: "Acusação de irregularidade no medidor ou cobrança retroativa",
    labelEn: "Meter tampering accusation or backdated charge",
    points: 40,
    triggerPtBr: "A distribuidora acusa irregularidade no medidor (TOI) ou cobra consumo de meses passados.",
    triggerEn: "The utility alleges meter tampering (TOI) or charges for consumption from past months.",
  },
  {
    ruleId: "home_utility_stability",
    labelPtBr: "Disputa sobre energia solar ou conexão à rede",
    labelEn: "Dispute over home solar power or grid connection",
    points: 25,
    triggerPtBr: "O documento fala em disputa sobre energia solar, créditos de energia ou ligação na rede.",
    triggerEn: "The document mentions a dispute over solar power, energy credits or grid connection.",
  },
  {
    ruleId: "illegal_double_rental_guarantee",
    labelPtBr: "Possível exigência duplicada de garantia de aluguel",
    labelEn: "Possible double rental guarantee",
    points: 30,
    triggerPtBr: "O aluguel parece pedir mais de uma garantia ao mesmo tempo (ex.: caução e fiador).",
    triggerEn: "The rental seems to require more than one guarantee at once (e.g. deposit and guarantor).",
  },
  {
    ruleId: "rights_waiver",
    labelPtBr: "Cláusula em que você abre mão de direitos",
    labelEn: "Clause where you give up your rights",
    points: 30,
    triggerPtBr: "O documento diz que você renuncia a direitos, como reclamar, cancelar ou pedir indenização.",
    triggerEn: "The document says you give up rights, such as complaining, cancelling or claiming compensation.",
  },
  {
    ruleId: "copyright_or_image_rights_transfer",
    labelPtBr: "Entrega de direitos autorais, de gravações ou de imagem",
    labelEn: "Handing over copyright, recordings or image rights",
    points: 25,
    triggerPtBr: "O documento passa para a outra parte os direitos sobre suas obras, gravações, nome ou imagem.",
    triggerEn: "The document transfers rights over your work, recordings, name or image to the other side.",
  },
  {
    ruleId: "excessive_exit_penalty",
    labelPtBr: "Multa para sair do contrato antes do fim",
    labelEn: "Fine for leaving the contract early",
    points: 20,
    triggerPtBr: "O documento cobra multa ou pagamento de quem cancelar ou sair antes do prazo.",
    triggerEn: "The document charges a fine or payment if you cancel or leave before the end date.",
  },
  {
    ruleId: "excessive_late_fee",
    labelPtBr: "Multa por atraso acima de 2%",
    labelEn: "Late-payment fine above 2%",
    points: 15,
    triggerPtBr: "A multa por atraso é maior que 2% da parcela, o limite do Código de Defesa do Consumidor para compras a prazo e crédito.",
    triggerEn: "The late fine is above 2% of the installment, the Consumer Protection Code limit for credit and installment purchases.",
  },
  {
    ruleId: "one_sided_or_unclear_terms",
    labelPtBr: "Regras confusas ou que dão poder só para um lado",
    labelEn: "Confusing or one-sided rules",
    points: 15,
    triggerPtBr: "Há regras que só um lado pode mudar ou cancelar quando quiser, ou um texto confuso ou contraditório.",
    triggerEn: "Only one side can change or cancel the rules at will, or the text is confusing or contradictory.",
  },
  {
    ruleId: "company_not_active",
    labelPtBr: "Situação cadastral da empresa na Receita Federal não está ATIVA",
    labelEn: "Company is not ACTIVE in the Federal Revenue registry",
    points: 30,
    triggerPtBr: "A consulta à Receita Federal mostra situação diferente de ATIVA.",
    triggerEn: "The Federal Revenue lookup shows a status other than ACTIVE.",
  },
  {
    ruleId: "company_younger_than_6_months",
    labelPtBr: "Empresa aberta há menos de 6 meses",
    labelEn: "Company opened less than 6 months ago",
    points: 15,
    triggerPtBr: "A Receita Federal mostra que a empresa foi aberta há menos de 6 meses.",
    triggerEn: "The Federal Revenue shows the company was opened less than 6 months ago.",
  },
  {
    ruleId: "many_problem_clauses",
    labelPtBr: `Muitos trechos que merecem atenção (${MANY_CLAUSES_THRESHOLD} ou mais)`,
    labelEn: `Many passages worth reviewing (${MANY_CLAUSES_THRESHOLD} or more)`,
    points: 10,
    triggerPtBr: `O documento tem ${MANY_CLAUSES_THRESHOLD} ou mais trechos marcados para revisão.`,
    triggerEn: `The document has ${MANY_CLAUSES_THRESHOLD} or more passages flagged for review.`,
  },
];

export const RISK_LEVEL_LABELS_EN: Record<DeterministicRiskResult["level"], string> = {
  low: "Low attention — Read calmly before deciding",
  moderate: "Moderate attention — Some points are worth reviewing",
  high: "High attention — Worth reviewing with a professional before signing",
};

const RUBRIC_BY_ID = new Map(RISK_RUBRIC.map((rule) => [rule.ruleId, rule]));

export const RISK_LEVEL_LABELS: Record<DeterministicRiskResult["level"], string> = {
  low: "Atenção baixa — Leia com calma antes de decidir",
  moderate: "Atenção moderada — Alguns pontos valem revisão",
  high: "Atenção alta — Vale revisar com um profissional antes de assinar",
};

/* ───────────────────────── Formatting & guards ───────────────────────── */

const brlFormatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const numberFormatter = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const enNumberFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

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

/** The rotativo/parcelamento cap (Lei 14.690/2023) covers credit cards only, not personal loans or store installment plans. */
function looksLikeNonCardCredit(extracted: ExtractedDocument): boolean {
  const title = extracted.documentTitle ?? "";
  if (/cart[aã]o|rotativo|fatura/i.test(title)) return false;
  return /empr[eé]stimo|financiamento|cr[eé]dito pessoal|credi[aá]rio|c[eé]dula de cr[eé]dito|carn[eê]|consórcio/i.test(title);
}

/** Pure financial math over extracted numbers, with plain pt-BR (and English) highlights. */
export function computeFinancialImpact(
  extracted: ExtractedDocument,
  bcbBenchmark: BcbBenchmark | null,
): FinancialImpactMath {
  const result: FinancialImpactMath = { plainMathHighlights: [], plainMathHighlightsEn: [] };
  const say = (pt: string, en: string) => {
    result.plainMathHighlights.push(pt);
    result.plainMathHighlightsEn?.push(en);
  };
  const enPct = (value: number) => `${enNumberFormatter.format(value)}%`;

  const monthlyPct = usableMonthlyRate(extracted);
  if (monthlyPct !== null) {
    const r = monthlyPct / 100;
    result.annualEffectiveRatePct = round((Math.pow(1 + r, 12) - 1) * 100, 1);
    result.sixMonthDebtOn500Brl = round(500 * Math.pow(1 + r, 6), 2);

    say(
      `Juros de ${formatPct(monthlyPct)} ao mês viram cerca de ${formatPct(result.annualEffectiveRatePct)} ao ano, porque os juros são cobrados sobre os juros (juros compostos).`,
      `Interest of ${enPct(monthlyPct)} a month adds up to about ${enPct(result.annualEffectiveRatePct)} a year, because interest is charged on top of interest (compound interest).`,
    );
    say(
      `Uma dívida de ${formatBrl(500)} parada por 6 meses com essa taxa vira cerca de ${formatBrl(result.sixMonthDebtOn500Brl)}.`,
      `A ${formatBrl(500)} debt left unpaid for 6 months at this rate grows to about ${formatBrl(result.sixMonthDebtOn500Brl)}.`,
    );

    if (bcbBenchmark) {
      const avg = bcbBenchmark.monthlyAvgRatePct;
      result.vsBcbDifferencePctPoints = round(monthlyPct - avg, 2);
      const diff = result.vsBcbDifferencePctPoints;
      const reference = `média do Banco Central para o rotativo do cartão (${formatPct(avg)} ao mês)`;
      const referenceEn = `Central Bank average for credit-card revolving debt (${enPct(avg)} a month)`;

      if (diff > 0) {
        say(
          `A taxa do documento está ${numberFormatter.format(diff)} pontos percentuais acima da ${reference}.`,
          `The document's rate is ${enNumberFormatter.format(diff)} percentage points above the ${referenceEn}.`,
        );
      } else if (diff < 0) {
        say(
          `A taxa do documento está ${numberFormatter.format(Math.abs(diff))} pontos percentuais abaixo da ${reference}.`,
          `The document's rate is ${enNumberFormatter.format(Math.abs(diff))} percentage points below the ${referenceEn}.`,
        );
      } else {
        say(`A taxa do documento é igual à ${reference}.`, `The document's rate equals the ${referenceEn}.`);
      }

      if (diff > 0) {
        const atAverage = round(500 * Math.pow(1 + avg / 100, 6), 2);
        const saved = formatBrl(round(result.sixMonthDebtOn500Brl - atAverage, 2));
        say(
          `Com a taxa média do Banco Central, a mesma dívida de ${formatBrl(500)} chegaria a cerca de ${formatBrl(atAverage)} em 6 meses — ${saved} a menos.`,
          `At the Central Bank average rate, the same ${formatBrl(500)} debt would reach about ${formatBrl(atAverage)} in 6 months — ${saved} less.`,
        );
      }
    }

    if (extracted.docType === "credit_card_or_loan" && result.sixMonthDebtOn500Brl > 1000 && !looksLikeNonCardCredit(extracted)) {
      say(
        `No cartão de crédito existe um teto: juros e encargos do rotativo e do parcelamento da fatura não podem passar do valor original da dívida. Para ${formatBrl(500)}, o total não deveria passar de ${formatBrl(1000)} — veja a seção Legislação.`,
        `Credit cards have a cap: interest and charges on revolving debt and bill installments cannot exceed the original debt. For ${formatBrl(500)}, the total should not go past ${formatBrl(1000)} — see the Legislation section.`,
      );
    }
  } else if (typeof extracted.monthlyInterestRatePct === "number" && extracted.monthlyInterestRatePct > 0) {
    say(
      `A taxa lida no documento (${formatPct(extracted.monthlyInterestRatePct)} ao mês) parece fora do normal. Confira no papel se é uma taxa mensal ou anual — ela não entrou nas contas.`,
      `The rate read from the document (${enPct(extracted.monthlyInterestRatePct)} a month) looks unusual. Check on the paper whether it is monthly or yearly — it was left out of the math.`,
    );
  }

  if (plausible(extracted.annualFeeBrl, MAX_PLAUSIBLE_AMOUNT_BRL)) {
    const monthly = formatBrl(round(extracted.annualFeeBrl / 12, 2));
    say(
      `Tarifas e anuidade somam ${formatBrl(extracted.annualFeeBrl)} por ano (cerca de ${monthly} por mês).`,
      `Fees and annual charges add up to ${formatBrl(extracted.annualFeeBrl)} a year (about ${monthly} a month).`,
    );
  }

  if (plausible(extracted.penaltyAmountBrl, MAX_PLAUSIBLE_AMOUNT_BRL)) {
    result.worstCasePenaltyBrl = extracted.penaltyAmountBrl;
    say(
      `No pior cenário, o valor de multa ou cobrança citado no documento é de ${formatBrl(extracted.penaltyAmountBrl)}.`,
      `In the worst case, the fine or charge mentioned in the document is ${formatBrl(extracted.penaltyAmountBrl)}.`,
    );

    if (plausible(extracted.contractDurationMonths, MAX_PLAUSIBLE_DURATION_MONTHS)) {
      result.monthlyBreakEvenTargetBrl = round(extracted.penaltyAmountBrl / extracted.contractDurationMonths, 2);
      say(
        `Dividindo ${formatBrl(extracted.penaltyAmountBrl)} pelos ${extracted.contractDurationMonths} meses do contrato, dá ${formatBrl(result.monthlyBreakEvenTargetBrl)} por mês de exposição.`,
        `Spread over the contract's ${extracted.contractDurationMonths} months, ${formatBrl(extracted.penaltyAmountBrl)} means ${formatBrl(result.monthlyBreakEvenTargetBrl)} of exposure per month.`,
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
  const add = (ruleId: RiskRuleId, reasonPtBr: string, reasonEn: string) => {
    const rule = RUBRIC_BY_ID.get(ruleId);
    if (rule) {
      breakdown.push({ ruleId, labelPtBr: rule.labelPtBr, labelEn: rule.labelEn, pointsAdded: rule.points, reasonPtBr, reasonEn });
    }
  };
  const enNumber = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

  if (flags.has("minimum_revenue_penalty_trap")) {
    add(
      "minimum_revenue_penalty_trap",
      "O documento prevê que, se uma meta de faturamento não for atingida, a diferença sai do seu bolso.",
      "If a revenue target is not reached, the document makes the difference come out of your pocket.",
    );
  }

  if (flags.has("unpaid_extra_chores_clause")) {
    add(
      "unpaid_extra_chores_clause",
      "Há tarefas extras pedidas sem dizer claramente quanto você vai receber por elas.",
      "Extra tasks are required without clearly saying how much you will be paid for them.",
    );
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
      longDuration
        ? `The contract lasts ${duration} months (${LONG_CONTRACT_THRESHOLD_MONTHS} months or more).`
        : "The document sets exclusivity or loyalty for a long period.",
    );
  }

  if (
    plausible(extracted.penaltyAmountBrl, MAX_PLAUSIBLE_AMOUNT_BRL) &&
    extracted.penaltyAmountBrl >= HIGH_PENALTY_THRESHOLD_BRL
  ) {
    add(
      "high_penalty_exposure",
      `O valor citado é de ${formatBrl(extracted.penaltyAmountBrl)} (R$ 5.000 ou mais).`,
      `The amount mentioned is ${formatBrl(extracted.penaltyAmountBrl)} (R$ 5,000 or more).`,
    );
  }

  const monthlyPct = usableMonthlyRate(extracted);
  if (monthlyPct !== null) {
    const annualPct = round((Math.pow(1 + monthlyPct / 100, 12) - 1) * 100, 0);
    if (monthlyPct >= EXTREME_MONTHLY_RATE_PCT) {
      add(
        "extreme_interest_rate",
        `Juros de ${formatPct(monthlyPct)} ao mês viram cerca de ${formatPct(annualPct)} ao ano.`,
        `Interest of ${enNumber.format(monthlyPct)}% a month becomes about ${enNumber.format(annualPct)}% a year.`,
      );
    } else if (monthlyPct >= HIGH_MONTHLY_RATE_PCT) {
      add(
        "high_interest_rate",
        `Juros de ${formatPct(monthlyPct)} ao mês viram cerca de ${formatPct(annualPct)} ao ano.`,
        `Interest of ${enNumber.format(monthlyPct)}% a month becomes about ${enNumber.format(annualPct)}% a year.`,
      );
    }
  }

  if (bcbBenchmark && monthlyPct !== null && monthlyPct > bcbBenchmark.monthlyAvgRatePct) {
    const cached = bcbBenchmark.dataSource === "cached_fallback";
    add(
      "interest_above_bcb",
      `Taxa do documento: ${formatPct(monthlyPct)} ao mês. Média do Banco Central: ${formatPct(bcbBenchmark.monthlyAvgRatePct)} ao mês${cached ? " (valor de referência em cache)" : ""}.`,
      `Document rate: ${enNumber.format(monthlyPct)}% a month. Central Bank average: ${enNumber.format(bcbBenchmark.monthlyAvgRatePct)}% a month${cached ? " (cached reference value)" : ""}.`,
    );
  }

  if (flags.has("hidden_annual_or_admin_fee")) {
    const fee = plausible(extracted.annualFeeBrl, MAX_PLAUSIBLE_AMOUNT_BRL) ? extracted.annualFeeBrl : null;
    add(
      "hidden_annual_or_admin_fee",
      fee !== null
        ? `Foram encontradas tarifas que somam ${formatBrl(fee)} por ano.`
        : "Foram encontradas tarifas ou anuidade em letras pequenas.",
      fee !== null ? `Fees adding up to ${formatBrl(fee)} a year were found.` : "Fees or an annual charge were found in small print.",
    );
  }

  if (flags.has("utility_shutoff_warning")) {
    add(
      "utility_shutoff_threat",
      "O documento avisa que a luz ou a água da casa pode ser cortada.",
      "The document warns that the home's electricity or water may be cut off.",
    );
  }

  if (flags.has("power_diversion_accusation")) {
    add(
      "meter_irregularity_charge",
      plausible(extracted.penaltyAmountBrl, MAX_PLAUSIBLE_AMOUNT_BRL)
        ? `A distribuidora acusa irregularidade ou cobra consumo passado: ${formatBrl(extracted.penaltyAmountBrl)}.`
        : "A distribuidora acusa irregularidade no medidor ou cobra consumo passado.",
      plausible(extracted.penaltyAmountBrl, MAX_PLAUSIBLE_AMOUNT_BRL)
        ? `The utility alleges an irregularity or charges past consumption: ${formatBrl(extracted.penaltyAmountBrl)}.`
        : "The utility alleges a meter irregularity or charges for past consumption.",
    );
  }

  if (flags.has("solar_grid_connection_dispute")) {
    add(
      "home_utility_stability",
      "O documento fala em disputa sobre energia solar ou ligação na rede.",
      "The document mentions a dispute over solar power or grid connection.",
    );
  }

  if (flags.has("illegal_double_rental_guarantee")) {
    add(
      "illegal_double_rental_guarantee",
      "O contrato parece pedir mais de um tipo de garantia ao mesmo tempo (por exemplo, caução e fiador).",
      "The contract seems to require more than one type of guarantee at once (for example, a deposit and a guarantor).",
    );
  }

  if (flags.has("rights_waiver")) {
    add("rights_waiver", "O documento tem um trecho em que você abre mão de direitos.", "The document has a passage where you give up rights.");
  }

  if (flags.has("copyright_or_image_rights_transfer")) {
    add(
      "copyright_or_image_rights_transfer",
      "O documento passa para a outra parte direitos sobre suas obras, gravações, nome ou imagem.",
      "The document transfers rights over your work, recordings, name or image to the other side.",
    );
  }

  if (flags.has("excessive_exit_penalty")) {
    add(
      "excessive_exit_penalty",
      "O documento cobra multa de quem sair do contrato antes do fim.",
      "The document charges a fine if you leave the contract before the end.",
    );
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
      lateFee !== null
        ? `The late fine is ${enNumber.format(lateFee)}% (above ${LATE_FEE_CAP_PCT}%).`
        : `The late fine seems to exceed ${LATE_FEE_CAP_PCT}% of the installment.`,
    );
  }

  if (flags.has("unclear_or_one_sided_terms")) {
    add(
      "one_sided_or_unclear_terms",
      "Há regras que favorecem só um lado ou um texto confuso.",
      "Some rules favor only one side, or the text is confusing.",
    );
  }

  const flaggedClauseCount = extracted.extractedClauses.length;
  if (flaggedClauseCount >= MANY_CLAUSES_THRESHOLD) {
    add(
      "many_problem_clauses",
      `Foram marcados ${flaggedClauseCount} trechos para revisão.`,
      `${flaggedClauseCount} passages were flagged for review.`,
    );
  }

  // An unavailable lookup is a network problem, not a company problem: never score it.
  const companyVerified = companyCheck !== null && companyCheck.dataSource !== "unavailable";

  if (companyVerified && companyCheck.situacaoCadastral.trim().toUpperCase() !== "ATIVA") {
    add(
      "company_not_active",
      `Situação encontrada na Receita Federal: ${companyCheck.situacaoCadastral}.`,
      `Status found at the Federal Revenue: ${companyCheck.situacaoCadastral}.`,
    );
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
      months === 0 ? "The company was opened less than 1 month ago." : `The company was opened ${months} month${months === 1 ? "" : "s"} ago.`,
    );
  }

  const rawScore = breakdown.reduce((total, item) => total + item.pointsAdded, 0);
  const score = Math.max(0, Math.min(100, rawScore));
  const level = scoreToLevel(score);

  return { score, level, labelPtBr: RISK_LEVEL_LABELS[level], breakdown };
}
