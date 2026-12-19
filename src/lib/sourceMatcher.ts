import legalRulesData from "@/data/legal_rules.json";
import complaintsData from "@/data/complaints.json";
import bcbComplaintsData from "@/data/bcb_complaints.json";
import type {
  BcbComplaintsFile,
  BrasilApiCompany,
  ComplaintStats,
  ComplaintsSnapshotFile,
  DocumentType,
  ExtractedDocument,
  FlagCode,
  LegalRuleEntry,
  LegalRulesFile,
  VerifiedSourceItem,
} from "@/types/analysis";
import { COMPLAINTS_DISCLAIMER_PTBR } from "@/types/analysis";
import { normalizeCnpj } from "@/lib/externalApis";
import { LATE_FEE_CAP_PCT } from "@/lib/riskEngine";

/* ═══════════════════════════════════════════════════════════════════════
 * Deterministic source matching: detected flags → curated legislation and
 * official guidance (kept in separate buckets), company → complaints
 * snapshot. No AI is involved; Pass 2 may only cite what is returned here.
 * ═══════════════════════════════════════════════════════════════════════ */

const legalRules: readonly LegalRuleEntry[] = (legalRulesData as LegalRulesFile).rules;
const complaintsSnapshot = complaintsData as ComplaintsSnapshotFile;
const bcbComplaints = bcbComplaintsData as BcbComplaintsFile;

/** Fallback sources when nothing was flagged, so the user still gets a starting point. */
const GENERIC_RULE_IDS = ["cdc_art_46_47", "procon_sp_guide"] as const;

/** Document types handled mainly as consumer relations (Procon); the rest go to the Defensoria. */
const CONSUMER_DOC_TYPES: ReadonlySet<DocumentType> = new Set([
  "credit_card_or_loan",
  "electricity_or_water_bill",
  "utility_shutoff_notice",
]);
const REFERRAL_RULE_IDS = ["procon_sp_guide", "defensoria_sp_guide"] as const;

/** Minimum fuzzy score to accept a complaints match (single whole-word token). */
const COMPLAINT_MATCH_THRESHOLD = 60;

export interface MatchedSources {
  legislation: VerifiedSourceItem[];
  officialGuidance: VerifiedSourceItem[];
  consumerComplaints: ComplaintStats | null;
}

/* ───────────────────────── Text helpers ───────────────────────── */

