"use client";

import { useRef, useState } from "react";
import { ChevronRight, Info, KeyRound, Sigma, Trash2 } from "lucide-react";
import { AttentionGauge } from "@/components/AttentionGauge";
import { AudioSummaryPlayer } from "@/components/AudioSummaryPlayer";
import { ClauseReviewCard } from "@/components/ClauseReviewCard";
import { NextStepsCard } from "@/components/NextStepsCard";
import { RiskBreakdownModal } from "@/components/RiskBreakdownModal";
import { AuthControl } from "@/components/AuthControl";
import { LanguageToggle } from "@/components/LanguageToggle";
import { SourcesSection } from "@/components/SourcesSection";
import { LegalFooter, ListPanel, ScreenHeader, SegmentedTabs, StatStrip, StatusChip, type StatItem } from "@/components/ui";
import { useLanguage } from "@/lib/languageStore";
import { formatBrl, formatPct } from "@/lib/riskEngine";
import type { AnalyzeDocumentResponse, DocumentType } from "@/types/analysis";
import { DOC_TYPE_LABELS_PTBR, LEGAL_FOOTER_PTBR } from "@/types/analysis";

const DOC_TYPE_LABELS_EN: Record<DocumentType, string> = {
  music_or_service_contract: "Service or artist contract",
  credit_card_or_loan: "Credit card or loan",
  electricity_or_water_bill: "Power or water bill",
  utility_shutoff_notice: "Shutoff notice",
  rental_contract: "Rental agreement",
  other: "Document",
};

const LEGAL_FOOTER_EN =
  "Lê AÍ is informational and does not replace a lawyer, Public Defender, or Procon.";

/** "2026-10-01" → "out/2026" (or "Oct 2026"); anything else (e.g. a cache label) is shown as is. */
function formatReferenceMonth(referenceDate: string, isEn: boolean): string {
  const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(referenceDate);
  if (!match) return referenceDate;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, 1);
  return isEn
    ? date.toLocaleDateString("en-US", { month: "short", year: "numeric" })
    : date.toLocaleDateString("pt-BR", { month: "short", year: "numeric" }).replace(".", "").replace(" de ", "/");
}

type ResultTab = "resumo" | "pontos" | "fontes" | "agir";

interface ResultViewProps {
  result: AnalyzeDocumentResponse;
  onBack: () => void;
  onEraseNow: () => void;
}

