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
import { compressImage, ImageCompressionError, type ImageCompressionErrorCode } from "@/lib/compressImage";
import { paperSvgToJpegFile } from "@/lib/paperToPhoto";
import {
  getDisclaimerState,
  getServerDisclaimerState,
  subscribeDisclaimer,
} from "@/lib/disclaimerStore";
import { useLanguage } from "@/lib/languageStore";
import type { AnalyzeDocumentError, AnalyzeDocumentResponse, AnalyzeErrorCode } from "@/types/analysis";

const ERROR_MESSAGES_EN: Record<AnalyzeErrorCode | ImageCompressionErrorCode, string> = {
  sign_in_required: "Sign in to your account to upload and analyze documents.",
  user_key_required: "Add your own Gemini API key before analyzing documents.",
  invalid_request: "We could not receive the file. Please try sending it again.",
  missing_image: "No image was sent. Take a photo or choose one from your gallery.",
  unsupported_media_type: "This file does not look like a photo. Send a JPG, PNG, WEBP or HEIC image.",
  file_too_large: "The image is larger than 4 MB. Retake the photo or pick a smaller image.",
  unknown_demo_sample: "Example not found. Pick one of the examples on the home screen.",
  rate_limited: "Too many analyses in a short time. Wait a minute and try again.",
  ai_quota_exceeded: "The free AI reading limit was reached. Try again in 1 minute or test an anonymous example.",
  ai_timeout: "Reading the document took too long. Try again with a sharper photo.",
  ai_unreadable_document: "We could not read this document. Try a sharper photo with good light and the whole page visible.",
  user_key_quota_exceeded:
    "Your own Gemini API key reached its limit, so the shared key was not used. Wait a little, check your quota in Google AI Studio, or remove your key in Privacy to use the shared key.",
  user_key_invalid:
    "Your own Gemini API key was rejected by Google (invalid, revoked or without access). Update or remove it in Privacy to keep using Lê AÍ.",
  internal_error: "AI reading is unavailable right now. Try again in a moment or test an anonymous example.",
  not_an_image: "This file does not look like a photo. Send a JPG, PNG, WEBP or HEIC image.",
  unreadable: "We could not open this photo on your phone. Try taking it again.",
  too_large: "The photo is still too large after compression. Try a photo with less detail or closer to the page.",
};

/** Server hiccups worth one silent retry; quota and rate limits are not retried (they would only fail again). */
const RETRYABLE_STATUSES = new Set([500, 502, 503, 504]);
const RETRY_DELAY_MS = 1500;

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

      const send = () => fetch("/api/analyze-document", { method: "POST", body: form, signal: controller.signal });
      let response = await send();
      if (RETRYABLE_STATUSES.has(response.status)) {
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
        response = await send();
      }
      const payload = (await response.json()) as AnalyzeDocumentResponse | AnalyzeDocumentError;

      if (!response.ok || "error" in payload) {
        const msg =
          "error" in payload
            ? isEn
              ? (ERROR_MESSAGES_EN[payload.error.code] ?? payload.error.messagePtBr)
              : payload.error.messagePtBr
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
        setErrorMessage(isEn ? ERROR_MESSAGES_EN[error.code] : error.messagePtBr);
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
      setErrorMessage(
        isEn
          ? "Could not prepare the test document on this device. Please try again."
          : "Não foi possível preparar o documento de teste neste aparelho. Tente de novo.",
      );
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
