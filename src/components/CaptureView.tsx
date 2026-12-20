"use client";

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { SignInButton, useAuth } from "@clerk/nextjs";
import { AlertCircle, ArrowRight, Camera, FileSearch, FlaskConical, Image as ImageIcon, KeyRound, Landmark, LoaderCircle, Lock, LogIn, ShieldAlert, X } from "lucide-react";
import { DEMO_SAMPLES, type DemoSampleId } from "@/data/demo_samples";
import { useAuthAvailable } from "@/components/AuthAvailability";
import { AuthControl } from "@/components/AuthControl";
import { ByokPanel } from "@/components/ByokPanel";
import { LanguageToggle } from "@/components/LanguageToggle";
import { BrandMark, IconCircle, ListPanel, ScreenHeader, Wordmark } from "@/components/ui";
import { useLanguage } from "@/lib/languageStore";
import { LEGAL_FOOTER_PTBR } from "@/types/analysis";

const TestLibrarySheet = lazy(() => import("@/components/TestLibrarySheet"));

const DOC_KINDS_PT = ["Contratos", "Cartão de loja", "Conta de luz", "Aviso de corte", "Aluguel"] as const;
const DOC_KINDS_EN = ["Contracts", "Store cards", "Electric bills", "Shutoff notices", "Rent"] as const;

const HOW_IT_WORKS_PT = [
  { icon: Camera, title: "Você fotografa", meta: "1 foto" },
  { icon: FileSearch, title: "A IA lê o texto e os valores", meta: "~10 s" },
  { icon: Landmark, title: "Conferimos com fontes oficiais", meta: "Leis, BCB, Receita" },
] as const;

const HOW_IT_WORKS_EN = [
  { icon: Camera, title: "You take a photo", meta: "1 photo" },
  { icon: FileSearch, title: "AI reads clauses & figures", meta: "~10 s" },
  { icon: Landmark, title: "We check official sources", meta: "Laws, BCB, Receita" },
] as const;

const DEMO_EN: Record<DemoSampleId, { chipLabel: string; description: string }> = {
  demo_music_contract: {
    chipLabel: "Music contract",
    description: "Revenue target that bills you up to R$ 20,000, unpaid extra tasks and a 24-month term.",
  },
  demo_store_card: {
    chipLabel: "Store credit card",
    description: "18.9% a month revolving interest, hidden total cost and a monthly fee in the fine print.",
  },
  demo_energy_solar: {
    chipLabel: "Power & solar notice",
    description: "Usage dispute after installing solar, a TOI, a R$ 5,870 charge and a shutoff threat.",
  },
};

const LEGAL_FOOTER_EN =
  "Lê AÍ is informational and does not replace a lawyer, Public Defender, or Procon.";

interface CaptureViewProps {
  onSelectFile: (file: File) => void;
  onSelectDemo: (id: DemoSampleId) => void;
  onSelectTestDocument: (id: string) => void;
  errorMessage: string | null;
  onDismissError: () => void;
}

type CaptureGate = "loading" | "unavailable" | "sign_in_required" | "key_required" | "ready";

interface ByokStatusResponse {
  available: boolean;
  signedIn: boolean;
  hasKey: boolean;
  unreadable?: boolean;
}

export function CaptureView(props: CaptureViewProps) {
  return useAuthAvailable() ? <ClerkCaptureView {...props} /> : <CaptureViewContent {...props} gate="unavailable" />;
}

function ClerkCaptureView(props: CaptureViewProps) {
  const { isLoaded, isSignedIn } = useAuth();
  const [byokStatus, setByokStatus] = useState<ByokStatusResponse | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const onUpdated = () => setRefreshTick((tick) => tick + 1);
    window.addEventListener("byok-updated", onUpdated);
    return () => window.removeEventListener("byok-updated", onUpdated);
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setByokStatus({ available: true, signedIn: false, hasKey: false });
      return;
    }
    let cancelled = false;
    fetch("/api/byok", { cache: "no-store" })
      .then(async (response) => (response.ok ? ((await response.json()) as ByokStatusResponse) : null))
      .catch(() => null)
      .then((next) => {
        if (!cancelled) setByokStatus(next);
      });
    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn, refreshTick]);

  let gate: CaptureGate = "loading";
  if (isLoaded) {
    if (!isSignedIn) {
      gate = "sign_in_required";
    } else if (byokStatus === null) {
      gate = "loading";
    } else if (!byokStatus.available) {
      gate = "unavailable";
    } else if (!byokStatus.hasKey || byokStatus.unreadable) {
      gate = "key_required";
    } else {
      gate = "ready";
    }
  }

  return <CaptureViewContent {...props} gate={gate} />;
}

