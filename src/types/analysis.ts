/* ═══════════════════════════════════════════════════════════════════════
 * Lê AÍ — shared data contracts (frontend + backend).
 * The interfaces in the first section are the exact SPEC §4 contract.
 * ═══════════════════════════════════════════════════════════════════════ */

export type DocumentType =
  | "music_or_service_contract"
  | "credit_card_or_loan"
  | "electricity_or_water_bill"
  | "utility_shutoff_notice"
  | "rental_contract"
  | "other";

export type FlagCode =
  | "minimum_revenue_penalty_trap"
  | "unpaid_extra_chores_clause"
  | "long_exclusivity_lockin"
  | "high_credit_interest"
  | "hidden_annual_or_admin_fee"
  | "solar_grid_connection_dispute"
  | "power_diversion_accusation"
  | "utility_shutoff_warning"
  | "illegal_double_rental_guarantee"
  | "unclear_or_one_sided_terms"
  | "rights_waiver"
  | "copyright_or_image_rights_transfer"
  | "excessive_exit_penalty"
  | "excessive_late_fee";

export type SourceCategory = "legislation" | "official_guidance" | "consumer_complaints";

export interface ExtractedClause {
  clauseLabel: string;          // e.g., "Cláusula 7ª" or "Quadro de Juros"
  originalQuote: string;        // Exact verbatim snippet from document
  flagCode: FlagCode;
  financialValueBrl?: number | null;
}

export interface ExtractedDocument {
  docType: DocumentType;
  documentTitle: string;        // Short descriptive title in pt-BR
  cnpj: string | null;          // 14 digits only, stripped of punctuation, or null
  companyName: string | null;
  monthlyInterestRatePct: number | null;
  annualFeeBrl: number | null;
  penaltyAmountBrl: number | null;
  contractDurationMonths: number | null;
  /** Late-payment fine (multa moratória) as a percent of the installment, e.g. 20 for "multa de 20%". */
  lateFeePct?: number | null;
  detectedFlags: FlagCode[];
  extractedClauses: ExtractedClause[];
  ocrConfidenceNote?: string;
}

export interface BrasilApiCompany {
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string | null;
  situacaoCadastral: string;    // e.g., "ATIVA", "BAIXADA", "INAPTA"
  dataInicioAtividade: string;  // YYYY-MM-DD
  companyAgeMonths: number | null;
  cnaePrincipal: string;
  capitalSocialBrl: number;
  uf: string;
  municipio: string;
  dataSource: "live_brasilapi" | "cached_fallback" | "unavailable";
  fetchedAt: string;
}

export interface BcbBenchmark {
  seriesCode: string;           // "25477" (Cartão de crédito rotativo PF - taxa mensal)
  monthlyAvgRatePct: number;
  referenceDate: string;
  dataSource: "live_bcb_sgs" | "cached_fallback";
}

/**
 * Where a company's complaint figures come from. Both are official, unaltered extracts:
 * - "bcb_ranking": Banco Central complaint ranking (banks, card issuers, payment institutions)
 * - "procon_sindec": Senacon's Sindec "Ranking Geral de Fornecedores" (demands registered at Procons)
 */
export type ComplaintSourceKind = "bcb_ranking" | "procon_sindec";

export interface ComplaintStats {
  companyMatched: string;
  sourceKind: ComplaintSourceKind;
  sourceName: string;
  sourceUrl: string;
  snapshotPeriod: string;
  /** BCB: complaints answered in the quarter. Sindec: demands registered at Procons in the year. */
  totalComplaints: number;
  /** Banco Central only (null for Sindec). */
  validComplaints: number | null;                  // "reclamações procedentes"
  complaintIndexPerMillionClients: number | null;  // BCB publishes it only for some institutions
  totalClients: number | null;
  /** Sindec only (null for Banco Central): position among the 50 companies with most demands. */
  nationalRank: number | null;
  legalDisclaimer: string;      // Mandatory note: complaints do not prove illegality
}

export interface VerifiedSourceItem {
  id: string;
  category: SourceCategory;     // Strictly "legislation" | "official_guidance"
  citation: string;             // e.g., "CDC (Lei 8.078/1990), Art. 51, IV"
  title: string;
  summaryPtBr: string;
  officialUrl: string;
  lastVerified: string;
  /** "official_text": checked against the official text. "secondary_copy": official site was unreachable, checked against a copy. */
  verification?: SourceVerification;
}

export type SourceVerification = "official_text" | "secondary_copy";

