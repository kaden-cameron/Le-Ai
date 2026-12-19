"use client";

import { useState } from "react";
import { ArrowRight, Check, EyeOff, Languages, Scale } from "lucide-react";
import { LanguageToggle } from "@/components/LanguageToggle";
import { BrandMark, IconCircle, Wordmark } from "@/components/ui";
import { acceptDisclaimer } from "@/lib/disclaimerStore";
import { useLanguage } from "@/lib/languageStore";

const POINTS_PT = [
  {
    icon: Languages,
    title: "Traduz para português simples",
    text: "Contratos, cartões, contas de luz e avisos de corte, com contas e fontes oficiais.",
  },
  {
    icon: Scale,
    title: "Não é advogado",
    text: "Não dá parecer jurídico e não diz quem ganha na justiça.",
  },
  {
    icon: EyeOff,
    title: "Não guarda sua foto",
    text: "Lida só na memória. Cubra CPF, RG e dados bancários antes.",
  },
] as const;

const POINTS_EN = [
  {
    icon: Languages,
    title: "Translates into plain language",
    text: "Contracts, store cards, utility bills, and shutoff notices, with math and official Brazilian sources.",
  },
  {
    icon: Scale,
    title: "Not a lawyer",
    text: "Does not give legal advice or predict who wins in court.",
  },
  {
    icon: EyeOff,
    title: "Never saves your photo",
    text: "Read in memory only. Cover your CPF, ID, and bank details first.",
  },
] as const;

export function DisclaimerGate() {
  const [checked, setChecked] = useState(false);
  const { isEn } = useLanguage();
  const points = isEn ? POINTS_EN : POINTS_PT;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="disclaimer-title"
      aria-describedby="disclaimer-desc"
      className="flex min-h-dvh flex-1 flex-col animate-fade-in min-[30rem]:min-h-0"
    >
      <div className="flex-1 space-y-6 px-5 pb-6 pt-[max(env(safe-area-inset-top),1.5rem)]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BrandMark size={40} />
            <Wordmark className="text-2xl text-snow" />
          </div>
          <LanguageToggle />
        </div>

        <div className="space-y-2">
          <h1 id="disclaimer-title" className="text-[2.375rem] font-light leading-[1.08] tracking-tight text-snow">
            {isEn ? "Before you start" : "Antes de começar"}
          </h1>
          <p id="disclaimer-desc" className="text-body font-light text-fog">
            {isEn
              ? "Lê AÍ provides informational guidance to help you understand documents and find the right help."
              : "O Lê AÍ é uma orientação informativa para você entender documentos e buscar ajuda certa."}
          </p>
        </div>

        <ul className="panel space-y-1 p-2.5">
          {points.map(({ icon: Icon, title, text }, index) => (
            <li
              key={title}
              className="flex items-start gap-3.5 rounded-[1.25rem] p-3 animate-slide-up"
              style={{ animationDelay: `${120 + index * 90}ms` }}
            >
              <IconCircle tone={index === 1 ? "lime" : "bubble"}>
                <Icon aria-hidden className="size-5" />
              </IconCircle>
              <div className="min-w-0 space-y-0.5 pt-0.5">
                <h2 className="font-medium text-snow">{title}</h2>
                <p className="text-small text-fog-dark">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="sticky bottom-0 px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)]">
        <div className="card-paper space-y-4 p-5">
          <label className="flex cursor-pointer items-start gap-3.5 tap-target">
            <input
              type="checkbox"
              checked={checked}
              onChange={(event) => setChecked(event.target.checked)}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-[0.6rem] border-2 transition-colors peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-lime ${
                checked ? "border-panel bg-panel text-lime" : "border-ink-muted bg-paper text-transparent"
              }`}
            >
              <Check className="size-4 stroke-[3]" />
            </span>
            <span className="text-body font-medium text-ink">
              {isEn
                ? "I understand that Lê AÍ is informational and does not replace a lawyer."
                : "Entendi que o Lê AÍ é informativo e não substitui um advogado."}
            </span>
          </label>

          <button
            type="button"
            disabled={!checked}
            onClick={() => acceptDisclaimer()}
            className="btn-primary w-full text-body disabled:bg-card disabled:text-ink-muted disabled:opacity-100"
          >
            {isEn ? "I understand and agree · Continue" : "Entendi e concordo · Continuar"}
            <ArrowRight aria-hidden className="size-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
