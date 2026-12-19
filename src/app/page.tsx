"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BottomNav, type AppTab } from "@/components/BottomNav";
import { CaptureView } from "@/components/CaptureView";
import { CommunityView } from "@/components/CommunityView";
import { DisclaimerGate } from "@/components/DisclaimerGate";
import { LoadingView } from "@/components/LoadingView";
import { PrivacyAndSourcesView } from "@/components/PrivacyAndSourcesView";
import { ResultView } from "@/components/ResultView";
import { BrandMark, Wordmark } from "@/components/ui";
import { getDemoSample, renderPaperSvg, type DemoSampleId } from "@/data/demo_samples";
import { compressImage, ImageCompressionError } from "@/lib/compressImage";
import { paperSvgToJpegFile } from "@/lib/paperToPhoto";
import {
  getDisclaimerState,
  getServerDisclaimerState,
  subscribeDisclaimer,
} from "@/lib/disclaimerStore";
import { useLanguage } from "@/lib/languageStore";
import type { AnalyzeDocumentError, AnalyzeDocumentResponse } from "@/types/analysis";

type AnalyzeFlowState =
  | { step: "capture" }
  | { step: "loading"; stage: "compressing" | "analyzing"; previewUrl: string | null; previewAlt: string }
  | { step: "result"; data: AnalyzeDocumentResponse };

export default function Home() {
  const disclaimer = useSyncExternalStore(subscribeDisclaimer, getDisclaimerState, getServerDisclaimerState);
  const { lang, isEn } = useLanguage();

  const [activeTab, setActiveTab] = useState<AppTab>("analisar");
  const [flow, setFlow] = useState<AnalyzeFlowState>({ step: "capture" });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const revokePreview = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [disclaimer, activeTab, flow.step]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      revokePreview();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const cancelInFlight = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    revokePreview();
    setFlow({ step: "capture" });
  };

  const handleEraseNow = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    cancelInFlight();
    setErrorMessage(null);
    showToast(isEn ? "Document and analysis erased from memory." : "Documento e análise apagados da memória.");
  };

  const handleSelectFile = async (file: File, previewAlt = "Prévia da foto enviada") => {
    setErrorMessage(null);
    revokePreview();
    const previewUrl = URL.createObjectURL(file);
    objectUrlRef.current = previewUrl;
    setFlow({ step: "loading", stage: "compressing", previewUrl, previewAlt });

    try {
      const compressed = await compressImage(file);
      const controller = new AbortController();
      abortRef.current = controller;
      setFlow({ step: "loading", stage: "analyzing", previewUrl, previewAlt });

      const form = new FormData();
      form.append("image", compressed.blob, "documento.jpg");
      form.append("lang", lang);

      const response = await fetch("/api/analyze-document", {
        method: "POST",
        body: form,
        signal: controller.signal,
      });
      const payload = (await response.json()) as AnalyzeDocumentResponse | AnalyzeDocumentError;

      if (!response.ok || "error" in payload) {
        const msg =
          "error" in payload
            ? payload.error.messagePtBr
            : isEn
              ? "Could not analyze the photo right now."
              : "Não foi possível analisar a foto agora.";
        revokePreview();
        setFlow({ step: "capture" });
        setErrorMessage(msg);
        return;
      }

      revokePreview();
      setFlow({ step: "result", data: payload });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      revokePreview();
      setFlow({ step: "capture" });
      if (error instanceof ImageCompressionError) {
        setErrorMessage(error.messagePtBr);
      } else {
        setErrorMessage(
          isEn
            ? "Connection error while uploading the photo. Try again or test an anonymous example."
            : "Sem conexão ou erro ao enviar a foto. Tente de novo ou teste um exemplo anônimo.",
        );
      }
    }
  };

  /**
   * Built-in documents are rendered to a JPEG and sent like a real photo, so
   * every run is read live by the AI (no stored reference answers).
   */
  const analyzePaper = async (svgDataUri: string, fileName: string, previewAlt: string) => {
    setErrorMessage(null);
    try {
      const file = await paperSvgToJpegFile(svgDataUri, fileName);
      await handleSelectFile(file, previewAlt);
    } catch {
      setFlow({ step: "capture" });
      setErrorMessage("Não foi possível preparar o documento de teste neste aparelho. Tente de novo.");
    }
  };

  const handleSelectDemo = async (id: DemoSampleId) => {
    const sample = getDemoSample(id);
    if (!sample) return;
    await analyzePaper(sample.previewImageDataUri, `${sample.id}.jpg`, sample.previewAltPtBr);
  };

  const handleSelectTestDocument = async (id: string) => {
    const { getTestDocument } = await import("@/data/test_documents");
    const doc = getTestDocument(id);
    if (!doc) return;
    await analyzePaper(
      renderPaperSvg(doc.document),
      `${doc.id}.jpg`,
      `Documento de teste nº ${doc.number}: ${doc.title}`,
    );
  };

  /* Before hydration: neutral splash so the app is never flashed behind the disclaimer gate. */
  if (disclaimer === "unknown") {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 px-5">
        <span className="animate-float">
          <BrandMark size={64} />
        </span>
        <Wordmark className="text-3xl text-snow" />
        <span className="sr-only">Carregando...</span>
      </main>
    );
  }

  /* Guardrail 1: blocking disclaimer gate until accepted. */
  if (disclaimer === "pending") {
    return <DisclaimerGate />;
  }

  return (
    <main className="flex flex-1 flex-col">
      {activeTab === "analisar" ? (
        flow.step === "capture" ? (
          <CaptureView
            onSelectFile={handleSelectFile}
            onSelectDemo={handleSelectDemo}
            onSelectTestDocument={handleSelectTestDocument}
            errorMessage={errorMessage}
            onDismissError={() => setErrorMessage(null)}
          />
        ) : flow.step === "loading" ? (
          <LoadingView
            previewUrl={flow.previewUrl}
            previewAlt={flow.previewAlt}
            stage={flow.stage}
            onCancel={cancelInFlight}
          />
        ) : (
          <ResultView
            result={flow.data}
            onBack={() => {
              if (typeof window !== "undefined" && "speechSynthesis" in window) {
                window.speechSynthesis.cancel();
              }
              setFlow({ step: "capture" });
            }}
            onEraseNow={handleEraseNow}
          />
        )
      ) : activeTab === "comunidade" ? (
        <CommunityView />
      ) : (
        <PrivacyAndSourcesView
          onEraseLocalData={(alsoReset) => {
            cancelInFlight();
            setErrorMessage(null);
            showToast(
              isEn
                ? alsoReset
                  ? "Local data and initial notice cleared."
                  : "Local data erased from this device."
                : alsoReset
                  ? "Dados locais e aviso inicial apagados."
                  : "Dados locais apagados deste celular.",
            );
          }}
        />
      )}

      <BottomNav
        activeTab={activeTab}
        onSelect={(tab) => {
          if (tab === activeTab) window.scrollTo({ top: 0, behavior: "smooth" });
          setActiveTab(tab);
        }}
      />

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-0 bottom-28 z-50 mx-auto w-[calc(100%-2.5rem)] max-w-[23rem] rounded-full bg-lime px-5 py-3 text-center text-small font-semibold text-ink shadow-xl animate-toast"
        >
          {toast}
        </div>
      ) : null}
    </main>
  );
}