/** Lowercase, accent-free, punctuation-collapsed text (keeps & . / used in company names). */
export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9&./ ]+/g, " ")
    .replace(/\.(?=\s|$)/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function toVerifiedSource(rule: LegalRuleEntry): VerifiedSourceItem {
  return {
    id: rule.id,
    category: rule.category,
    citation: rule.citation,
    title: rule.title,
    summaryPtBr: rule.summaryPtBr,
    officialUrl: rule.officialUrl,
    lastVerified: rule.lastVerified,
    verification: rule.verification,
  };
}

/* ───────────────────────── Legal sources ───────────────────────── */

export function getLegalRuleById(id: string): VerifiedSourceItem | undefined {
  const rule = legalRules.find((r) => r.id === id);
  return rule ? toVerifiedSource(rule) : undefined;
}

export function getAllLegalRules(): readonly LegalRuleEntry[] {
  return legalRules;
}

/**
 * Flags explicitly detected, plus flags implied by the extracted numbers
 * (kept consistent with the risk rubric thresholds).
 */
export function deriveEffectiveFlags(
  extracted: Pick<
    ExtractedDocument,
    "detectedFlags" | "extractedClauses" | "monthlyInterestRatePct" | "annualFeeBrl" | "contractDurationMonths" | "lateFeePct"
  > & { docType?: ExtractedDocument["docType"] },
): Set<FlagCode> {
  const flags = new Set<FlagCode>([
    ...extracted.detectedFlags,
    ...extracted.extractedClauses.map((clause) => clause.flagCode),
  ]);
  if (typeof extracted.monthlyInterestRatePct === "number" && extracted.monthlyInterestRatePct > 0) {
    flags.add("high_credit_interest");
  }
  if (typeof extracted.contractDurationMonths === "number" && extracted.contractDurationMonths >= 18) {
    flags.add("long_exclusivity_lockin");
  }
  // The CDC 2% cap does not govern rent (Lei do Inquilinato), so rentals never get this flag.
  if (extracted.docType === "rental_contract") {
    flags.delete("excessive_late_fee");
  } else if (typeof extracted.lateFeePct === "number" && extracted.lateFeePct > LATE_FEE_CAP_PCT) {
    flags.add("excessive_late_fee");
  }
  return flags;
}

function docTypeMatches(rule: LegalRuleEntry, docType: DocumentType): boolean {
  return docType === "other" || rule.appliesToDocTypes.includes(docType);
}

/**
 * Rules relevant to one flag for a document type. Prefers rules curated for
 * that document type; if none exist, falls back to every rule for the flag so
 * a flag never ends up without a source.
 */
export function getRulesForFlag(flag: FlagCode, docType: DocumentType): LegalRuleEntry[] {
  const forFlag = legalRules.filter((rule) => rule.appliesToFlags.includes(flag));
  const preferred = forFlag.filter((rule) => docTypeMatches(rule, docType));
  return preferred.length > 0 ? preferred : forFlag;
}

/** Citations for a single clause, used to fill `relatedSourceCitations`. */
export function getCitationsForFlag(flag: FlagCode, docType: DocumentType): string[] {
  return getRulesForFlag(flag, docType).map((rule) => rule.citation);
}

export function matchLegalSources(
  extracted: Pick<
    ExtractedDocument,
    "docType" | "detectedFlags" | "extractedClauses" | "monthlyInterestRatePct" | "annualFeeBrl" | "contractDurationMonths" | "lateFeePct"
  >,
): Pick<MatchedSources, "legislation" | "officialGuidance"> {
  const flags = deriveEffectiveFlags(extracted);
  const docType = extracted.docType;

  const matchedIds = new Set<string>();
  if (flags.size === 0) {
    GENERIC_RULE_IDS.forEach((id) => matchedIds.add(id));
  } else {
    for (const flag of flags) {
      getRulesForFlag(flag, docType).forEach((rule) => matchedIds.add(rule.id));
    }
  }

  // Guardrail 2: always point to a free, qualified place to get help.
  if (!REFERRAL_RULE_IDS.some((id) => matchedIds.has(id))) {
    matchedIds.add(CONSUMER_DOC_TYPES.has(docType) ? "procon_sp_guide" : "defensoria_sp_guide");
  }

  // Preserve the curated order of legal_rules.json (most specific / foundational first).
  const matched = legalRules.filter((rule) => matchedIds.has(rule.id));
  return {
    legislation: matched.filter((r) => r.category === "legislation").map(toVerifiedSource),
    officialGuidance: matched.filter((r) => r.category === "official_guidance").map(toVerifiedSource),
  };
}

/* ───────────────────────── Consumer complaints ───────────────────────── */

interface MatchableEntry {
  matchTokens: string[];
  cnpjRoot?: string;
}

function scoreComplaintEntry(entry: MatchableEntry, haystacks: string[], cnpjRoot: string | null): number {
  if (cnpjRoot && entry.cnpjRoot === cnpjRoot) return 100;

  let best = 0;
  for (const haystack of haystacks) {
    const words = new Set(haystack.split(" "));
    for (const rawToken of entry.matchTokens) {
      const token = normalizeText(rawToken);
      if (!token) continue;
      if (token.includes(" ")) {
        if (` ${haystack} `.includes(` ${token} `)) best = Math.max(best, 80);
      } else if (words.has(token)) {
        best = Math.max(best, 60);
      }
    }
  }
  return best;
}

/** Every company we can show complaint data for. Banco Central entries come first and win ties. */
const COMPLAINT_CANDIDATES: ReadonlyArray<{ entry: MatchableEntry; toStats: () => ComplaintStats }> = [
  ...bcbComplaints.entries.map((entry) => ({
    entry,
    toStats: (): ComplaintStats => ({
      companyMatched: entry.companyName,
      sourceKind: "bcb_ranking",
      sourceName: bcbComplaints.sourceName,
      sourceUrl: bcbComplaints.sourceUrl,
      snapshotPeriod: bcbComplaints.snapshotPeriod,
      totalComplaints: entry.totalComplaintsAnswered,
      validComplaints: entry.validComplaints,
      complaintIndexPerMillionClients: entry.complaintIndexPerMillionClients,
      totalClients: entry.totalClients,
      nationalRank: null,
      legalDisclaimer: COMPLAINTS_DISCLAIMER_PTBR,
    }),
  })),
  ...complaintsSnapshot.entries.map((entry) => ({
    entry,
    toStats: (): ComplaintStats => ({
      companyMatched: entry.companyName,
      sourceKind: "procon_sindec",
      sourceName: complaintsSnapshot.sourceName,
      sourceUrl: complaintsSnapshot.sourceUrl,
      snapshotPeriod: complaintsSnapshot.snapshotPeriod,
      totalComplaints: entry.totalDemands,
      validComplaints: null,
      complaintIndexPerMillionClients: null,
      totalClients: null,
      nationalRank: entry.nationalRank,
      legalDisclaimer: COMPLAINTS_DISCLAIMER_PTBR,
    }),
  })),
];

/**
 * Fuzzy lowercase match of a company against the complaint data (Banco Central
 * ranking first, then the Procon/Sindec ranking): exact CNPJ root first, then
 * curated multi-word tokens, then whole-word tokens.
 * Generic words ("financeira", "cartão", "banco") never match on their own.
 */
export function matchComplaints(
  companyName: string | null,
  cnpj: string | null,
  companyCheck: BrasilApiCompany | null = null,
): ComplaintStats | null {
  const cleanCnpj = normalizeCnpj(cnpj) ?? normalizeCnpj(companyCheck?.cnpj);
  const cnpjRoot = cleanCnpj ? cleanCnpj.slice(0, 8) : null;

  const companyVerified = companyCheck !== null && companyCheck.dataSource !== "unavailable";
  const haystacks = [
    companyName,
    companyVerified ? companyCheck.razaoSocial : null,
    companyVerified ? companyCheck.nomeFantasia : null,
  ]
    .filter((value): value is string => typeof value === "string" && value.trim() !== "")
    .map(normalizeText);

  if (haystacks.length === 0 && !cnpjRoot) return null;

  let best: (typeof COMPLAINT_CANDIDATES)[number] | null = null;
  let bestScore = 0;
  for (const candidate of COMPLAINT_CANDIDATES) {
    const score = scoreComplaintEntry(candidate.entry, haystacks, cnpjRoot);
    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  }

  if (!best || bestScore < COMPLAINT_MATCH_THRESHOLD) return null;
  return best.toStats();
}

/* ───────────────────────── Entry point ───────────────────────── */

export function matchSourcesAndComplaints(
  extracted: ExtractedDocument,
  companyCheck: BrasilApiCompany | null,
): MatchedSources {
  const { legislation, officialGuidance } = matchLegalSources(extracted);
  return {
    legislation,
    officialGuidance,
    consumerComplaints: matchComplaints(extracted.companyName, extracted.cnpj, companyCheck),
  };
}

export const BCB_COMPLAINTS_META = {
  sourceName: bcbComplaints.sourceName,
  sourceUrl: bcbComplaints.sourceUrl,
  downloadUrl: bcbComplaints.downloadUrl,
  snapshotPeriod: bcbComplaints.snapshotPeriod,
  periodEndDate: bcbComplaints.periodEndDate,
  dataQuality: bcbComplaints.dataQuality,
  methodologyNote: bcbComplaints.methodologyNote,
} as const;

export const COMPLAINTS_SNAPSHOT_META = {
  sourceName: complaintsSnapshot.sourceName,
  sourceUrl: complaintsSnapshot.sourceUrl,
  tableReference: complaintsSnapshot.tableReference,
  snapshotPeriod: complaintsSnapshot.snapshotPeriod,
  snapshotDate: complaintsSnapshot.snapshotDate,
  dataQuality: complaintsSnapshot.dataQuality,
  methodologyNote: complaintsSnapshot.methodologyNote,
} as const;

/** Honest validation status of the curated legal library (shown in the app). */
export const LEGAL_VALIDATION = (legalRulesData as LegalRulesFile).validation;
