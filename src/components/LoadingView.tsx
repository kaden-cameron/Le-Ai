"use client";

import { useEffect, useState } from "react";
import { Check, FileText, Loader2, X } from "lucide-react";
import { ScreenHeader } from "@/components/ui";
import { useLanguage } from "@/lib/languageStore";

const STEPS_PT = [
  { label: "Preparando a foto", meta: "no seu celular" },
  { label: "Lendo cláusulas e valores", meta: "IA · só extração" },
  { label: "Conferindo fontes oficiais", meta: "Receita · BCB · Leis" },
  { label: "Traduzindo para português simples", meta: "revisado por regras" },
] as const;

const STEPS_EN = [
  { label: "Preparing photo", meta: "on your device" },
  { label: "Reading clauses and figures", meta: "AI · extraction only" },
  { label: "Checking official sources", meta: "Receita · BCB · Laws" },
  { label: "Writing plain-English summary", meta: "rule-checked" },
] as const;

interface LoadingViewProps {
  previewUrl: string | null;
  previewAlt: string;
  stage: "compressing" | "analyzing";
  onCancel: () => void;
}

export function LoadingView({ previewUrl, previewAlt, stage, onCancel }: LoadingViewProps) {
  const { isEn } = useLanguage();
  const steps = isEn ? STEPS_EN : STEPS_PT;
  const [analyzingStep, setAnalyzingStep] = useState(1);

  useEffect(() => {
    if (stage !== "analyzing") return;
    const t0 = window.setTimeout(() => setAnalyzingStep(1), 0);
    const t1 = window.setTimeout(() => setAnalyzingStep(2), 1800);
    const t2 = window.setTimeout(() => setAnalyzingStep(3), 4200);
    return () => {
      window.clearTimeout(t0);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [stage]);

  const stepIndex = stage === "compressing" ? 0 : analyzingStep;
  const progress = Math.round(((stepIndex + 0.5) / steps.length) * 100);

  return (
    <div className="flex flex-1 flex-col gap-5 pb-nav animate-fade-in">
      <ScreenHeader
        title={isEn ? "Reading your document" : "Lendo seu documento"}
        subtitle={isEn ? "Takes about 10 seconds. Keep this screen open." : "Leva uns 10 segundos. Pode deixar a tela aberta."}
        onBack={onCancel}
        backLabel={isEn ? "Cancel analysis" : "Cancelar análise"}
        actions={
          <button type="button" onClick={onCancel} className="pill-btn">
            <X aria-hidden className="size-4" />
            {isEn ? "Cancel" : "Cancelar"}
          </button>
        }
      />

      <div className="space-y-4 px-5">
        <div className="card-paper p-3">
          <div className="viewfinder relative h-56 w-full overflow-hidden rounded-[1.375rem] bg-panel p-5">
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt={previewAlt}
                className="h-full w-full rounded-lg object-cover object-top opacity-90"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-fog">
                <FileText aria-hidden className="size-14" />
              </div>
            )}
            <span
              aria-hidden
              className="absolute inset-x-3 h-10 -translate-y-1/2 bg-[linear-gradient(180deg,transparent,rgb(133_222_119/0.35)_50%,transparent)] animate-scan"
            >
              <span className="absolute inset-x-0 top-1/2 h-0.5 bg-lime shadow-[0_0_12px_2px_rgb(133_222_119/0.7)]" />
            </span>
          </div>

          <div className="space-y-2 px-2 pb-1 pt-4">
            <div className="flex items-center justify-between text-small">
              <span className="font-medium text-ink">{steps[stepIndex].label}...</span>
              <span className="font-semibold text-ink tabular-nums">{progress}%</span>
            </div>
            <div
              role="progressbar"
              aria-label={isEn ? "Analysis progress" : "Progresso da análise"}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              className="h-2.5 overflow-hidden rounded-full bg-card"
            >
              <div className="h-full rounded-full bg-panel transition-[width] duration-700 ease-out" style={{ width: `${progress}%` }} />
            </div>
          </div>
        </div>

        <section aria-live="polite" aria-label={isEn ? "Verification steps" : "Etapas da verificação"} className="panel p-3">
          <ol>
            {steps.map(({ label, meta }, index) => {
              const done = index < stepIndex;
              const current = index === stepIndex;
              return (
                <li
                  key={label}
                  className={`flex items-center gap-3.5 rounded-[1.125rem] p-2.5 transition-colors ${current ? "bg-panel-raised" : ""}`}
                >
                  <span
                    className={`flex size-9 shrink-0 items-center justify-center rounded-full ${
                      done ? "bg-lime text-ink" : current ? "bg-card text-ink animate-pulse-ring" : "border border-white/15 text-fog-dark"
                    }`}
                  >
                    {done ? (
                      <Check aria-hidden className="size-4 stroke-[3]" />
                    ) : current ? (
                      <Loader2 aria-hidden className="size-4 animate-spin" />
                    ) : (
                      <span className="text-meta font-medium">{index + 1}</span>
                    )}
                  </span>
                  <span className={`min-w-0 flex-1 text-small font-medium ${done || current ? "text-snow" : "text-fog-dark"}`}>
                    {label}
                    {done ? <span className="sr-only"> (concluído)</span> : current ? <span className="sr-only"> (em andamento)</span> : null}
                  </span>
                  <span className="shrink-0 text-meta text-fog-dark">{meta}</span>
                </li>
              );
            })}
          </ol>
        </section>

        <p className="px-2 text-center text-meta text-fog">
          {isEn
            ? "Your photo is read in memory only and discarded right after."
            : "Sua foto é lida só na memória e descartada logo depois."}
        </p>
      </div>
    </div>
  );
}
