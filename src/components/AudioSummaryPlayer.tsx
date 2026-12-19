"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Loader2, Pause, Play, Square } from "lucide-react";
import { useLanguage } from "@/lib/languageStore";

type PlaybackState = "idle" | "loading" | "playing" | "paused";
type SpeedRate = 0.85 | 1;
type VoiceSource = "ai" | "device";

function subscribeNoop(): () => void {
  return () => {};
}

function getSupported(): boolean {
  return typeof window !== "undefined" && typeof Audio !== "undefined";
}

function deviceVoiceSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
}

function pickDeviceVoice(isEn: boolean): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  if (isEn) {
    return (
      voices.find((v) => v.lang.toLowerCase() === "en-us") ??
      voices.find((v) => v.lang.toLowerCase().startsWith("en")) ??
      null
    );
  }
  return (
    voices.find((v) => v.lang.toLowerCase() === "pt-br") ??
    voices.find((v) => v.lang.toLowerCase().startsWith("pt")) ??
    null
  );
}

/** ~150 words per minute at normal speed. */
function estimateMinutes(text: string, rate: SpeedRate): number {
  const words = text.trim().split(/\s+/).length;
  return Math.max(1, Math.round(words / (150 * rate)));
}

interface AudioSummaryPlayerProps {
  scriptPtBr: string;
}

/**
 * Read-aloud of the verified summary. A natural Gemini TTS voice is generated
 * on the server (script only, never the photo). If that is unavailable, the
 * phone's built-in voice takes over (SPEC guardrail 5: output only, no microphone).
 */