export interface FinancialImpactMath {
  annualEffectiveRatePct?: number;          // Compound CET from monthly rate
  vsBcbDifferencePctPoints?: number;        // Document monthly rate - BCB average
  sixMonthDebtOn500Brl?: number;            // Concrete example: R$ 500 unpaid for 6 months
  worstCasePenaltyBrl?: number;             // e.g., R$ 20.000
  monthlyBreakEvenTargetBrl?: number;       // e.g., penalty / contractDurationMonths
  plainMathHighlights: string[];            // Deterministic pt-BR bullet strings
  plainMathHighlightsEn?: string[];         // Same bullets in English, same order
}

export interface RiskFactorBreakdown {
  ruleId: string;
  labelPtBr: string;
  labelEn?: string;
  pointsAdded: number;
  reasonPtBr: string;
  reasonEn?: string;
}

export interface DeterministicRiskResult {
  score: number;                            // 0 to 100
  level: "low" | "moderate" | "high";
  labelPtBr: string;                        // NEVER "Ilegal" — e.g., "Atenção alta — Vale revisar antes de assinar"
  breakdown: RiskFactorBreakdown[];
}

export interface GlossaryItem {
  term: string;
  simpleExplanation: string;
}

export interface PlainClauseExplanation {
  clauseLabel: string;
  originalQuote: string;
  statusBadge: "Vale revisar com atenção" | "Ponto de atenção";
  plainPortuguese: string;                  // Jargon-free, 6th-grade reading level, concrete real-world impact
  whyItMattersForHomeOrBudget: string;
  relatedSourceCitations: string[];
  glossary: GlossaryItem[];
}

export interface ActionStep {
  title: string;
  description: string;
  institutionName?: string;
  phone?: string;
  url?: string;
}

export interface AnalysisResponse {
  analysisId: string;
  processedAt: string;
  ephemeralNotice: string;
  extracted: ExtractedDocument;
  companyCheck: BrasilApiCompany | null;
  bcbBenchmark: BcbBenchmark | null;
  financialMath: FinancialImpactMath;
  risk: DeterministicRiskResult;
  sources: {
    legislation: VerifiedSourceItem[];
    officialGuidance: VerifiedSourceItem[];
    consumerComplaints: ComplaintStats | null;
  };
  plainSummary: {
    headline: string;
    overviewPtBr: string;
    spokenScriptPtBr: string;               // Natural, clear script optimized for Web Speech API pt-BR playback
    clauses: PlainClauseExplanation[];
    globalGlossary: GlossaryItem[];
    nextSteps: ActionStep[];
    copyableCaseSummaryPtBr: string;        // Pre-filled summary user can copy for Procon / Defensoria Pública
    professionalReferralNotice: string;
  };
}

/* ═══════════════════════════════════════════════════════════════════════
 * API envelope (wraps the exact AnalysisResponse contract above)
 * ═══════════════════════════════════════════════════════════════════════ */

export type PlainSummary = AnalysisResponse["plainSummary"];

/** The only data Pass 2 is allowed to see: the verified output of the deterministic middle step. */
export type VerifiedAnalysisData = Pick<
  AnalysisResponse,
  "extracted" | "companyCheck" | "bcbBenchmark" | "financialMath" | "risk" | "sources"
>;

export interface PipelineMeta {
  /** "ai": user photo read by Gemini. "demo": built-in sample. "mock": AI disabled, sample shown instead of the photo. */
  mode: "ai" | "demo" | "mock";
  extraction: "gemini_vision" | "gemini_text" | "demo_reference";
  orientation: "gemini" | "deterministic";
  demoSampleId: string | null;
  /** Pass 2 fields replaced by verified standard text because the AI output failed a guardrail. */
  aiAdjustedFields: string[];
  /** Honest pt-BR status messages for the UI (demo mode, fallbacks, etc.). */
  noticesPtBr: string[];
  /** The same notices in English, same order. */
  noticesEn?: string[];
  /** Whose Gemini key paid for this analysis: the signed-in user's own key or the shared server key. */
  keySource?: "user" | "server";
}

export interface AnalyzeDocumentResponse extends AnalysisResponse {
  meta: PipelineMeta;
}

export type AnalyzeErrorCode =
  | "sign_in_required"
  | "user_key_required"
  | "invalid_request"
  | "missing_image"
  | "unsupported_media_type"
  | "file_too_large"
  | "unknown_demo_sample"
  | "rate_limited"
  | "ai_quota_exceeded"
  | "ai_timeout"
  | "ai_unreadable_document"
  | "user_key_quota_exceeded"
  | "user_key_invalid"
  | "internal_error";

export interface AnalyzeDocumentError {
  error: { code: AnalyzeErrorCode; messagePtBr: string };
}

