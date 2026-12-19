import { afterEach, describe, expect, it, vi } from "vitest";

const byok = vi.hoisted(() => ({
  resolved: { source: "server" } as { source: "server" } | { source: "user"; apiKey: string },
}));
vi.mock("@/lib/byok", () => ({ resolveGeminiKeyForRequest: async () => byok.resolved }));

const { POST } = await import("@/app/api/speak/route");

function jsonRequest(body: unknown): Request {
  return new Request("http://localhost/api/speak", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/speak", () => {
  afterEach(() => {
    byok.resolved = { source: "server" };
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("rejects empty or oversized scripts", async () => {
    expect((await POST(jsonRequest({ text: "   ", lang: "pt" }))).status).toBe(400);
    expect((await POST(jsonRequest({ text: "a".repeat(2001), lang: "pt" }))).status).toBe(400);
    expect((await POST(jsonRequest({ lang: "pt" }))).status).toBe(400);
  });

  it("rejects malformed JSON", async () => {
    const request = new Request("http://localhost/api/speak", { method: "POST", body: "{nope" });
    expect((await POST(request)).status).toBe(400);
  });

  it("reports voice_unavailable when AI is off, so the browser voice takes over", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_USE_MOCK", "true");
    const response = await POST(jsonRequest({ text: "Olá", lang: "pt" }));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "voice_unavailable" });
  });

  it("returns WAV audio built from Gemini's PCM and never caches it", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubEnv("NEXT_PUBLIC_USE_MOCK", "false");
    const pcm = Buffer.alloc(4800, 1).toString("base64");
    const fetchMock = vi.fn(async () =>
      Response.json({ candidates: [{ content: { parts: [{ inlineData: { data: pcm } }] } }] }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(jsonRequest({ text: "Olá, tudo bem?", lang: "pt" }));
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("audio/wav");
    expect(response.headers.get("cache-control")).toContain("no-store");

    const wav = Buffer.from(await response.arrayBuffer());
    expect(wav.toString("ascii", 0, 4)).toBe("RIFF");
    expect(wav.toString("ascii", 8, 12)).toBe("WAVE");
    expect(wav.length).toBe(44 + 4800);

    const sent = JSON.parse(String((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(sent.contents[0].parts[0].text).toContain("Olá, tudo bem?");
    expect(sent.generationConfig.responseModalities).toEqual(["AUDIO"]);
  });

  it("speaks with the signed-in user's own key and never falls back to the server key", async () => {
    vi.stubEnv("GEMINI_API_KEY", "server-key");
    vi.stubEnv("NEXT_PUBLIC_USE_MOCK", "false");
    byok.resolved = { source: "user", apiKey: "AIza-user-key-0123456789-LMNO" };
    const fetchMock = vi.fn(async () => new Response("", { status: 429 }));
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(jsonRequest({ text: "Olá", lang: "pt" }));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "voice_unavailable", keySource: "user" });
    const keysUsed = (fetchMock.mock.calls as unknown as [string, RequestInit][]).map(
      ([, init]) => (init.headers as Record<string, string>)["x-goog-api-key"],
    );
    expect(keysUsed.length).toBeGreaterThan(0);
    expect(keysUsed.every((key) => key === "AIza-user-key-0123456789-LMNO")).toBe(true);
  });
});