export function ResultView({ result, onBack, onEraseNow }: ResultViewProps) {
  const { isEn } = useLanguage();
  const [rubricOpen, setRubricOpen] = useState(false);
  const [tab, setTab] = useState<ResultTab>("resumo");
  const [openClause, setOpenClause] = useState<number | null>(0);
  const tabsAnchorRef = useRef<HTMLDivElement>(null);

  const { extracted, risk, financialMath, bcbBenchmark, plainSummary, sources, companyCheck, meta } = result;
  const docRate = extracted.monthlyInterestRatePct;
  const rateComparison =
    docRate !== null && docRate > 0 && bcbBenchmark ? { doc: docRate, bcb: bcbBenchmark } : null;
  const maxRate = rateComparison ? Math.max(rateComparison.doc, rateComparison.bcb.monthlyAvgRatePct, 1) * 1.1 : 1;
  const sourceCount = sources.legislation.length + sources.officialGuidance.length + (sources.consumerComplaints ? 1 : 0);

  const moneyTiles = [
    financialMath.sixMonthDebtOn500Brl
      ? { label: isEn ? "R$ 500 unpaid for 6 mo becomes" : "R$ 500 parados 6 meses viram", value: formatBrl(financialMath.sixMonthDebtOn500Brl), strong: true }
      : null,
    financialMath.annualEffectiveRatePct
      ? { label: isEn ? "1-year interest (compounded)" : "Juros em 1 ano (composto)", value: formatPct(financialMath.annualEffectiveRatePct), strong: false }
      : null,
    financialMath.worstCasePenaltyBrl
      ? { label: isEn ? "Fine or charge cited" : "Multa ou cobrança citada", value: formatBrl(financialMath.worstCasePenaltyBrl), strong: true }
      : null,
    financialMath.monthlyBreakEvenTargetBrl
      ? { label: isEn ? "That equals per month" : "Isso dá por mês", value: formatBrl(financialMath.monthlyBreakEvenTargetBrl), strong: false }
      : null,
  ].filter((tile): tile is NonNullable<typeof tile> => tile !== null);

  const stats: StatItem[] = [
    { label: isEn ? "Attention" : "Atenção", value: `${risk.score}`, tone: "dark", weight: 0.85, srLabel: isEn ? `${risk.score} out of 100` : `${risk.score} de 100` },
    { label: isEn ? "Points" : "Pontos", value: `${plainSummary.clauses.length}`, tone: "lime", weight: 0.85 },
    { label: isEn ? "Sources" : "Fontes", value: `${sourceCount}`, tone: "hatched", weight: 0.85 },
  ];
  if (docRate !== null && docRate > 0) {
    stats.push({ label: isEn ? "Monthly rate" : "Juros a.m.", value: formatPct(docRate), tone: "outline", weight: 1.25 });
  } else if (financialMath.worstCasePenaltyBrl) {
    stats.push({ label: isEn ? "Charge" : "Cobrança", value: formatBrl(financialMath.worstCasePenaltyBrl), tone: "outline", weight: 1.45 });
  }

  const goToTab = (next: ResultTab) => {
    setTab(next);
    const anchor = tabsAnchorRef.current;
    if (anchor) {
      const top = anchor.getBoundingClientRect().top + window.scrollY - 8;
      if (window.scrollY > top) window.scrollTo({ top, behavior: "smooth" });
    }
  };

  const openClauseFromSummary = (index: number) => {
    setOpenClause(index);
    goToTab("pontos");
  };

  return (
    <div className="flex flex-1 flex-col gap-5 pb-nav animate-fade-in">
      <ScreenHeader
        eyebrow={isEn ? DOC_TYPE_LABELS_EN[extracted.docType] : DOC_TYPE_LABELS_PTBR[extracted.docType]}
        title={isEn ? "Result" : "Resultado"}
        subtitle={extracted.documentTitle}
        onBack={onBack}
        backLabel={isEn ? "Back to analyze another document" : "Voltar para analisar outro documento"}
        actions={
          <>
            <LanguageToggle />
            <AuthControl />
            <button
              type="button"
              onClick={onEraseNow}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-pill bg-panel px-3.5 text-small font-semibold text-danger-on-dark transition-colors hover:bg-panel-raised"
            >
              <Trash2 aria-hidden className="size-4" />
              {isEn ? "Erase" : "Apagar"}
            </button>
          </>
        }
      />

      <StatStrip label={isEn ? "Summary in numbers" : "Resumo em números"} items={stats} />

      {meta.keySource === "user" ? (
        <div className="-mt-2 px-5">
          <span
            data-testid="key-source-badge"
            className="inline-flex items-center gap-1.5 rounded-pill bg-panel px-3 py-1 text-meta font-medium text-snow"
          >
            <KeyRound aria-hidden className="size-3.5 text-lime" />
            {isEn ? "Using your key" : "Usando sua chave"}
          </span>
        </div>
      ) : null}

      <div className="space-y-3 px-5">
        {/* Attention score card (reference "Security status" gauge card) */}
        <section aria-labelledby="score-heading" className="card relative space-y-3 px-5 pb-5 pt-4 animate-slide-up">
          <div className="flex items-center justify-between gap-2">
            <h2 id="score-heading" className="text-xl font-light text-ink">
              {isEn ? "Attention level" : "Nível de atenção"}
            </h2>
            <button
              type="button"
              onClick={() => setRubricOpen(true)}
              className="icon-btn bg-paper"
              aria-label={isEn ? "How is this calculated? View scoring table" : "Como calculamos? Ver a tabela de pontos"}
            >
              <Info aria-hidden className="size-5" />
            </button>
          </div>

          <AttentionGauge score={risk.score} level={risk.level} />

          <button
            type="button"
            onClick={() => setRubricOpen(true)}
            className="mx-auto flex min-h-11 items-center gap-1.5 rounded-pill px-3 text-small font-medium text-ink underline decoration-ink/30 underline-offset-4"
          >
            {isEn ? "See how the score was calculated" : "Ver como a nota foi calculada"}
            <ChevronRight aria-hidden className="size-4" />
          </button>

          <div className="rounded-[1.25rem] bg-paper p-4">
            <p className="font-semibold leading-snug text-ink">{plainSummary.headline}</p>
            <p className="mt-1.5 text-small text-ink-muted">{plainSummary.overviewPtBr}</p>
          </div>
        </section>

        <AudioSummaryPlayer scriptPtBr={plainSummary.spokenScriptPtBr} />
      </div>

      <div ref={tabsAnchorRef} className="sticky top-0 z-30 bg-graphite/90 px-5 py-2 backdrop-blur-md">
        <SegmentedTabs<ResultTab>
          idPrefix="result"
          label={isEn ? "Result sections" : "Partes do resultado"}
          value={tab}
          onChange={goToTab}
          options={
            isEn
              ? [
                  { id: "resumo", label: "Summary" },
                  { id: "pontos", label: "Points", badge: plainSummary.clauses.length },
                  { id: "fontes", label: "Sources" },
                  { id: "agir", label: "Next steps" },
                ]
              : [
                  { id: "resumo", label: "Resumo" },
                  { id: "pontos", label: "Pontos", badge: plainSummary.clauses.length },
                  { id: "fontes", label: "Fontes" },
                  { id: "agir", label: "O que fazer" },
                ]
          }
        />
      </div>

      <div
        id="result-panel"
        role="tabpanel"
        aria-labelledby={`result-tab-${tab}`}
        key={tab}
        className="min-h-[50dvh] space-y-4 px-5 animate-fade-in"
      >
        {tab === "resumo" ? (
          <>
            {meta.noticesPtBr.length > 0 ? (
              <div className="space-y-2 rounded-[1.375rem] border border-white/20 p-4 text-small text-fog">
                {(isEn && meta.noticesEn?.length ? meta.noticesEn : meta.noticesPtBr).map((notice) => (
                  <p key={notice} className="flex items-start gap-2.5">
                    <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-lime" />
                    <span>{notice}</span>
                  </p>
                ))}
              </div>
            ) : null}

            {plainSummary.clauses.length > 0 ? (
              <ListPanel id="top-points" title={isEn ? "Points to review" : "Pontos para revisar"} counter={plainSummary.clauses.length}>
                <ul className="space-y-1">
                  {plainSummary.clauses.map((clause, index) => (
                    <li key={`${clause.clauseLabel}-${index}`}>
                      <button
                        type="button"
                        onClick={() => openClauseFromSummary(index)}
                        className="flex w-full items-center gap-3 rounded-[1.125rem] py-2 text-left transition-colors hover:bg-panel-raised"
                      >
                        <span
                          className={`flex size-10 shrink-0 items-center justify-center rounded-full text-small font-semibold ${
                            clause.statusBadge === "Vale revisar com atenção" ? "bg-lime text-ink" : "bg-bubble text-ink"
                          }`}
                        >
                          {index + 1}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-small font-medium text-snow">{clause.clauseLabel}</span>
                          <span className="block text-meta text-fog-dark">
                            {isEn
                              ? clause.statusBadge === "Vale revisar com atenção"
                                ? "Review carefully"
                                : "Worth clarifying"
                              : clause.statusBadge}
                          </span>
                        </span>
                        <ChevronRight aria-hidden className="size-5 shrink-0 text-fog" />
                      </button>
                    </li>
                  ))}
                </ul>
              </ListPanel>
            ) : null}

            {financialMath.plainMathHighlights.length > 0 ? (
              <section aria-labelledby="math-heading" className="card-paper space-y-4 p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 id="math-heading" className="text-xl font-light text-ink">
                    {isEn ? "By the numbers" : "Na ponta do lápis"}
                  </h2>
                  <StatusChip tone="neutral" dot={false}>
                    <Sigma aria-hidden className="size-3.5" />
                    {isEn ? "Exact math, no AI" : "Conta exata, sem IA"}
                  </StatusChip>
                </div>

                {rateComparison ? (
                  <div className="space-y-3 rounded-[1.25rem] bg-card p-4">
                    <p className="text-small font-medium text-ink">
                      {isEn
                        ? "Monthly interest: this document vs. Central Bank average"
                        : "Juros por mês: documento vs. média do Banco Central"}
                    </p>
                    {[
                      { label: isEn ? "This document" : "Este documento", value: rateComparison.doc, bar: "bg-panel", strong: true },
                      {
                        label: `${isEn ? "BCB average" : "Média BCB"} (${formatReferenceMonth(rateComparison.bcb.referenceDate, isEn)})`,
                        value: rateComparison.bcb.monthlyAvgRatePct,
                        bar: "bg-lime",
                        strong: false,
                      },
                    ].map((row) => (
                      <div key={row.label} className="space-y-1">
                        <div className={`flex justify-between gap-2 text-small ${row.strong ? "font-semibold text-ink" : "text-ink-muted"}`}>
                          <span>{row.label}</span>
                          <span className="tabular-nums">{formatPct(row.value)}</span>
                        </div>
                        <div className="h-3.5 overflow-hidden rounded-full bg-paper">
                          <div
                            className={`h-full origin-left rounded-full ${row.bar} animate-grow-x`}
                            style={{ width: `${Math.min(100, (row.value / maxRate) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}

                {moneyTiles.length > 0 ? (
                  <dl className="grid grid-cols-2 gap-2.5">
                    {moneyTiles.map((tile) => (
                      <div
                        key={tile.label}
                        className={`flex flex-col justify-between gap-1 rounded-[1.25rem] p-3.5 ${tile.strong ? "bg-panel text-snow" : "bg-card text-ink"}`}
                      >
                        <dt className={`text-meta ${tile.strong ? "text-fog-dark" : "text-ink-muted"}`}>{tile.label}</dt>
                        <dd className={`text-xl font-semibold tabular-nums ${tile.strong ? "text-lime" : ""}`}>{tile.value}</dd>
                      </div>
                    ))}
                  </dl>
                ) : null}

                <ul className="space-y-2 text-small text-ink">
                  {(isEn && financialMath.plainMathHighlightsEn?.length
                    ? financialMath.plainMathHighlightsEn
                    : financialMath.plainMathHighlights
                  ).map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-ink" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <button
              type="button"
              onClick={() => goToTab("agir")}
              className="btn-primary w-full text-body"
            >
              {isEn ? "See what to do next" : "Ver o que fazer agora"}
              <ChevronRight aria-hidden className="size-5" />
            </button>
          </>
        ) : null}

        {tab === "pontos" ? (
          plainSummary.clauses.length === 0 ? (
            <div className="card p-5 text-small text-ink">
              {isEn
                ? "We didn't find specific attention clauses in this document. Even so, read everything carefully before signing."
                : "Não encontramos cláusulas de atenção específicas neste documento. Mesmo assim, leia tudo com calma antes de assinar."}
            </div>
          ) : (
            <div className="space-y-3">
              {plainSummary.clauses.map((clause, index) => (
                <ClauseReviewCard
                  key={`${clause.clauseLabel}-${index}`}
                  clause={clause}
                  index={index}
                  open={openClause === index}
                  onToggle={() => setOpenClause(openClause === index ? null : index)}
                />
              ))}
            </div>
          )
        ) : null}

        {tab === "fontes" ? <SourcesSection sources={sources} companyCheck={companyCheck} /> : null}

        {tab === "agir" ? (
          <NextStepsCard
            steps={plainSummary.nextSteps}
            copyableSummary={plainSummary.copyableCaseSummaryPtBr}
            referralNotice={plainSummary.professionalReferralNotice}
          />
        ) : null}
      </div>

      <p className="mx-5 flex items-start gap-2.5 rounded-[1.25rem] bg-panel px-4 py-3.5 text-meta text-fog">
        <Trash2 aria-hidden className="mt-0.5 size-4 shrink-0 text-lime" />
        <span>
          {isEn
            ? "Your document was read in memory only and is not saved on our servers."
            : result.ephemeralNotice}
        </span>
      </p>

      <LegalFooter>{isEn ? LEGAL_FOOTER_EN : LEGAL_FOOTER_PTBR}</LegalFooter>

      <RiskBreakdownModal open={rubricOpen} onClose={() => setRubricOpen(false)} risk={risk} />
    </div>
  );
}