/** Upload limit enforced by the API (SPEC §6.1). Client-side compression targets far less (<350 KB). */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export const ACCEPTED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
] as const;

/* ═══════════════════════════════════════════════════════════════════════
 * Enumerations, runtime guards and pt-BR labels
 * ═══════════════════════════════════════════════════════════════════════ */

export const DOCUMENT_TYPES = [
  "music_or_service_contract",
  "credit_card_or_loan",
  "electricity_or_water_bill",
  "utility_shutoff_notice",
  "rental_contract",
  "other",
] as const satisfies readonly DocumentType[];

export const FLAG_CODES = [
  "minimum_revenue_penalty_trap",
  "unpaid_extra_chores_clause",
  "long_exclusivity_lockin",
  "high_credit_interest",
  "hidden_annual_or_admin_fee",
  "solar_grid_connection_dispute",
  "power_diversion_accusation",
  "utility_shutoff_warning",
  "illegal_double_rental_guarantee",
  "unclear_or_one_sided_terms",
  "rights_waiver",
  "copyright_or_image_rights_transfer",
  "excessive_exit_penalty",
  "excessive_late_fee",
] as const satisfies readonly FlagCode[];

export const RISK_LEVELS = ["low", "moderate", "high"] as const satisfies readonly DeterministicRiskResult["level"][];

export const STATUS_BADGES = [
  "Vale revisar com atenção",
  "Ponto de atenção",
] as const satisfies readonly PlainClauseExplanation["statusBadge"][];

export function isDocumentType(value: unknown): value is DocumentType {
  return typeof value === "string" && (DOCUMENT_TYPES as readonly string[]).includes(value);
}

export function isFlagCode(value: unknown): value is FlagCode {
  return typeof value === "string" && (FLAG_CODES as readonly string[]).includes(value);
}

export const DOC_TYPE_LABELS_PTBR: Record<DocumentType, string> = {
  music_or_service_contract: "Contrato de serviço ou agenciamento",
  credit_card_or_loan: "Cartão de crédito ou empréstimo",
  electricity_or_water_bill: "Conta de luz ou água",
  utility_shutoff_notice: "Aviso de corte ou notificação de serviço essencial",
  rental_contract: "Contrato de aluguel",
  other: "Outro documento",
};

/** Short, non-verdict pt-BR names for each flag (never "ilegal" / "nula"). */
export const FLAG_LABELS_PTBR: Record<FlagCode, string> = {
  minimum_revenue_penalty_trap: "Meta financeira com cobrança da diferença",
  unpaid_extra_chores_clause: "Tarefas extras sem pagamento claro",
  long_exclusivity_lockin: "Prazo longo de exclusividade ou fidelidade",
  high_credit_interest: "Juros altos no crédito",
  hidden_annual_or_admin_fee: "Tarifas ou anuidade nas letras miúdas",
  solar_grid_connection_dispute: "Disputa sobre ligação de energia solar",
  power_diversion_accusation: "Acusação de irregularidade no medidor",
  utility_shutoff_warning: "Aviso de corte de serviço essencial",
  illegal_double_rental_guarantee: "Mais de uma garantia no aluguel",
  unclear_or_one_sided_terms: "Termos confusos ou que favorecem só um lado",
  rights_waiver: "Abrir mão de direitos",
  copyright_or_image_rights_transfer: "Entrega de direitos autorais ou de imagem",
  excessive_exit_penalty: "Multa alta para sair do contrato",
  excessive_late_fee: "Multa por atraso acima de 2%",
};

export const SOURCE_CATEGORY_LABELS_PTBR: Record<SourceCategory, string> = {
  legislation: "Legislação",
  official_guidance: "Orientação Oficial",
  consumer_complaints: "Reclamações de Consumidores",
};

export const RISK_LEVEL_RANGES: Record<DeterministicRiskResult["level"], { min: number; max: number }> = {
  low: { min: 0, max: 34 },
  moderate: { min: 35, max: 64 },
  high: { min: 65, max: 100 },
};

/** Exact inline warning required inside every Consumer Complaints section (guardrail 3). */
export const COMPLAINTS_DISCLAIMER_PTBR =
  "Reclamações indicam o histórico de atendimento de uma empresa, mas não provam que uma cláusula ou cobrança seja ilegal.";

/** Persistent footer reminder shown on every result screen (guardrail 1). */
export const LEGAL_FOOTER_PTBR =
  "Lê AÍ não é advogado e não presta aconselhamento jurídico oficial. Em casos complexos ou urgentes, procure a Defensoria Pública ou um advogado (OAB).";

export const DISCLAIMER_STORAGE_KEY = "le_ai_disclaimer_accepted_v1";

