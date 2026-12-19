"use client";

import { useState, useSyncExternalStore } from "react";
import { Building2, Check, ChevronDown, Landmark, MessageSquareWarning, Percent, Scale, ShieldAlert, Sparkles, Trash2 } from "lucide-react";
import legalRulesData from "@/data/legal_rules.json";
import { useAuthAvailable } from "@/components/AuthAvailability";
import { AuthControl } from "@/components/AuthControl";
import { ByokPanel } from "@/components/ByokPanel";
import { LanguageToggle } from "@/components/LanguageToggle";
import { IconCircle, LegalFooter, ListPanel, ScreenHeader, StatStrip, StatusChip } from "@/components/ui";
import { communityStore } from "@/lib/communityStore";
import { resetDisclaimer } from "@/lib/disclaimerStore";
import { useLanguage } from "@/lib/languageStore";
import { BCB_COMPLAINTS_META, COMPLAINTS_SNAPSHOT_META, LEGAL_VALIDATION } from "@/lib/sourceMatcher";
import type { LegalRulesFile } from "@/types/analysis";
import { LEGAL_FOOTER_PTBR } from "@/types/analysis";

const LEGAL_META = legalRulesData as LegalRulesFile;

const LIFECYCLE_QA = [
  {
    q: "Onde vai a imagem do documento?",
    a: "Enviada temporariamente em memória para o servidor da aplicação (Vercel) e processada pela API do Google Gemini apenas para leitura do texto.",
  },
  {
    q: "Quem tem acesso?",
    a: "A equipe Lê AÍ não armazena nem visualiza seus documentos. Como este é um protótipo experimental usando API gratuita de IA, recomendamos cobrir CPF, RG, endereço completo e dados bancários antes de fotografar.",
  },
  {
    q: "Por quanto tempo fica guardado?",
    a: "0 segundos nos nossos servidores (nenhum banco de dados de documentos). No seu celular, o resultado fica apenas na memória da aba atual.",
  },
  {
    q: "Como posso apagar?",
    a: "Toque em “Apagar” no topo do resultado, feche a aba do navegador, ou use o botão abaixo para limpar também os dados locais deste celular.",
  },
  {
    q: "Preciso criar conta?",
    a: "Não. A conta é opcional: sem entrar, você usa o app inteiro. A conta (feita pelo serviço Clerk) serve só para guardar sua própria chave da API Gemini. Seus documentos e análises nunca ficam ligados à conta.",
  },
  {
    q: "Como minha chave Gemini é guardada?",
    a: "Criptografada (AES-256-GCM) com um segredo que só o servidor conhece, nos dados privados da sua conta no Clerk. Nunca fica no celular e o navegador só vê o começo e o fim dela. Ela é usada só nas suas análises e na leitura em voz alta. Se sua chave falhar, avisamos você em vez de usar a chave compartilhada. Você pode apagá-la a qualquer momento.",
  },
] as const;

const DATA_SOURCES = [
  {
    icon: Building2,
    name: "BrasilAPI · Receita Federal",
    mode: "Ao vivo",
    detail: "Situação cadastral, tempo de abertura e atividade (CNAE) da empresa citada no documento.",
  },
  {
    icon: Percent,
    name: "Banco Central · SGS 25477",
    mode: "Ao vivo",
    detail: "Taxa média mensal do cartão de crédito rotativo para comparar com a proposta fotografada.",
  },
  {
    icon: MessageSquareWarning,
    name: BCB_COMPLAINTS_META.sourceName,
    mode: BCB_COMPLAINTS_META.snapshotPeriod,
    detail: BCB_COMPLAINTS_META.methodologyNote,
  },
  {
    icon: MessageSquareWarning,
    name: COMPLAINTS_SNAPSHOT_META.sourceName,
    mode: COMPLAINTS_SNAPSHOT_META.snapshotPeriod,
    detail: COMPLAINTS_SNAPSHOT_META.methodologyNote,
  },
  {
    icon: Scale,
    name: "Planalto · leis federais",
    mode: `Revisado ${LEGAL_META.lastReviewed}`,
    detail: "CDC, Código Civil, Lei do Inquilinato, Lei de Direitos Autorais, Tarifa Social (Lei 15.235/2025) e Lei 14.300/2022, separados das demais fontes.",
  },
  {
    icon: Landmark,
    name: "ANEEL, Procon-SP, Defensoria",
    mode: `Revisado ${LEGAL_META.lastReviewed}`,
    detail: "REN ANEEL nº 1.000/2021 e canais públicos gratuitos de orientação.",
  },
  {
    icon: ShieldAlert,
    name: "Status de validação jurídica",
    mode: LEGAL_VALIDATION.statusLabelPtBr,
    detail: `${LEGAL_VALIDATION.whatWasDonePtBr} ${LEGAL_VALIDATION.nextStepPtBr}`,
  },
] as const;

