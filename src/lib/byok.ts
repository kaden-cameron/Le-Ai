import { auth, clerkClient } from "@clerk/nextjs/server";
import { isClerkConfigured } from "@/lib/authConfig";
import {
  decryptApiKey,
  encryptApiKey,
  getEncryptionKey,
  isEncryptedKeyEnvelope,
  type EncryptedKeyEnvelope,
} from "@/lib/byokCrypto";

/* ═══════════════════════════════════════════════════════════════════════
 * Bring your own Gemini key. The key lives ONLY in the signed-in user's Clerk
 * privateMetadata (server-side, never sent to the browser), encrypted with
 * BYOK_ENCRYPTION_KEY. It is decrypted in memory for the duration of a request.
 * ═══════════════════════════════════════════════════════════════════════ */

const METADATA_FIELD = "geminiApiKey";
const VALIDATION_TIMEOUT_MS = 10_000;

interface StoredKey {
  envelope: EncryptedKeyEnvelope;
  savedAt: string;
}

/** BYOK needs both an auth provider and the server encryption secret. */
export function isByokAvailable(env: Record<string, string | undefined> = process.env): boolean {
  return isClerkConfigured(env) && getEncryptionKey(env) !== null;
}

/** The signed-in Clerk user id, or null (signed out, or Clerk not configured). */
export async function getSignedInUserId(): Promise<string | null> {
  if (!isClerkConfigured()) return null;
  const { userId } = await auth();
  return userId ?? null;
}

function readStoredKey(privateMetadata: Record<string, unknown> | undefined): StoredKey | null {
  const value = privateMetadata?.[METADATA_FIELD];
  if (!value || typeof value !== "object") return null;
  const { envelope, savedAt } = value as Record<string, unknown>;
  if (!isEncryptedKeyEnvelope(envelope)) return null;
  return { envelope, savedAt: typeof savedAt === "string" ? savedAt : "" };
}

export type UserKeyLookup =
  | { status: "none" }
  | { status: "ok"; apiKey: string; savedAt: string }
  | { status: "unreadable"; savedAt: string };

export async function getUserGeminiKey(userId: string): Promise<UserKeyLookup> {
  const secret = getEncryptionKey();
  if (!secret) return { status: "none" };
  const user = await (await clerkClient()).users.getUser(userId);
  const stored = readStoredKey(user.privateMetadata as Record<string, unknown> | undefined);
  if (!stored) return { status: "none" };
  try {
    return { status: "ok", apiKey: decryptApiKey(stored.envelope, secret), savedAt: stored.savedAt };
  } catch {
    return { status: "unreadable", savedAt: stored.savedAt };
  }
}

export async function saveUserGeminiKey(userId: string, apiKey: string, now = new Date()): Promise<string> {
  const secret = getEncryptionKey();
  if (!secret) throw new Error("BYOK_ENCRYPTION_KEY is not configured");
  const savedAt = now.toISOString();
  const stored: StoredKey = { envelope: encryptApiKey(apiKey, secret), savedAt };
  await (await clerkClient()).users.updateUserMetadata(userId, {
    privateMetadata: { [METADATA_FIELD]: stored as unknown as Record<string, unknown> },
  });
  return savedAt;
}

export async function deleteUserGeminiKey(userId: string): Promise<void> {
  await (await clerkClient()).users.updateUserMetadata(userId, { privateMetadata: { [METADATA_FIELD]: null } });
}

export type KeyValidation = { ok: true } | { ok: false; reason: "invalid" | "quota" | "unreachable" };

/** Cheap check that spends no generation quota: list one model with the key. */
export async function validateGeminiKey(apiKey: string): Promise<KeyValidation> {
  try {
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=1", {
      headers: { "x-goog-api-key": apiKey },
      signal: AbortSignal.timeout(VALIDATION_TIMEOUT_MS),
      cache: "no-store",
    });
    if (response.ok) return { ok: true };
    if (response.status === 429) return { ok: false, reason: "quota" };
    if (response.status >= 500) return { ok: false, reason: "unreachable" };
    return { ok: false, reason: "invalid" };
  } catch {
    return { ok: false, reason: "unreachable" };
  }
}

export type ResolvedGeminiKey =
  | { source: "server" }
  | { source: "user"; apiKey: string }
  | { source: "user_unreadable" };

/**
 * Picks whose key pays for this request. Signed-in users with a saved key use
 * it; everyone else uses the shared server key. A Clerk outage falls back to
 * the server key so the public app never breaks.
 */
export async function resolveGeminiKeyForRequest(): Promise<ResolvedGeminiKey> {
  if (!isByokAvailable()) return { source: "server" };
  try {
    const userId = await getSignedInUserId();
    if (!userId) return { source: "server" };
    const lookup = await getUserGeminiKey(userId);
    if (lookup.status === "ok") return { source: "user", apiKey: lookup.apiKey };
    if (lookup.status === "unreadable") return { source: "user_unreadable" };
    return { source: "server" };
  } catch (error) {
    console.warn(`[byok] key_lookup_failed name=${error instanceof Error ? error.name : "unknown"}`);
    return { source: "server" };
  }
}

export type RequiredUserGeminiKey =
  | { status: "ok"; apiKey: string }
  | { status: "byok_unavailable" }
  | { status: "unauthenticated" }
  | { status: "missing_key" }
  | { status: "unreadable_key" }
  | { status: "lookup_failed" };

/**
 * Enforces that the request comes from a signed-in user who has saved a
 * readable personal Gemini API key. Never falls back to a shared server key.
 */
export async function requireUserGeminiKey(): Promise<RequiredUserGeminiKey> {
  if (!isByokAvailable()) return { status: "byok_unavailable" };
  try {
    const userId = await getSignedInUserId();
    if (!userId) return { status: "unauthenticated" };
    const lookup = await getUserGeminiKey(userId);
    if (lookup.status === "ok") return { status: "ok", apiKey: lookup.apiKey };
    if (lookup.status === "unreadable") return { status: "unreadable_key" };
    return { status: "missing_key" };
  } catch (error) {
    console.warn(`[byok] key_lookup_failed name=${error instanceof Error ? error.name : "unknown"}`);
    return { status: "lookup_failed" };
  }
}
