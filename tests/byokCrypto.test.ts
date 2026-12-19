import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  ByokCryptoError,
  decryptApiKey,
  encryptApiKey,
  getEncryptionKey,
  isEncryptedKeyEnvelope,
  maskApiKey,
  normalizeGeminiKey,
} from "@/lib/byokCrypto";

const SAMPLE_KEY = "AIza-test-KEY-0123456789-XyZ9";

describe("BYOK encryption", () => {
  it("round-trips a key and never stores it in plain text", () => {
    const secret = randomBytes(32);
    const envelope = encryptApiKey(SAMPLE_KEY, secret);
    expect(isEncryptedKeyEnvelope(envelope)).toBe(true);
    expect(JSON.stringify(envelope)).not.toContain(SAMPLE_KEY);
    expect(JSON.stringify(envelope)).not.toContain(SAMPLE_KEY.slice(4, -4));
    expect(decryptApiKey(envelope, secret)).toBe(SAMPLE_KEY);
  });

  it("uses a fresh IV every time", () => {
    const secret = randomBytes(32);
    const a = encryptApiKey(SAMPLE_KEY, secret);
    const b = encryptApiKey(SAMPLE_KEY, secret);
    expect(a.iv).not.toBe(b.iv);
    expect(a.data).not.toBe(b.data);
  });

  it("detects tampering with the ciphertext, the tag or the IV", () => {
    const secret = randomBytes(32);
    const envelope = encryptApiKey(SAMPLE_KEY, secret);
    const flip = (b64: string) => {
      const bytes = Buffer.from(b64, "base64");
      bytes[0] ^= 0x01;
      return bytes.toString("base64");
    };
    expect(() => decryptApiKey({ ...envelope, data: flip(envelope.data) }, secret)).toThrow(ByokCryptoError);
    expect(() => decryptApiKey({ ...envelope, tag: flip(envelope.tag) }, secret)).toThrow(ByokCryptoError);
    expect(() => decryptApiKey({ ...envelope, iv: flip(envelope.iv) }, secret)).toThrow(ByokCryptoError);
  });

  it("refuses to decrypt with another secret", () => {
    const envelope = encryptApiKey(SAMPLE_KEY, randomBytes(32));
    expect(() => decryptApiKey(envelope, randomBytes(32))).toThrow(ByokCryptoError);
  });

  it("reads only a 32-byte base64 secret from the environment", () => {
    expect(getEncryptionKey({})).toBeNull();
    expect(getEncryptionKey({ BYOK_ENCRYPTION_KEY: "short" })).toBeNull();
    expect(getEncryptionKey({ BYOK_ENCRYPTION_KEY: randomBytes(16).toString("base64") })).toBeNull();
    expect(getEncryptionKey({ BYOK_ENCRYPTION_KEY: randomBytes(32).toString("base64") })?.length).toBe(32);
  });
});

describe("BYOK key display and validation", () => {
  it("masks a key down to its first and last four characters", () => {
    const masked = maskApiKey(SAMPLE_KEY);
    expect(masked).toBe("AIza…XyZ9");
    expect(masked).not.toContain(SAMPLE_KEY.slice(4, -4));
    expect(maskApiKey("short")).toBe("…");
  });

  it("accepts plausible keys and rejects everything else", () => {
    expect(normalizeGeminiKey(`  ${SAMPLE_KEY}\n`)).toBe(SAMPLE_KEY);
    expect(normalizeGeminiKey("AIza123")).toBeNull();
    expect(normalizeGeminiKey("AIza".padEnd(201, "x"))).toBeNull();
    expect(normalizeGeminiKey("AIzaSy D-test KEY 0123456789abcdef")).toBeNull();
    expect(normalizeGeminiKey("<script>alert(1)</script>AAAAAAAAAA")).toBeNull();
    expect(normalizeGeminiKey(42)).toBeNull();
    expect(normalizeGeminiKey(undefined)).toBeNull();
  });
});
