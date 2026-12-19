import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/* ═══════════════════════════════════════════════════════════════════════
 * Bring-your-own-key crypto helpers. A user's Gemini key is encrypted with
 * AES-256-GCM before it is written to Clerk privateMetadata, so neither the
 * Clerk dashboard nor a metadata leak exposes it in plain text.
 * Generate the secret with:
 *   node -e "process.stdout.write(require('crypto').randomBytes(32).toString('base64'))"
 * ═══════════════════════════════════════════════════════════════════════ */

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const ENVELOPE_VERSION = 1;

export const MIN_GEMINI_KEY_LENGTH = 20;
export const MAX_GEMINI_KEY_LENGTH = 200;

/** What is stored in privateMetadata: never the key itself. */
export interface EncryptedKeyEnvelope {
  v: typeof ENVELOPE_VERSION;
  iv: string;
  tag: string;
  data: string;
}

export class ByokCryptoError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ByokCryptoError";
  }
}

/** Reads BYOK_ENCRYPTION_KEY (32 bytes, base64). Returns null when missing or malformed, which disables BYOK. */
export function getEncryptionKey(env: Record<string, string | undefined> = process.env): Buffer | null {
  const raw = env.BYOK_ENCRYPTION_KEY?.trim();
  if (!raw) return null;
  const key = Buffer.from(raw, "base64");
  return key.length === 32 ? key : null;
}

export function encryptApiKey(plain: string, key: Buffer): EncryptedKeyEnvelope {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return {
    v: ENVELOPE_VERSION,
    iv: iv.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"),
    data: data.toString("base64"),
  };
}

export function isEncryptedKeyEnvelope(value: unknown): value is EncryptedKeyEnvelope {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return v.v === ENVELOPE_VERSION && typeof v.iv === "string" && typeof v.tag === "string" && typeof v.data === "string";
}

/** Throws `ByokCryptoError` when the envelope was tampered with or encrypted under another secret. */
export function decryptApiKey(envelope: EncryptedKeyEnvelope, key: Buffer): string {
  try {
    const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(envelope.iv, "base64"));
    decipher.setAuthTag(Buffer.from(envelope.tag, "base64"));
    return Buffer.concat([decipher.update(Buffer.from(envelope.data, "base64")), decipher.final()]).toString("utf8");
  } catch {
    throw new ByokCryptoError("Stored API key could not be decrypted");
  }
}

/** Trims and checks the shape of a pasted key. Returns null when it cannot be a Google API key. */
export function normalizeGeminiKey(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const key = value.trim();
  if (key.length < MIN_GEMINI_KEY_LENGTH || key.length > MAX_GEMINI_KEY_LENGTH) return null;
  return /^[A-Za-z0-9_.-]+$/.test(key) ? key : null;
}

/** Shows at most the first 4 and last 4 characters, e.g. "AIza…x9Qk" or "AQ.A…x9Qk". */
export function maskApiKey(key: string): string {
  if (key.length < 12) return "…";
  return `${key.slice(0, 4)}…${key.slice(-4)}`;
}
