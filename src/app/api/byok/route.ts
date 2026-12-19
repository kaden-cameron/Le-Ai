import {
  deleteUserGeminiKey,
  getSignedInUserId,
  getUserGeminiKey,
  isByokAvailable,
  saveUserGeminiKey,
  validateGeminiKey,
} from "@/lib/byok";
import { maskApiKey, MAX_GEMINI_KEY_LENGTH, normalizeGeminiKey } from "@/lib/byokCrypto";

/* ═══════════════════════════════════════════════════════════════════════
 * /api/byok — the signed-in user's own Gemini API key.
 *   GET    status (masked key only, never the full key)
 *   PUT    { apiKey } validate with Google, encrypt, save to Clerk privateMetadata
 *   POST   test the saved key again
 *   DELETE remove the saved key
 * ═══════════════════════════════════════════════════════════════════════ */

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" } as const;
const MAX_BODY_BYTES = 2048;
const RATE_LIMIT_WINDOW_MS = 10 * 60_000;
const RATE_LIMIT_MAX_REQUESTS = 10;

export type ByokErrorCode =
  | "byok_unavailable"
  | "sign_in_required"
  | "invalid_request"
  | "invalid_key_format"
  | "key_rejected"
  | "validation_unavailable"
  | "no_saved_key"
  | "rate_limited"
  | "internal_error";

const MESSAGES: Record<ByokErrorCode, { pt: string; en: string }> = {
  byok_unavailable: {
    pt: "Contas e chave própria não estão ativadas neste servidor.",
    en: "Accounts and personal keys are not enabled on this server.",
  },
  sign_in_required: { pt: "Entre na sua conta para usar sua própria chave.", en: "Sign in to use your own key." },
  invalid_request: { pt: "Pedido inválido.", en: "Invalid request." },
  invalid_key_format: {
    pt: "Isso não parece uma chave da API Gemini. Copie a chave inteira do Google AI Studio (geralmente começa com “AIza” ou “AQ.”).",
    en: "That does not look like a Gemini API key. Copy the whole key from Google AI Studio (it usually starts with “AIza” or “AQ.”).",
  },
  key_rejected: {
    pt: "O Google recusou esta chave (inválida, revogada ou sem acesso à API Gemini). Confira e tente de novo.",
    en: "Google rejected this key (invalid, revoked or without Gemini API access). Check it and try again.",
  },
  validation_unavailable: {
    pt: "Não conseguimos falar com o Google para conferir a chave agora. Tente de novo em instantes.",
    en: "We could not reach Google to check the key right now. Try again in a moment.",
  },
  no_saved_key: { pt: "Você ainda não salvou uma chave.", en: "You have not saved a key yet." },
  rate_limited: {
    pt: "Muitas tentativas em pouco tempo. Espere alguns minutos.",
    en: "Too many attempts in a short time. Wait a few minutes.",
  },
  internal_error: { pt: "Algo deu errado. Tente de novo em instantes.", en: "Something went wrong. Try again in a moment." },
};

function errorResponse(status: number, code: ByokErrorCode): Response {
  return Response.json(
    { error: { code, messagePtBr: MESSAGES[code].pt, messageEn: MESSAGES[code].en } },
    { status, headers: NO_STORE_HEADERS },
  );
}

const attempts = new Map<string, { count: number; windowStart: number }>();

function isRateLimited(userId: string, now = Date.now()): boolean {
  const entry = attempts.get(userId);
  if (!entry || now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
    attempts.set(userId, { count: 1, windowStart: now });
    return false;
  }
  entry.count++;
  return entry.count > RATE_LIMIT_MAX_REQUESTS;
}

type Guard = { ok: true; userId: string } | { ok: false; response: Response };

async function requireUser(): Promise<Guard> {
  if (!isByokAvailable()) return { ok: false, response: errorResponse(503, "byok_unavailable") };
  const userId = await getSignedInUserId();
  if (!userId) return { ok: false, response: errorResponse(401, "sign_in_required") };
  return { ok: true, userId };
}

function logFailure(event: string, error: unknown): void {
  console.warn(`[byok] ${event} name=${error instanceof Error ? error.name : "unknown"}`);
}

export async function GET(): Promise<Response> {
  if (!isByokAvailable()) {
    return Response.json({ available: false, signedIn: false, hasKey: false }, { headers: NO_STORE_HEADERS });
  }
  const userId = await getSignedInUserId();
  if (!userId) return Response.json({ available: true, signedIn: false, hasKey: false }, { headers: NO_STORE_HEADERS });
  try {
    const lookup = await getUserGeminiKey(userId);
    return Response.json(
      {
        available: true,
        signedIn: true,
        hasKey: lookup.status !== "none",
        unreadable: lookup.status === "unreadable",
        maskedKey: lookup.status === "ok" ? maskApiKey(lookup.apiKey) : null,
        savedAt: lookup.status === "none" ? null : lookup.savedAt || null,
      },
      { headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    logFailure("status_failed", error);
    return errorResponse(502, "internal_error");
  }
}

export async function PUT(request: Request): Promise<Response> {
  const guard = await requireUser();
  if (!guard.ok) return guard.response;
  if (isRateLimited(guard.userId)) return errorResponse(429, "rate_limited");

  if (Number(request.headers.get("content-length") ?? "0") > MAX_BODY_BYTES) return errorResponse(413, "invalid_request");
  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) return errorResponse(413, "invalid_request");
    body = JSON.parse(text);
  } catch {
    return errorResponse(400, "invalid_request");
  }
  const raw = body && typeof body === "object" ? (body as Record<string, unknown>).apiKey : undefined;
  if (typeof raw === "string" && raw.length > MAX_GEMINI_KEY_LENGTH * 2) return errorResponse(400, "invalid_key_format");
  const apiKey = normalizeGeminiKey(raw);
  if (!apiKey) return errorResponse(400, "invalid_key_format");

  const validation = await validateGeminiKey(apiKey);
  if (!validation.ok && validation.reason === "invalid") return errorResponse(400, "key_rejected");
  if (!validation.ok && validation.reason === "unreachable") return errorResponse(503, "validation_unavailable");

  try {
    const savedAt = await saveUserGeminiKey(guard.userId, apiKey);
    return Response.json(
      { hasKey: true, maskedKey: maskApiKey(apiKey), savedAt, quotaWarning: !validation.ok },
      { headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    logFailure("save_failed", error);
    return errorResponse(502, "internal_error");
  }
}

export async function POST(): Promise<Response> {
  const guard = await requireUser();
  if (!guard.ok) return guard.response;
  if (isRateLimited(guard.userId)) return errorResponse(429, "rate_limited");
  try {
    const lookup = await getUserGeminiKey(guard.userId);
    if (lookup.status === "none") return errorResponse(404, "no_saved_key");
    if (lookup.status === "unreadable") return Response.json({ ok: false, reason: "unreadable" }, { headers: NO_STORE_HEADERS });
    const validation = await validateGeminiKey(lookup.apiKey);
    return Response.json(validation.ok ? { ok: true } : { ok: false, reason: validation.reason }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    logFailure("test_failed", error);
    return errorResponse(502, "internal_error");
  }
}

export async function DELETE(): Promise<Response> {
  const guard = await requireUser();
  if (!guard.ok) return guard.response;
  try {
    await deleteUserGeminiKey(guard.userId);
    return Response.json({ hasKey: false }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    logFailure("delete_failed", error);
    return errorResponse(502, "internal_error");
  }
}