const LIFECYCLE_QA_EN = [
  {
    q: "Where does the document photo go?",
    a: "Sent temporarily in memory to the app server (Vercel) and processed by the Google Gemini API solely to read the text.",
  },
  {
    q: "Who has access?",
    a: "The Lê AÍ team does not store or view your documents. Because this is an experimental prototype using a free AI API, we recommend covering your CPF, ID, full address, and bank details before taking a photo.",
  },
  {
    q: "How long is it kept?",
    a: "0 seconds on our servers (no document database). On your phone, the result lives only in the current tab's memory.",
  },
  {
    q: "How can I erase it?",
    a: "Tap “Erase” at the top of the result, close the browser tab, or use the button below to also clear local data on this device.",
  },
  {
    q: "Do I need an account?",
    a: "No. Accounts are optional: you can use the whole app without signing in. An account (run by the Clerk service) only stores your own Gemini API key. Your documents and analyses are never linked to the account.",
  },
  {
    q: "How is my Gemini key stored?",
    a: "Encrypted (AES-256-GCM) with a secret only the server knows, in your Clerk account's private data. It never stays on the phone and the browser only sees its first and last characters. It is used only for your analyses and read-aloud. If your key fails, we tell you instead of using the shared key. You can delete it at any time.",
  },
] as const;

const DATA_SOURCES_EN = [
  {
    icon: Building2,
    name: "BrasilAPI · Receita Federal",
    mode: "Live",
    detail: "Registration status, company age, and main activity (CNAE) of the company cited in the document.",
  },
  {
    icon: Percent,
    name: "Central Bank · SGS 25477",
    mode: "Live",
    detail: "Average monthly revolving credit card rate to compare against the photographed proposal.",
  },
  {
    icon: MessageSquareWarning,
    name: "Central Bank · Complaint Ranking",
    mode: BCB_COMPLAINTS_META.snapshotPeriod,
    detail: "Official quarterly ranking of upheld complaints per million clients at financial institutions.",
  },
  {
    icon: MessageSquareWarning,
    name: "Senacon · Procons (Sindec)",
    mode: COMPLAINTS_SNAPSHOT_META.snapshotPeriod,
    detail: "Official bulletin of consumer demands registered at Procons nationwide.",
  },
  {
    icon: Scale,
    name: "Planalto · federal laws",
    mode: `Reviewed ${LEGAL_META.lastReviewed}`,
    detail: "Consumer Code (CDC), Civil Code, Tenancy Law, Copyright Law, Social Electricity Tariff (Law 15.235/2025), and Law 14.300/2022, kept separate from other sources.",
  },
  {
    icon: Landmark,
    name: "ANEEL, Procon-SP, Public Defender",
    mode: `Reviewed ${LEGAL_META.lastReviewed}`,
    detail: "ANEEL Resolution 1.000/2021 and free public guidance channels.",
  },
  {
    icon: ShieldAlert,
    name: "Legal validation status",
    mode: LEGAL_VALIDATION.statusLabelEn,
    detail: `${LEGAL_VALIDATION.whatWasDoneEn} ${LEGAL_VALIDATION.nextStepEn}`,
  },
] as const;

const LEGAL_FOOTER_EN =
  "Lê AÍ is informational and does not replace a lawyer, Public Defender, or Procon.";

interface PrivacyAndSourcesViewProps {
  onEraseLocalData: (alsoResetDisclaimer: boolean) => void;
}