/* ═══════════════════════════════════════════════════════════════════════
 * Curated local data file shapes (src/data/*.json)
 * ═══════════════════════════════════════════════════════════════════════ */

export interface LegalRuleEntry extends VerifiedSourceItem {
  category: "legislation" | "official_guidance";
  /** Flags this source is relevant to. */
  appliesToFlags: FlagCode[];
  /** Document types where this source is most relevant. "other" documents accept every rule. */
  appliesToDocTypes: DocumentType[];
  /** Honest caveat about when the rule applies (e.g. only when there is a consumer relationship). */
  applicabilityNotePtBr?: string;
  verification: SourceVerification;
}

export interface LegalValidationStatus {
  status: "pending_professional_review" | "professionally_reviewed";
  statusLabelPtBr: string;
  statusLabelEn: string;
  whatWasDonePtBr: string;
  whatWasDoneEn: string;
  nextStepPtBr: string;
  nextStepEn: string;
  pendingReformsPtBr: string;
  pendingReformsEn: string;
  checkedAgainst: string[];
}

export interface LegalRulesFile {
  lastReviewed: string;
  validation: LegalValidationStatus;
  rules: LegalRuleEntry[];
}

/** One company from Senacon's Sindec "Ranking Geral de Fornecedores" (src/data/complaints.json). */
export interface ComplaintSnapshotEntry {
  companyName: string;
  /** Exact supplier name as published in the Sindec ranking. */
  sindecSupplierName: string;
  /** Lowercase, accent-free tokens. Multi-word tokens match as substrings; single words match whole words. */
  matchTokens: string[];
  /** First 8 digits of the CNPJ (company root), when known. */
  cnpjRoot?: string;
  segment: string;
  nationalRank: number;
  totalDemands: number;
}

export interface ComplaintsSnapshotFile {
  sourceName: string;
  sourceUrl: string;
  tableReference: string;
  snapshotPeriod: string;
  snapshotDate: string;
  dataQuality: "official_extract";
  methodologyNote: string;
  legalDisclaimer: string;
  entries: ComplaintSnapshotEntry[];
}

/** One institution from the Banco Central complaint ranking (src/data/bcb_complaints.json). */
export interface BcbComplaintEntry {
  companyName: string;
  /** Exact institution name as published by the Banco Central. */
  bcbInstitutionName: string;
  /** Lowercase, accent-free tokens. Multi-word tokens match as substrings; single words match whole words. */
  matchTokens: string[];
  cnpjRoot?: string;
  segment: string;
  totalComplaintsAnswered: number;
  validComplaints: number;
  complaintIndexPerMillionClients: number | null;
  totalClients: number;
}

export interface BcbComplaintsFile {
  sourceName: string;
  sourceUrl: string;
  downloadUrl: string;
  snapshotPeriod: string;
  periodEndDate: string;
  dataQuality: "official_extract";
  methodologyNote: string;
  legalDisclaimer: string;
  entries: BcbComplaintEntry[];
}

export type CaseStudyCategory = "moradia_energia" | "contratos" | "cartoes_credito";

export const CASE_STUDY_CATEGORY_LABELS_PTBR: Record<CaseStudyCategory, string> = {
  moradia_energia: "Moradia & Energia",
  contratos: "Contratos",
  cartoes_credito: "Cartões & Crédito",
};

export interface CaseStudy {
  id: string;
  title: string;
  anonymizedPersona: string;
  category: CaseStudyCategory;
  docType: DocumentType;
  flags: FlagCode[];
  situationPtBr: string;
  plainLessonPtBr: string;
  legislationIds: string[];
  officialGuidanceIds: string[];
  complaintsNotePtBr: string | null;
  nextSteps: ActionStep[];
  tags: string[];
}

export interface CommunityComment {
  id: string;
  authorLabel: string;
  text: string;
  createdAt: string;
  helpfulCount: number;
  isSeed?: boolean;
}

export interface CommunityIssue {
  id: string;
  title: string;
  category: CaseStudyCategory;
  descriptionPtBr: string;
  comments: CommunityComment[];
}

export interface CaseStudiesFile {
  anonymizationNotice: string;
  caseStudies: CaseStudy[];
  communityIssues: CommunityIssue[];
}

export interface LocalResource {
  id: string;
  name: string;
  descriptionPtBr: string;
  phone?: string;
  url?: string;
  addressHint?: string;
  tags: string[];
}

export interface LocalResourceGroup {
  groupTitle: string;
  groupNote: string;
  items: LocalResource[];
}

export interface LocalResourcesFile {
  lastReviewed: string;
  officialChannels: LocalResourceGroup;
  communityChannels: LocalResourceGroup;
}
