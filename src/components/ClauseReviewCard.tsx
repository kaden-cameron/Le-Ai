"use client";

import { useId, useState } from "react";
import { BookOpen, ChevronDown, Quote, Scale } from "lucide-react";
import { StatusChip } from "@/components/ui";
import { useLanguage } from "@/lib/languageStore";
import type { PlainClauseExplanation } from "@/types/analysis";

interface ClauseReviewCardProps {
  clause: PlainClauseExplanation;
  index: number;
  open: boolean;
  onToggle: () => void;
}

/** Strips the fixed "Em palavras simples:" / "In plain words:" lead-in, which the card already shows as a label. */
function stripLead(text: string): string {
  return text.replace(/^(em palavras simples|in (plain|simple) words|simply put):\s*/i, "");
}

export function ClauseReviewCard({ clause, index, open, onToggle }: ClauseReviewCardProps) {
  const { isEn } = useLanguage();
  const [selectedTerm, setSelectedTerm] = useState<string | null>(null);
  const activeGlossary = clause.glossary.find((item) => item.term === selectedTerm) ?? null;
  const detailsId = useId();

  const strong = clause.statusBadge === "Vale revisar com atenção";
  const badgeText = isEn
    ? strong
      ? "Review carefully"
      : "Worth clarifying"
    : clause.statusBadge;

  return (
    <article
      className={`overflow-hidden rounded-card shadow-card transition-colors ${open ? "bg-paper" : "bg-card"} text-ink`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={detailsId}
        className="flex w-full flex-col gap-3 p-5 text-left"
      >
        <span className="flex w-full items-center gap-3">
          <span
            className={`flex size-11 shrink-0 items-center justify-center rounded-full text-body font-semibold ${
              strong ? "bg-panel text-lime" : "bg-bubble text-ink"
            }`}
          >
            {index + 1}
          </span>
          <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
            <span className="block max-w-full truncate font-semibold">{clause.clauseLabel}</span>
            <StatusChip tone={strong ? "coral" : "lime"}>{badgeText}</StatusChip>
          </span>
        </span>

        <span className="text-body leading-relaxed">{stripLead(clause.plainPortuguese)}</span>

        <span className="flex items-center justify-between gap-2 border-t border-line-dark pt-3 text-small font-medium text-ink-muted">
          <span>
            {open
              ? isEn ? "Hide details" : "Ocultar detalhes"
              : isEn ? "Why it matters · original quote" : "Por que importa · texto original"}
          </span>
          <ChevronDown aria-hidden className={`size-5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
        </span>
      </button>

      {open ? (
        <div id={detailsId} className="space-y-4 px-5 pb-5 animate-fade-in">
          <div className="rounded-[1.25rem] bg-panel p-4 text-snow">
            <p className="text-meta font-semibold uppercase tracking-wide text-lime">
              {isEn ? "Why it matters" : "Por que importa"}
            </p>
            <p className="mt-1.5 text-small text-fog">{clause.whyItMattersForHomeOrBudget}</p>
          </div>

          <figure className="space-y-2">
            <figcaption className="inline-flex items-center gap-1.5 text-meta font-medium text-ink-muted">
              <Quote aria-hidden className="size-3.5" />
              {isEn ? "Original quote found" : "Texto original encontrado"}
            </figcaption>
            <blockquote className="rounded-[1.25rem] bg-card px-4 py-3 text-small italic text-ink">
              “{clause.originalQuote}”
            </blockquote>
          </figure>

          {clause.glossary.length > 0 ? (
            <div className="space-y-2.5">
              <p className="inline-flex items-center gap-1.5 text-meta font-medium text-ink-muted">
                <BookOpen aria-hidden className="size-3.5" />
                {isEn ? "Tricky terms · tap to understand" : "Palavras difíceis · toque para entender"}
              </p>
              <div className="flex flex-wrap gap-2">
                {clause.glossary.map((item) => {
                  const active = item.term === selectedTerm;
                  return (
                    <button
                      key={item.term}
                      type="button"
                      onClick={() => setSelectedTerm(active ? null : item.term)}
                      aria-expanded={active}
                      className={`min-h-11 rounded-pill px-4 text-small font-medium transition-colors ${
                        active ? "bg-panel text-lime" : "bg-bubble text-ink hover:bg-card-soft"
                      }`}
                    >
                      {item.term}
                    </button>
                  );
                })}
              </div>
              {activeGlossary ? (
                <div className="rounded-[1.25rem] border border-line-dark bg-paper p-3.5 text-small animate-fade-in">
                  <p className="font-semibold">{activeGlossary.term}</p>
                  <p className="mt-0.5 text-ink-muted">{activeGlossary.simpleExplanation}</p>
                </div>
              ) : null}
            </div>
          ) : null}

          {clause.relatedSourceCitations.length > 0 ? (
            <div className="space-y-2 pt-1">
              <div aria-hidden className="dash-line h-px" />
              <p className="inline-flex items-center gap-1.5 pt-1 text-meta font-medium text-ink-muted">
                <Scale aria-hidden className="size-3.5" />
                {isEn ? "Sources linked to this point" : "Fontes ligadas a este ponto"}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {clause.relatedSourceCitations.map((citation) => (
                  <span key={citation} className="rounded-pill bg-card px-3 py-1 text-meta text-ink">
                    {citation}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
