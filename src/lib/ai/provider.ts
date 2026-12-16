/**
 * Replaceable LLM integration. Choose with AI_PROVIDER:
 *   - "none" (default): no AI; the rule-based analysis runs alone. Free, offline.
 *   - "openai-compatible": any /chat/completions API (OpenAI, Groq, OpenRouter, local Ollama…)
 *   - "anthropic": Anthropic Messages API
 * No provider or model is chosen by the project — the owner decides (docs/DECISOES.md).
 * Never send raw documents: callers pass REDACTED text only.
 */
export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface LlmProvider {
  name: string;
  complete(messages: ChatMessage[], opts?: { json?: boolean; maxTokens?: number }): Promise<string>;
}

export type FetchLike = typeof fetch;

export function getProvider(env: Record<string, string | undefined> = process.env, fetchImpl: FetchLike = fetch): LlmProvider | null {
  const kind = (env.AI_PROVIDER || "none").toLowerCase();
  if (kind === "none") return null;
  const key = env.AI_API_KEY;
  const model = env.AI_MODEL;
  if (!key || !model) {
    console.warn("[ai] AI_PROVIDER definido sem AI_API_KEY/AI_MODEL — usando apenas regras.");
    return null;
  }
  const timeoutMs = Number(env.AI_TIMEOUT_MS ?? 45_000);

  if (kind === "openai-compatible") {
    const base = (env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
    return {
      name: "openai-compatible",
      async complete(messages, opts) {
        const res = await fetchImpl(`${base}/chat/completions`, {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
          body: JSON.stringify({
            model,
            messages,
            temperature: 0.2,
            max_tokens: opts?.maxTokens ?? 1800,
            ...(opts?.json ? { response_format: { type: "json_object" } } : {}),
          }),
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (!res.ok) throw new Error(`AI HTTP ${res.status}`);
        const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
        return data.choices?.[0]?.message?.content ?? "";
      },
    };
  }

  if (kind === "anthropic") {
    const base = (env.AI_BASE_URL || "https://api.anthropic.com/v1").replace(/\/$/, "");
    return {
      name: "anthropic",
      async complete(messages, opts) {
        const system = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
        const rest = messages.filter((m) => m.role !== "system");
        const res = await fetchImpl(`${base}/messages`, {
          method: "POST",
          headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
          body: JSON.stringify({ model, system, messages: rest, max_tokens: opts?.maxTokens ?? 1800, temperature: 0.2 }),
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (!res.ok) throw new Error(`AI HTTP ${res.status}`);
        const data = (await res.json()) as { content?: { type: string; text?: string }[] };
        return (data.content ?? []).filter((c) => c.type === "text").map((c) => c.text).join("");
      },
    };
  }

  console.warn(`[ai] AI_PROVIDER desconhecido: ${kind} — usando apenas regras.`);
  return null;
}

/** Extracts the first JSON object from a model reply (tolerates code fences). */
export function parseJsonObject(s: string): unknown {
  const start = s.indexOf("{");
  const end = s.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("Resposta da IA sem JSON");
  return JSON.parse(s.slice(start, end + 1));
}
