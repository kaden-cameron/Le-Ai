"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Pause, Play, Square } from "lucide-react";

type PlaybackState = "idle" | "playing" | "paused";
type SpeedRate = 0.85 | 1;

function subscribeNoop(): () => void {
  return () => {};
}

function getSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
}

function pickPtBrVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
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

/** Browser-native pt-BR TTS output only (SPEC guardrail 5: no microphone or speech input). */
export function AudioSummaryPlayer({ scriptPtBr }: AudioSummaryPlayerProps) {
  const supported = useSyncExternalStore(subscribeNoop, getSpeechSupported, () => false);
  const [status, setStatus] = useState<PlaybackState>("idle");
  const [rate, setRate] = useState<SpeedRate>(1);

  useEffect(() => {
    if (!supported) return;
    // Preload voices on browsers that populate them asynchronously.
    window.speechSynthesis.getVoices();
    return () => {
      window.speechSynthesis.cancel();
    };
  }, [supported, scriptPtBr]);

  const speak = (nextRate: SpeedRate) => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(scriptPtBr);
    utterance.lang = "pt-BR";
    utterance.rate = nextRate;
    const voice = pickPtBrVoice();
    if (voice) utterance.voice = voice;
    utterance.onend = () => setStatus("idle");
    utterance.onerror = () => setStatus("idle");
    window.speechSynthesis.speak(utterance);
    setStatus("playing");
  };

  const handleToggle = () => {
    if (!supported) return;
    if (status === "playing") {
      window.speechSynthesis.pause();
      setStatus("paused");
    } else if (status === "paused") {
      window.speechSynthesis.resume();
      setStatus("playing");
    } else {
      speak(rate);
    }
  };

  const handleStop = () => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setStatus("idle");
  };

  const handleRateToggle = () => {
    const nextRate: SpeedRate = rate === 1 ? 0.85 : 1;
    setRate(nextRate);
    if (status === "playing") speak(nextRate);
  };

  if (!supported) {
    return (
      <p className="panel px-5 py-4 text-small text-fog">
        Seu navegador não lê em voz alta. Todo o resumo está escrito logo abaixo.
      </p>
    );
  }

  const playing = status === "playing";

  return (
    <section aria-label="Ouvir resumo em português" className="panel flex items-center gap-3 rounded-pill p-2 pr-2.5">
      <button
        type="button"
        onClick={handleToggle}
        aria-label={playing ? "Pausar leitura" : status === "paused" ? "Continuar leitura" : "Ouvir resumo em voz alta"}
        className={`flex size-14 shrink-0 items-center justify-center rounded-full bg-lime text-ink transition-transform active:scale-95 ${
          playing ? "animate-pulse-ring" : ""
        }`}
      >
        {playing ? <Pause aria-hidden className="size-6 fill-current" /> : <Play aria-hidden className="ml-0.5 size-6 fill-current" />}
      </button>

      <div className="min-w-0 flex-1">
        <p className="font-medium text-snow">{playing ? "Lendo em voz alta..." : status === "paused" ? "Pausado" : "Ouvir o resumo"}</p>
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
            ~{estimateMinutes(scriptPtBr, rate)} min · voz do celular
          </span>
        </div>
      </div>

      {status !== "idle" ? (
        <button type="button" onClick={handleStop} className="icon-btn size-11 bg-panel-raised text-snow hover:bg-graphite-deep" aria-label="Parar leitura">
          <Square aria-hidden className="size-4 fill-current" />
        </button>
      ) : null}

      <button
        type="button"
        onClick={handleRateToggle}
        aria-label={rate === 1 ? "Velocidade normal. Tocar para deixar mais devagar" : "Velocidade mais devagar. Tocar para voltar ao normal"}
        className="flex h-11 min-w-16 shrink-0 items-center justify-center rounded-pill bg-card px-3 text-small font-semibold text-ink tabular-nums"
      >
        {rate === 1 ? "1x" : "0,85x"}
      </button>
    </section>
  );
}
