"use client";

import { useState } from "react";
import { Check, Copy, MessageCircle, Phone } from "lucide-react";
import { ExternalLink, telHref } from "@/components/ui";
import { localizeActionStep, PROFESSIONAL_REFERRAL_NOTICE_EN } from "@/data/content_en";
import { useLanguage } from "@/lib/languageStore";
import { PROFESSIONAL_REFERRAL_NOTICE } from "@/lib/plainOrientation";
import type { ActionStep } from "@/types/analysis";

interface NextStepsCardProps {
  steps: readonly ActionStep[];
  copyableSummary: string;
  referralNotice: string;
}

export function NextStepsCard({ steps, copyableSummary, referralNotice }: NextStepsCardProps) {
  const { isEn } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(copyableSummary);
      setCopyFailed(false);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setCopyFailed(true);
    }
  };

  return (
    <div className="space-y-4">
      <section aria-labelledby="steps-heading" className="panel p-4">
        <div className="mb-2 flex items-baseline justify-between gap-3 px-1">
          <h2 id="steps-heading" className="text-lg font-light text-snow">
            {isEn ? "Step by step" : "Passo a passo"}
          </h2>
          <span className="text-[1.75rem] font-light leading-none text-snow">{steps.length}</span>
        </div>

        <ol className="relative">
          {steps.map((original, index) => {
            const step = localizeActionStep(original, isEn);
            const last = index === steps.length - 1;
            return (
              <li key={`${step.title}-${index}`} className="relative flex gap-3.5 pb-4 last:pb-1">
                {!last ? <span aria-hidden className="absolute left-[1.375rem] top-12 bottom-0 w-px bg-white/15" /> : null}
                <span
                  className={`relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full text-body font-semibold ${
                    index === 0 ? "bg-lime text-ink" : "bg-bubble text-ink"
                  }`}
                >
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1 space-y-1.5 pt-1.5">
                  <h3 className="font-medium leading-snug text-snow">{step.title}</h3>
                  <p className="text-small text-fog">{step.description}</p>
                  {step.phone || step.url ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {step.phone ? (
                        <a
                          href={telHref(step.phone)}
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-pill bg-lime px-4 text-small font-semibold text-ink"
                        >
                          <Phone aria-hidden className="size-4" />
                          {isEn ? `Call ${step.phone}` : `Ligar ${step.phone}`}
                        </a>
                      ) : null}
                      {step.url ? (
                        <ExternalLink
                          href={step.url}
                          className="min-h-11 rounded-pill bg-card px-4 text-small font-medium text-ink"
                        >
                          {step.institutionName ?? (isEn ? "Official site" : "Site oficial")}
                        </ExternalLink>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="summary-heading" className="card-paper space-y-3.5 p-5">
        <div>
          <h2 id="summary-heading" className="text-lg font-medium text-ink">
            {isEn ? "Ready-to-share summary" : "Resumo pronto para levar"}
          </h2>
          <p className="text-small text-ink-muted">
            {isEn
              ? "Show at Procon, the Public Defender, or send to someone you trust."
              : "Mostre no Procon, na Defensoria ou mande para alguém de confiança."}
          </p>
        </div>

        <p className="max-h-36 overflow-y-auto whitespace-pre-line rounded-[1.125rem] bg-card p-3.5 text-small text-ink">
          {copyableSummary}
        </p>

        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={handleCopy} className="btn-primary min-h-13 px-3 text-body">
            {copied ? <Check aria-hidden className="size-5" /> : <Copy aria-hidden className="size-5" />}
            {copied ? (isEn ? "Copied!" : "Copiado!") : isEn ? "Copy" : "Copiar"}
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(copyableSummary)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary min-h-13 bg-panel px-3 text-body text-snow hover:bg-panel-raised"
          >
            <MessageCircle aria-hidden className="size-5" />
            WhatsApp
            <span className="sr-only">{isEn ? " (opens in new tab)" : " (abre em nova aba)"}</span>
          </a>
        </div>
        <p role="status" aria-live="polite" className="sr-only">
          {copied ? (isEn ? "Summary copied." : "Resumo copiado.") : ""}
        </p>
        {copyFailed ? (
          <p className="text-small text-risk-high-ink">
            {isEn
              ? "Could not copy. Select the text above and copy it manually."
              : "Não foi possível copiar. Selecione o texto acima e copie manualmente."}
          </p>
        ) : null}

        <p className="text-meta text-ink-muted">
          {isEn && referralNotice === PROFESSIONAL_REFERRAL_NOTICE ? PROFESSIONAL_REFERRAL_NOTICE_EN : referralNotice}
        </p>
      </section>
    </div>
  );
}
