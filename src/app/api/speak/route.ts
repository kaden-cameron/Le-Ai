import { resolveGeminiKeyForRequest } from "@/lib/byok";
import { getGeminiSettings, isGeminiEnabled } from "@/lib/gemini";

/* ═══════════════════════════════════════════════════════════════════════
 * POST /api/speak — natural read-aloud of the verified summary script.
 * Receives ONLY the plain-language script (never the photo), returns WAV
 * audio from Gemini TTS, and stores nothing. The browser voice remains the
 * fallback when this route is unavailable.
 * ═══════════════════════════════════════════════════════════════════════ */

export const maxDuration = 60;

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" } as const;
const MAX_SCRIPT_CHARS = 2000;
const TTS_VOICE = "Kore";
const TTS_TIMEOUT_MS = 40_000;
const SAMPLE_RATE = 24_000;
/** Newest voice model first; the older TTS model answers when the newer one is busy or over quota. */
const TTS_MODELS = ["gemini-3.1-flash-tts-preview", "gemini-2.5-flash-preview-tts"] as const;

const STYLE_PT = "Diga com voz calorosa, natural e tranquila, como uma vizinha atenciosa explicando um documento importante: ";
const STYLE_EN = "Say in a warm, natural, unhurried voice, like a friendly neighbor explaining an important document: ";

/** Gemini returns raw 16-bit mono PCM; browsers need a WAV container to play it. */
function pcmToWav(pcm: Buffer, sampleRate: number): Buffer {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

async function requestSpeech(model: string, prompt: string, apiKey: string): Promise<Buffer | null> {
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: TTS_VOICE } } },
      },
    }),
    signal: AbortSignal.timeout(TTS_TIMEOUT_MS),
  });
  if (!response.ok) {
    console.warn(`[speak] tts_failed model=${model} status=${response.status}`);
    return null;
  }
  const body = (await response.json()) as { candidates?: { content?: { parts?: { inlineData?: { data?: string } }[] } }[] };
  const data = body.candidates?.[0]?.content?.parts?.find((part) => part.inlineData?.data)?.inlineData?.data;
  return data ? Buffer.from(data, "base64") : null;
}

export async function POST(request: Request): Promise<Response> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "invalid_request" }, { status: 400, headers: NO_STORE_HEADERS });
  }
  const record = payload && typeof payload === "object" ? (payload as Record<string, unknown>) : {};
  const text = typeof record.text === "string" ? record.text.replace(/\s+/g, " ").trim() : "";
  if (!text || text.length > MAX_SCRIPT_CHARS) {
    return Response.json({ error: "invalid_request" }, { status: 400, headers: NO_STORE_HEADERS });
  }
  const isEn = record.lang === "en";

  const serverSettings = getGeminiSettings();
  const resolvedKey = serverSettings.mockMode ? ({ source: "server" } as const) : await resolveGeminiKeyForRequest();
  if (resolvedKey.source === "user_unreadable") {
    return Response.json({ error: "voice_unavailable", keySource: "user" }, { status: 503, headers: NO_STORE_HEADERS });
  }
  const settings = resolvedKey.source === "user" ? { ...serverSettings, apiKey: resolvedKey.apiKey } : serverSettings;
  if (!isGeminiEnabled(settings) || !settings.apiKey) {
    return Response.json({ error: "voice_unavailable" }, { status: 503, headers: NO_STORE_HEADERS });
  }

  const prompt = `${isEn ? STYLE_EN : STYLE_PT}${text}`;
  for (const model of TTS_MODELS) {
    try {
      const pcm = await requestSpeech(model, prompt, settings.apiKey);
      if (pcm && pcm.length > 0) {
        return new Response(new Uint8Array(pcmToWav(pcm, SAMPLE_RATE)), {
          status: 200,
          headers: { ...NO_STORE_HEADERS, "Content-Type": "audio/wav", "X-Key-Source": resolvedKey.source },
        });
      }
    } catch {
      console.warn(`[speak] tts_error model=${model} key=${resolvedKey.source}`);
    }
  }
  // A failing personal key is reported as such; the shared server key is never used in its place.
  return Response.json(
    { error: "voice_unavailable", ...(resolvedKey.source === "user" ? { keySource: "user" } : {}) },
    { status: 503, headers: NO_STORE_HEADERS },
  );
}
