"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/languageStore";
import type { DeterministicRiskResult } from "@/types/analysis";

const LEVEL_STROKE: Record<DeterministicRiskResult["level"], string> = {
  low: "var(--color-risk-low)",
  moderate: "var(--color-risk-moderate)",
  high: "var(--color-risk-high)",
};

export const LEVEL_SHORT_LABEL: Record<DeterministicRiskResult["level"], string> = {
  low: "Atenção baixa",
  moderate: "Atenção moderada",
  high: "Atenção alta",
};

export const LEVEL_SHORT_LABEL_EN: Record<DeterministicRiskResult["level"], string> = {
  low: "Low attention",
  moderate: "Moderate attention",
  high: "High attention",
};

/** Gap between the score arc and the remaining track, in path-length units (of 100). */
const GAP = 3;
const ARC = "M 20 110 A 90 90 0 0 1 200 110";

function useCountUp(target: number, durationMs = 1100): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = requestAnimationFrame(() => setValue(target));
      return () => cancelAnimationFrame(id);
    }
    let frame = 0;
    const start = performance.now() + 150;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / durationMs));
      setValue(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, durationMs]);
  return value;
}

/** Semicircle gauge (0–100) in the style of the reference "Security status" card. */
export function AttentionGauge({ score, level }: Pick<DeterministicRiskResult, "score" | "level">) {
  const { isEn } = useLanguage();
  const value = Math.max(0, Math.min(100, Math.round(score)));
  const shown = useCountUp(value);
  const trackLength = Math.max(0, 100 - value - (value > 0 ? GAP : 0));
  const levelLabel = isEn ? LEVEL_SHORT_LABEL_EN[level] : LEVEL_SHORT_LABEL[level];

  return (
    <div
      role="img"
      aria-label={isEn ? `Attention score: ${value} out of 100. ${levelLabel}.` : `Pontuação de atenção: ${value} de 100. ${levelLabel}.`}
      className="relative mx-auto w-full max-w-[17rem]"
    >
      <svg viewBox="0 0 220 124" className="w-full" aria-hidden>
        {trackLength > 0 ? (
          <path
            d={ARC}
            pathLength={100}
            fill="none"
            stroke="var(--color-panel)"
            strokeWidth="30"
            strokeLinecap="round"
            strokeDasharray={`${trackLength} 200`}
            strokeDashoffset={-(100 - trackLength)}
          />
        ) : null}
        {value > 0 ? (
          <path
            d={ARC}
            pathLength={100}
            fill="none"
            stroke={LEVEL_STROKE[level]}
            strokeWidth="30"
            strokeLinecap="round"
            strokeDasharray={`${value} 200`}
            className="animate-gauge-fill"
          />
        ) : null}
      </svg>
      <div aria-hidden className="absolute inset-x-0 bottom-0 flex flex-col items-center">
        <p className="text-[3.25rem] font-light leading-none tracking-tight text-ink tabular-nums">
          {shown}
          <span className="text-xl text-ink-muted">/100</span>
        </p>
        <p className="mt-1 text-small text-ink-muted">{levelLabel}</p>
      </div>
    </div>
  );
}