export function PrivacyAndSourcesView({ onEraseLocalData }: PrivacyAndSourcesViewProps) {
  const { isEn } = useLanguage();
  const authAvailable = useAuthAvailable();
  const [alsoResetDisclaimer, setAlsoResetDisclaimer] = useState(false);
  const community = useSyncExternalStore(
    communityStore.subscribe,
    communityStore.getSnapshot,
    communityStore.getServerSnapshot,
  );

  const handleClear = () => {
    communityStore.clear();
    if (alsoResetDisclaimer) resetDisclaimer();
    onEraseLocalData(alsoResetDisclaimer);
  };

  return (
    <div className="flex flex-1 flex-col gap-5 pb-nav animate-fade-in">
      <ScreenHeader
        leading={<StatusChip tone="dark">{isEn ? "Your data protected" : "Seus dados protegidos"}</StatusChip>}
        actions={
          <>
            <LanguageToggle />
            <AuthControl />
          </>
        }
        title={isEn ? "Privacy" : "Privacidade"}
        subtitle={
          isEn
            ? "What happens to your photo and where our information comes from."
            : "O que acontece com sua foto e de onde vêm as informações."
        }
      />

      <StatStrip
        label={isEn ? "Privacy summary" : "Resumo de privacidade"}
        items={
          isEn
            ? [
                { label: "Photos saved", value: "0", tone: "lime", weight: 1.1 },
                { label: "Database", value: "None", tone: "dark", weight: 1.2 },
                { label: "Cost", value: "R$ 0", tone: "outline", weight: 0.9 },
              ]
            : [
                { label: "Fotos guardadas", value: "0", tone: "lime", weight: 1.1 },
                { label: "Banco de dados", value: "Nenhum", tone: "dark", weight: 1.2 },
                { label: "Custo", value: "R$ 0", tone: "outline", weight: 0.9 },
              ]
        }
      />

      <div className="space-y-4 px-5">
        <section aria-labelledby="lifecycle-heading" className="card overflow-hidden">
          <h2 id="lifecycle-heading" className="px-5 pb-2 pt-5 text-xl font-light text-ink">
            {isEn ? "Your data, step by step" : "Seus dados, passo a passo"}
          </h2>
          <div className="divide-y divide-line-dark">
            {(isEn ? LIFECYCLE_QA_EN : LIFECYCLE_QA).map(({ q, a }, index) => (
              <details key={q} className="group" open={index === 0}>
                <summary className="flex min-h-14 items-center justify-between gap-3 px-5 py-3 font-medium text-ink">
                  {q}
                  <ChevronDown aria-hidden className="size-5 shrink-0 text-ink-muted transition-transform group-open:rotate-180" />
                </summary>
                <p className="px-5 pb-4 text-small text-ink-muted">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {authAvailable ? <ByokPanel /> : null}

        <section aria-labelledby="clear-heading" className="card-paper space-y-4 p-5">
          <div className="flex items-start gap-3.5">
            <IconCircle tone="dark">
              <Trash2 aria-hidden className="size-5" />
            </IconCircle>
            <div className="space-y-0.5">
              <h2 id="clear-heading" className="font-semibold text-ink">
                {isEn ? "Erase data from this device" : "Apagar dados deste celular"}
              </h2>
              <p className="text-small text-ink-muted">
                {isEn
                  ? `Clears the open analysis and ${community.localCommentCount} of your Community comment(s).`
                  : `Limpa a análise aberta e ${community.localCommentCount} comentário(s) seus da Comunidade.`}
              </p>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-3 text-small text-ink tap-target">
            <input
              type="checkbox"
              checked={alsoResetDisclaimer}
              onChange={(event) => setAlsoResetDisclaimer(event.target.checked)}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className={`flex size-6 shrink-0 items-center justify-center rounded-[0.5rem] border-2 transition-colors peer-focus-visible:outline-3 peer-focus-visible:outline-lime ${
                alsoResetDisclaimer ? "border-panel bg-panel text-lime" : "border-ink-muted text-transparent"
              }`}
            >
              <Check className="size-3.5 stroke-[3]" />
            </span>
            <span>{isEn ? "Show the initial notice again" : "Mostrar de novo o aviso inicial"}</span>
          </label>

          <button type="button" onClick={handleClear} className="btn-primary w-full">
            <Trash2 aria-hidden className="size-5" />
            {isEn ? "Erase all local data" : "Apagar todos os dados locais"}
          </button>
        </section>

        <ListPanel id="registry-heading" title={isEn ? "Sources used" : "Fontes usadas"} counter={DATA_SOURCES.length}>
          <p className="-mt-2 mb-2 text-meta text-fog-dark">
            {isEn ? "Public APIs and open data only · no web scraping" : "Só APIs públicas e dados abertos · sem raspagem de sites"}
          </p>
          <ul className="space-y-1">
            {(isEn ? DATA_SOURCES_EN : DATA_SOURCES).map(({ icon: Icon, name, mode, detail }) => (
              <li key={name} className="flex items-start gap-3 rounded-[1.125rem] py-2.5">
                <IconCircle size="sm" tone={mode === "Ao vivo" || mode === "Live" ? "lime" : "bubble"}>
                  <Icon aria-hidden className="size-4" />
                </IconCircle>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="min-w-0 text-small font-medium text-snow">{name}</p>
                    <span className="max-w-[45%] text-right text-meta text-fog-dark">{mode}</span>
                  </div>
                  <p className="text-meta text-fog-dark">{detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </ListPanel>

        <section className="flex items-start gap-3.5 rounded-card border border-white/20 p-5">
          <Sparkles aria-hidden className="mt-0.5 size-5 shrink-0 text-lime" />
          <div className="space-y-1">
            <h2 className="font-medium text-snow">{isEn ? "Free prototype · Team K-MAP" : "Protótipo gratuito · Team K-MAP"}</h2>
            <p className="text-small text-fog">
              {isEn
                ? "Runs at zero cost with free hosting and AI, public Brazilian APIs, and your device's built-in voice. Built for public interest and community partnerships in Perus and São Paulo."
                : "Roda sem custo com hospedagem e IA gratuitas, APIs públicas brasileiras e a voz do próprio celular. Feito para interesse público e parcerias comunitárias em Perus e São Paulo."}
            </p>
          </div>
        </section>
      </div>

      <LegalFooter>{isEn ? LEGAL_FOOTER_EN : LEGAL_FOOTER_PTBR}</LegalFooter>
    </div>
  );
}
