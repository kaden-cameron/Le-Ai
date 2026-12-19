"use client";

import { useEffect, useRef } from "react";
import { CheckCircle2, ChevronDown, Circle, X } from "lucide-react";
import { useLanguage } from "@/lib/languageStore";
import { RISK_LEVEL_LABELS_EN, RISK_RUBRIC } from "@/lib/riskEngine";
import type { DeterministicRiskResult } from "@/types/analysis";

const RUBRIC_EN = new Map<string, string>(RISK_RUBRIC.map((rule) => [rule.ruleId, rule.labelEn]));

interface RiskBreakdownModalProps {
  open: boolean;
  onClose: () => void;
  risk: DeterministicRiskResult;
}

export function RiskBreakdownModal({ open, onClose, risk }: RiskBreakdownModalProps) {
  const { isEn } = useLanguage();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  if (!open) return null;

  const triggeredIds = new Set(risk.breakdown.map((item) => item.ruleId));

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      aria-labelledby="risk-modal-title"
      className="fixed inset-x-0 bottom-0 top-auto m-0 mx-auto max-h-[85dvh] w-full max-w-md rounded-t-[2rem] bg-panel p-0 text-snow shadow-2xl animate-sheet-up"
    >
      <div className="flex max-h-[85dvh] flex-col">
        <span aria-hidden className="mx-auto mt-2.5 h-1.5 w-12 shrink-0 rounded-full bg-white/20" />
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 pb-4 pt-2">
          <div>
            <h2 id="risk-modal-title" className="text-xl font-medium text-snow">
              {isEn ? "How do we score attention?" : "Como avaliamos os riscos?"}
            </h2>
            <p className="text-small text-fog-dark">
              {isEn
                ? "Transparent 0–100 point sum — no AI deciding the score."
                : "Soma transparente de 0 a 100 pontos — sem IA decidindo a nota."}
            </p>
          </div>
          <button type="button" onClick={onClose} className="icon-btn" aria-label={isEn ? "Close modal" : "Fechar janela"}>
            <X aria-hidden className="size-5" />
          </button>
        </header>

        <div className="space-y-5 overflow-y-auto px-5 py-5">
          <div className="card-paper flex items-center justify-between gap-3 p-4">
            <div>
              <p className="text-small font-medium text-ink-muted">
                {isEn ? "Score for this document" : "Pontuação deste documento"}
              </p>
              <p className="font-semibold text-ink">{isEn ? RISK_LEVEL_LABELS_EN[risk.level] : risk.labelPtBr}</p>
            </div>
            <span className="rounded-full bg-panel px-4 py-2 text-xl font-semibold text-lime">
              {risk.score}/100
            </span>
          </div>

          <section className="space-y-2.5">
            <h3 className="text-small font-semibold uppercase tracking-wide text-lime">
              {isEn
                ? `Points added for this document (${risk.breakdown.length})`
                : `Pontos somados neste documento (${risk.breakdown.length})`}
            </h3>
            {risk.breakdown.length === 0 ? (
              <p className="rounded-2xl bg-panel-raised p-4 text-small text-fog">
                {isEn
                  ? "No attention rules were triggered for this document. Even so, read everything carefully before signing."
                  : "Nenhuma regra de atenção foi acionada neste documento. Ainda assim, vale ler com calma antes de assinar."}
              </p>
            ) : (
              <ul className="space-y-2.5">
                {risk.breakdown.map((item) => (
                  <li key={item.ruleId} className="rounded-2xl bg-panel-raised p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0 text-lime" />
                        <p className="font-medium text-snow">
                          {isEn ? (item.labelEn ?? RUBRIC_EN.get(item.ruleId) ?? item.labelPtBr) : item.labelPtBr}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-lime px-2.5 py-0.5 text-small font-semibold text-ink">
                        +{item.pointsAdded}
                      </span>
                    </div>
                    <p className="mt-1.5 pl-7 text-small text-fog">{isEn ? (item.reasonEn ?? item.reasonPtBr) : item.reasonPtBr}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <details className="group space-y-2.5">
            <summary className="flex min-h-11 items-center justify-between gap-2 rounded-pill bg-panel-raised px-4 text-small font-medium text-snow">
              {isEn ? `View all scoring rules (${RISK_RUBRIC.length})` : `Ver todas as regras da tabela (${RISK_RUBRIC.length})`}
              <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" />
            </summary>
            <ul className="mt-2.5 space-y-2">
              {RISK_RUBRIC.map((rule) => {
                const active = triggeredIds.has(rule.ruleId);
                return (
                  <li
                    key={rule.ruleId}
                    className={`rounded-2xl border p-3.5 ${
                      active ? "border-lime/50 bg-panel-raised" : "border-line bg-panel"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        {active ? (
                          <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-lime" />
                        ) : (
                          <Circle aria-hidden className="mt-0.5 size-4 shrink-0 text-fog-dark" />
                        )}
                        <p className="text-small font-medium text-snow">{isEn ? rule.labelEn : rule.labelPtBr}</p>
                      </div>
                      <span className="shrink-0 text-small font-medium text-fog-dark">+{rule.points} pts</span>
                    </div>
                    <p className="mt-1 pl-6 text-small text-fog-dark">{isEn ? rule.triggerEn : rule.triggerPtBr}</p>
                  </li>
                );
              })}
            </ul>
          </details>
        </div>

        <div className="border-t border-line p-4 pb-[max(env(safe-area-inset-bottom),1rem)]">
          <button type="button" onClick={onClose} className="btn-primary w-full">
            {isEn ? "Got it" : "Entendi"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