function CaptureViewContent({
  onSelectFile,
  onSelectDemo,
  onSelectTestDocument,
  errorMessage,
  onDismissError,
  gate,
}: CaptureViewProps & { gate: CaptureGate }) {
  const { isEn } = useLanguage();
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const closeLibrary = useCallback(() => setLibraryOpen(false), []);
  const docKinds = isEn ? DOC_KINDS_EN : DOC_KINDS_PT;
  const howItWorks = isEn ? HOW_IT_WORKS_EN : HOW_IT_WORKS_PT;
  const canAnalyze = gate === "ready";

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file && canAnalyze) onSelectFile(file);
  };

  return (
    <div className="flex flex-1 flex-col gap-5 pb-nav animate-fade-in">
      <ScreenHeader
        leading={
          <div className="flex items-center gap-2.5">
            <BrandMark size={44} />
            <Wordmark className="text-2xl text-snow" />
          </div>
        }
        actions={
          <>
            <LanguageToggle />
            <AuthControl />
          </>
        }
        title={isEn ? "What shall we read today?" : "O que vamos ler hoje?"}
        subtitle={isEn ? "Understand your rights. Protect your home." : "Entenda seus direitos. Proteja seu lar."}
      />

      <div className="space-y-5 px-5">
        {errorMessage ? (
          <div role="alert" className="card-paper flex items-start gap-3 p-4 ring-2 ring-risk-high animate-slide-up">
            <AlertCircle aria-hidden className="mt-0.5 size-5 shrink-0 text-risk-high-ink" />
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="font-semibold text-risk-high-ink">{isEn ? "Could not analyze" : "Não foi possível analisar"}</p>
              <p className="text-small text-ink">{errorMessage}</p>
            </div>
            <button type="button" onClick={onDismissError} className="icon-btn size-10" aria-label={isEn ? "Dismiss notice" : "Fechar aviso"}>
              <X aria-hidden className="size-4" />
            </button>
          </div>
        ) : null}

        {/* Main capture card */}
        {gate === "loading" ? (
          <section aria-labelledby="capture-heading" className="card-paper flex flex-col items-center justify-center gap-3 p-8 text-center animate-slide-up">
            <LoaderCircle aria-hidden className="size-7 animate-spin text-ink-muted" />
            <p id="capture-heading" className="text-small text-ink-muted">
              {isEn ? "Checking your account and Gemini key…" : "Verificando sua conta e chave Gemini…"}
            </p>
          </section>
        ) : gate === "unavailable" ? (
          <section aria-labelledby="capture-heading" className="card-paper space-y-3 p-5 animate-slide-up">
            <div className="flex items-start gap-3">
              <IconCircle tone="dark">
                <Lock aria-hidden className="size-5" />
              </IconCircle>
              <div className="space-y-1">
                <h2 id="capture-heading" className="font-semibold text-ink">
                  {isEn ? "Document analysis unavailable" : "Análise de documentos indisponível"}
                </h2>
                <p className="text-small text-ink-muted">
                  {isEn
                    ? "Sign-in and personal Gemini API keys are not enabled on this server yet."
                    : "Contas e chaves pessoais da API Gemini ainda não estão ativadas neste servidor."}
                </p>
              </div>
            </div>
          </section>
        ) : gate === "sign_in_required" ? (
          <section aria-labelledby="capture-heading" className="card-paper space-y-4 p-5 animate-slide-up" data-testid="capture-login-gate">
            <div className="flex items-start gap-3.5">
              <IconCircle tone="dark">
                <Lock aria-hidden className="size-5" />
              </IconCircle>
              <div className="space-y-1">
                <h2 id="capture-heading" className="font-semibold text-ink">
                  {isEn ? "Sign in to upload documents" : "Entre para enviar documentos"}
                </h2>
                <p className="text-small text-ink-muted">
                  {isEn
                    ? "You need to sign in and add your own Gemini API key before uploading or analyzing any document."
                    : "Você precisa entrar na sua conta e adicionar sua própria chave da API Gemini antes de enviar ou analisar documentos."}
                </p>
              </div>
            </div>
            <SignInButton mode="modal">
              <button type="button" className="btn-primary w-full">
                <LogIn aria-hidden className="size-5" />
                {isEn ? "Sign in to continue" : "Entrar para continuar"}
              </button>
            </SignInButton>
          </section>
        ) : gate === "key_required" ? (
          <div className="space-y-3 animate-slide-up" data-testid="capture-key-gate">
            <div className="card-paper flex items-start gap-3 p-4">
              <IconCircle tone="dark" size="sm">
                <KeyRound aria-hidden className="size-4" />
              </IconCircle>
              <div className="space-y-0.5">
                <p className="font-semibold text-ink">
                  {isEn ? "Add your Gemini API key to start" : "Adicione sua chave Gemini para começar"}
                </p>
                <p className="text-small text-ink-muted">
                  {isEn
                    ? "Document uploads and analyses stay locked until you save your own Gemini API key below."
                    : "O envio e a análise de documentos ficam bloqueados até você salvar sua própria chave da API Gemini abaixo."}
                </p>
              </div>
            </div>
            <ByokPanel headingId="capture-heading" />
          </div>
        ) : (
          <section aria-labelledby="capture-heading" className="card-paper space-y-4 p-4 animate-slide-up">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="viewfinder group relative flex h-44 w-full flex-col items-center justify-center gap-3 overflow-hidden rounded-[1.375rem] bg-panel text-snow"
              aria-describedby="capture-hint"
            >
              <span className="flex size-16 items-center justify-center rounded-full bg-lime text-ink shadow-[0_0_0_10px_rgb(133_222_119/0.12)] transition-transform group-active:scale-95 animate-float">
                <Camera aria-hidden className="size-7" />
              </span>
              <span id="capture-heading" className="text-lg font-medium">
                {isEn ? "Photograph document" : "Fotografar documento"}
              </span>
            </button>

            <p id="capture-hint" className="px-1 text-center text-small text-ink-muted">
              {isEn
                ? "Full-page photo, good lighting, and no glare."
                : "Foto da página inteira, com boa luz e sem reflexo."}
            </p>

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="sr-only"
              tabIndex={-1}
              aria-label={isEn ? "Take a photo of the document with rear camera" : "Tirar foto do documento com a câmera traseira"}
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="sr-only"
              tabIndex={-1}
              aria-label={isEn ? "Choose a document photo from gallery" : "Escolher foto do documento na galeria"}
            />

            <div className="grid grid-cols-2 gap-2.5">
              <button type="button" onClick={() => cameraInputRef.current?.click()} className="btn-primary px-3 text-body">
                <Camera aria-hidden className="size-5" />
                {isEn ? "Take photo" : "Tirar foto"}
              </button>
              <button type="button" onClick={() => galleryInputRef.current?.click()} className="btn-secondary px-3 text-body">
                <ImageIcon aria-hidden className="size-5" />
                {isEn ? "Gallery" : "Galeria"}
              </button>
            </div>

            <div className="flex items-start gap-2.5 rounded-[1.125rem] bg-card px-3.5 py-3">
              <ShieldAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-ink" />
              <p className="text-small text-ink">
                {isEn ? (
                  <>
                    <span className="font-semibold">Privacy tip:</span> cover your CPF, ID, or bank details before taking
                    the photo.
                  </>
                ) : (
                  <>
                    <span className="font-semibold">Dica de privacidade:</span> cubra seu CPF, RG ou dados bancários antes
                    de tirar a foto.
                  </>
                )}
              </p>
            </div>
          </section>
        )}

        <ul aria-label={isEn ? "Accepted documents" : "Documentos aceitos"} className="-mx-5 flex gap-2 overflow-x-auto px-5 no-scrollbar">
          {docKinds.map((kind) => (
            <li key={kind} className="shrink-0 rounded-pill border border-white/25 px-3.5 py-1.5 text-meta text-fog">
              {kind}
            </li>
          ))}
        </ul>
      </div>

      {/* 1-tap anonymized demo samples, as horizontal tiles */}
      <section aria-labelledby="demos-heading" className="space-y-3">
        <div className="flex items-end justify-between gap-3 px-6">
          <h2 id="demos-heading" className="text-[1.375rem] font-light tracking-tight text-snow">
            {isEn ? "No document? Try an example" : "Sem documento? Teste um exemplo"}
          </h2>
        </div>
        {!canAnalyze && gate !== "loading" ? (
          <p className="px-6 text-small text-fog">
            {gate === "sign_in_required"
              ? isEn
                ? "Sign in and add your Gemini API key above to run example analyses."
                : "Entre na sua conta e adicione sua chave Gemini acima para testar os exemplos."
              : gate === "key_required"
                ? isEn
                  ? "Save your Gemini API key above to run example analyses."
                  : "Salve sua chave Gemini acima para testar os exemplos."
                : isEn
                  ? "Example analyses are unavailable until sign-in and personal keys are enabled."
                  : "Os testes de exemplo ficam indisponíveis até contas e chave própria serem ativadas."}
          </p>
        ) : null}
        <ul className="flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-2 no-scrollbar">
          {DEMO_SAMPLES.map((sample, index) => (
            <li key={sample.id} className="w-[15.5rem] shrink-0 snap-start">
              <button
                type="button"
                disabled={!canAnalyze}
                onClick={() => onSelectDemo(sample.id)}
                className={`group flex h-full w-full flex-col overflow-hidden rounded-[1.5rem] text-left shadow-card transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${
                  index === 0 ? "bg-paper" : "bg-card"
                }`}
              >
                <span className="relative block h-28 overflow-hidden bg-panel">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={sample.previewImageDataUri}
                    alt=""
                    className="absolute inset-x-3 top-3 w-[calc(100%-1.5rem)] rounded-t-lg object-cover object-top shadow-lg transition-transform duration-300 group-hover:-translate-y-1"
                  />
                  <span className="absolute right-2.5 top-2.5 rounded-pill bg-panel/90 px-2.5 py-1 text-meta font-medium text-lime">
                    {isEn ? "Anonymous" : "Anônimo"}
                  </span>
                </span>
                <span className="flex flex-1 flex-col gap-1 p-4">
                  <span className="font-semibold text-ink">{isEn ? DEMO_EN[sample.id].chipLabel : sample.chipLabel}</span>
                  <span className="line-clamp-2 text-small text-ink-muted">{isEn ? DEMO_EN[sample.id].description : sample.description}</span>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-2 text-small font-semibold text-ink">
                    {isEn ? "Test now" : "Testar agora"}
                    <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="px-5">
          <button
            type="button"
            disabled={!canAnalyze}
            onClick={() => setLibraryOpen(true)}
            className="group flex w-full items-center gap-3.5 rounded-[1.5rem] bg-panel p-4 text-left transition-transform active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <IconCircle tone="lime" size="sm">
              <FlaskConical aria-hidden className="size-4" />
            </IconCircle>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-snow">
                {isEn ? "100-document test library" : "Biblioteca com 100 documentos de teste"}
              </span>
              <span className="block text-small text-fog">
                {isEn ? "Contracts, credit, power, water, rent & telecom" : "Contratos, crédito, luz, água, aluguel e telefonia"}
              </span>
            </span>
            <ArrowRight aria-hidden className="size-5 shrink-0 text-lime transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </section>

      {libraryOpen ? (
        <Suspense fallback={null}>
          <TestLibrarySheet
            onClose={closeLibrary}
            onSelect={(id) => {
              setLibraryOpen(false);
              onSelectTestDocument(id);
            }}
          />
        </Suspense>
      ) : null}

      <div className="space-y-5 px-5">
        <ListPanel id="how-heading" title={isEn ? "How it works" : "Como funciona"}>
          <ol className="space-y-1">
            {howItWorks.map(({ icon: Icon, title, meta }, index) => (
              <li key={title} className="flex items-center gap-3.5 rounded-[1.125rem] py-2">
                <IconCircle tone={index === 2 ? "lime" : "bubble"} size="sm">
                  <Icon aria-hidden className="size-4" />
                </IconCircle>
                <span className="min-w-0 flex-1 text-small text-snow">{title}</span>
                <span className="shrink-0 text-meta text-fog-dark">{meta}</span>
              </li>
            ))}
          </ol>
        </ListPanel>

        <footer className="px-2 text-center text-meta text-fog">{isEn ? LEGAL_FOOTER_EN : LEGAL_FOOTER_PTBR}</footer>
      </div>
    </div>
  );
}