export function AudioSummaryPlayer({ scriptPtBr }: AudioSummaryPlayerProps) {
  const { isEn, lang } = useLanguage();
  const supported = useSyncExternalStore(subscribeNoop, getSupported, () => false);
  const [status, setStatus] = useState<PlaybackState>("idle");
  const [rate, setRate] = useState<SpeedRate>(1);
  const [source, setSource] = useState<VoiceSource>("ai");

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const audioKeyRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
      audioRef.current?.pause();
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      audioRef.current = null;
      audioUrlRef.current = null;
      audioKeyRef.current = null;
      if (deviceVoiceSupported()) window.speechSynthesis.cancel();
      setStatus("idle");
    };
  }, [scriptPtBr, lang]);

  const speakWithDevice = (nextRate: SpeedRate) => {
    if (!deviceVoiceSupported()) {
      setStatus("idle");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(scriptPtBr);
    utterance.lang = isEn ? "en-US" : "pt-BR";
    utterance.rate = nextRate;
    const voice = pickDeviceVoice(isEn);
    if (voice) utterance.voice = voice;
    utterance.onend = () => setStatus("idle");
    utterance.onerror = () => setStatus("idle");
    window.speechSynthesis.speak(utterance);
    setSource("device");
    setStatus("playing");
  };

  /** Returns "ok" when the natural voice is playing, "cancelled" if the user stopped, "failed" otherwise. */
  const startNaturalVoice = async (): Promise<"ok" | "cancelled" | "failed"> => {
    const key = `${lang}|${scriptPtBr}`;
    if (!audioRef.current || audioKeyRef.current !== key) {
      const controller = new AbortController();
      abortRef.current = controller;
      setStatus("loading");
      let blob: Blob;
      try {
        const response = await fetch("/api/speak", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text: scriptPtBr, lang }),
          signal: controller.signal,
        });
        if (!response.ok) return "failed";
        blob = await response.blob();
      } catch {
        return controller.signal.aborted ? "cancelled" : "failed";
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
      }

      if (audioRef.current) audioRef.current.pause();
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.onended = () => {
        audio.currentTime = 0;
        setStatus("idle");
      };
      audio.onerror = () => setStatus("idle");
      audioRef.current = audio;
      audioUrlRef.current = url;
      audioKeyRef.current = key;
    }

    const audio = audioRef.current;
    if (!audio) return "failed";
    audio.playbackRate = rate;
    try {
      await audio.play();
    } catch {
      return "failed";
    }
    setSource("ai");
    setStatus("playing");
    return "ok";
  };

  const handleToggle = async () => {
    if (!supported || status === "loading") return;
    if (status === "playing") {
      if (source === "ai") audioRef.current?.pause();
      else window.speechSynthesis.pause();
      setStatus("paused");
      return;
    }
    if (status === "paused") {
      if (source === "ai") {
        try {
          await audioRef.current?.play();
        } catch {
          setStatus("idle");
          return;
        }
      } else {
        window.speechSynthesis.resume();
      }
      setStatus("playing");
      return;
    }

    const outcome = await startNaturalVoice();
    if (outcome === "failed") speakWithDevice(rate);
  };

  const handleStop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (deviceVoiceSupported()) window.speechSynthesis.cancel();
    setStatus("idle");
  };

  const handleRateToggle = () => {
    const nextRate: SpeedRate = rate === 1 ? 0.85 : 1;
    setRate(nextRate);
    if (audioRef.current) audioRef.current.playbackRate = nextRate;
    if (status === "playing" && source === "device") speakWithDevice(nextRate);
  };

  if (!supported) {
    return (
      <p className="panel px-5 py-4 text-small text-fog">
        {isEn
          ? "Your browser does not support read-aloud. The full summary is written below."
          : "Seu navegador não lê em voz alta. Todo o resumo está escrito logo abaixo."}
      </p>
    );
  }

  const playing = status === "playing";
  const loading = status === "loading";
  const voiceLabel = source === "ai" ? (isEn ? "natural voice" : "voz natural") : isEn ? "device voice" : "voz do celular";

  return (
    <section aria-label={isEn ? "Listen to summary" : "Ouvir resumo em português"} className="panel flex items-center gap-3 rounded-pill p-2 pr-2.5">
      <button
        type="button"
        onClick={handleToggle}
        aria-busy={loading}
        aria-label={
          loading
            ? isEn ? "Preparing voice" : "Preparando a voz"
            : playing
              ? isEn ? "Pause reading" : "Pausar leitura"
              : status === "paused"
                ? isEn ? "Resume reading" : "Continuar leitura"
                : isEn ? "Listen to summary aloud" : "Ouvir resumo em voz alta"
        }
        className={`flex size-14 shrink-0 items-center justify-center rounded-full bg-lime text-ink transition-transform active:scale-95 ${
          playing ? "animate-pulse-ring" : ""
        }`}
      >
        {loading ? (
          <Loader2 aria-hidden className="size-6 animate-spin" />
        ) : playing ? (
          <Pause aria-hidden className="size-6 fill-current" />
        ) : (
          <Play aria-hidden className="ml-0.5 size-6 fill-current" />
        )}
      </button>

      <div className="min-w-0 flex-1">
        <p className="font-medium text-snow">
          {loading
            ? isEn ? "Preparing voice..." : "Preparando a voz..."
            : playing
              ? isEn ? "Reading aloud..." : "Lendo em voz alta..."
              : status === "paused"
                ? isEn ? "Paused" : "Pausado"
                : isEn ? "Listen to summary" : "Ouvir o resumo"}
        </p>
        <div className="flex items-center gap-2 text-meta text-fog-dark">
          {playing ? (
            <span aria-hidden className="flex h-3 items-end gap-0.5">
              {[0, 1, 2, 3].map((bar) => (
                <span
                  key={bar}
                  className="w-0.5 rounded-full bg-lime animate-pulse"
                  style={{ height: `${[60, 100, 40, 80][bar]}%`, animationDelay: `${bar * 120}ms` }}
                />
              ))}
            </span>
          ) : null}
          <span>
            ~{estimateMinutes(scriptPtBr, rate)} min · {voiceLabel}
          </span>
        </div>
      </div>

      {status !== "idle" ? (
        <button type="button" onClick={handleStop} className="icon-btn size-11 bg-panel-raised text-snow hover:bg-graphite-deep" aria-label={isEn ? "Stop reading" : "Parar leitura"}>
          <Square aria-hidden className="size-4 fill-current" />
        </button>
      ) : null}

      <button
        type="button"
        onClick={handleRateToggle}
        aria-label={
          rate === 1
            ? isEn ? "Normal speed. Tap to slow down" : "Velocidade normal. Tocar para deixar mais devagar"
            : isEn ? "Slower speed. Tap for normal" : "Velocidade mais devagar. Tocar para voltar ao normal"
        }
        className="flex h-11 min-w-16 shrink-0 items-center justify-center rounded-pill bg-card px-3 text-small font-semibold text-ink tabular-nums"
      >
        {rate === 1 ? "1x" : isEn ? "0.85x" : "0,85x"}
      </button>
    </section>
  );
}
