"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { SignInButton, useAuth } from "@clerk/nextjs";
import { CheckCircle2, KeyRound, LoaderCircle, LogIn, ShieldCheck, Trash2 } from "lucide-react";
import { ExternalLink, IconCircle } from "@/components/ui";
import { useLanguage } from "@/lib/languageStore";

interface ByokStatus {
  available: boolean;
  signedIn: boolean;
  hasKey: boolean;
  unreadable?: boolean;
  maskedKey?: string | null;
  savedAt?: string | null;
}

interface ApiErrorBody {
  error?: { messagePtBr?: string; messageEn?: string };
}

type Feedback = { tone: "ok" | "error"; text: string } | null;

/**
 * Lets a signed-in user save, check and remove their own Gemini API key.
 * The browser only ever sees the masked key; the full key goes once to the
 * server over HTTPS and is then kept encrypted in the Clerk account.
 * Render only inside ClerkProvider.
 */
export function ByokPanel({ headingId = "byok-heading" }: { headingId?: string }) {
  const { isEn } = useLanguage();
  const { isLoaded, isSignedIn } = useAuth();
  const [status, setStatus] = useState<ByokStatus | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [hasDraft, setHasDraft] = useState(false);
  const [busy, setBusy] = useState<"save" | "test" | "delete" | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const t = (pt: string, en: string) => (isEn ? en : pt);
  const errorText = (body: ApiErrorBody | null) =>
    (isEn ? body?.error?.messageEn : body?.error?.messagePtBr) ??
    t("Algo deu errado. Tente de novo em instantes.", "Something went wrong. Try again in a moment.");

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/byok", { cache: "no-store" });
      setStatus(response.ok ? ((await response.json()) as ByokStatus) : null);
    } catch {
      setStatus(null);
    }
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    let cancelled = false;
    fetch("/api/byok", { cache: "no-store" })
      .then(async (response) => (response.ok ? ((await response.json()) as ByokStatus) : null))
      .catch(() => null)
      .then((next) => {
        if (!cancelled) setStatus(next);
      });
    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn]);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const apiKey = inputRef.current?.value.trim() ?? "";
    if (!apiKey) return;
    setBusy("save");
    setFeedback(null);
    try {
      const response = await fetch("/api/byok", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ apiKey }),
      });
      const body = (await response.json().catch(() => null)) as (ApiErrorBody & { quotaWarning?: boolean }) | null;
      if (!response.ok) {
        setFeedback({ tone: "error", text: errorText(body) });
        return;
      }
      if (inputRef.current) inputRef.current.value = "";
      setHasDraft(false);
      setFeedback({
        tone: "ok",
        text: body?.quotaWarning
          ? t(
              "Chave salva. Ela é válida, mas já está no limite de uso agora; as análises voltam a funcionar quando a cota renovar.",
              "Key saved. It is valid but already at its usage limit right now; analyses will work again when the quota resets.",
            )
          : t("Chave conferida e salva. Suas próximas análises usam a sua chave.", "Key checked and saved. Your next analyses will use your key."),
      });
      await refresh();
    } catch {
      setFeedback({ tone: "error", text: errorText(null) });
    } finally {
      setBusy(null);
    }
  };

  const test = async () => {
    setBusy("test");
    setFeedback(null);
    try {
      const response = await fetch("/api/byok", { method: "POST" });
      const body = (await response.json().catch(() => null)) as (ApiErrorBody & { ok?: boolean; reason?: string }) | null;
      if (!response.ok) {
        setFeedback({ tone: "error", text: errorText(body) });
      } else if (body?.ok) {
        setFeedback({ tone: "ok", text: t("Sua chave está funcionando.", "Your key is working.") });
      } else if (body?.reason === "quota") {
        setFeedback({ tone: "error", text: t("Sua chave é válida, mas atingiu o limite de uso agora.", "Your key is valid but has reached its usage limit right now.") });
      } else if (body?.reason === "unreachable") {
        setFeedback({ tone: "error", text: t("Não conseguimos falar com o Google agora. Tente de novo.", "We could not reach Google right now. Try again.") });
      } else {
        setFeedback({
          tone: "error",
          text: t("O Google recusou sua chave. Salve uma chave nova ou remova esta.", "Google rejected your key. Save a new key or remove this one."),
        });
      }
    } catch {
      setFeedback({ tone: "error", text: errorText(null) });
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    setBusy("delete");
    setFeedback(null);
    try {
      const response = await fetch("/api/byok", { method: "DELETE" });
      if (!response.ok) {
        setFeedback({ tone: "error", text: errorText((await response.json().catch(() => null)) as ApiErrorBody | null) });
        return;
      }
      setFeedback({ tone: "ok", text: t("Chave removida. Voltamos a usar a chave compartilhada do Lê AÍ.", "Key removed. Lê AÍ's shared key is used again.") });
      await refresh();
    } catch {
      setFeedback({ tone: "error", text: errorText(null) });
    } finally {
      setBusy(null);
    }
  };

  const savedOn =
    status?.savedAt && !Number.isNaN(Date.parse(status.savedAt))
      ? new Date(status.savedAt).toLocaleDateString(isEn ? "en-US" : "pt-BR", { day: "numeric", month: "short", year: "numeric" })
      : null;

  return (
    <section aria-labelledby={headingId} className="card-paper space-y-4 p-5" data-testid="byok-panel">
      <div className="flex items-start gap-3.5">
        <IconCircle tone="dark">
          <KeyRound aria-hidden className="size-5" />
        </IconCircle>
        <div className="space-y-0.5">
          <h2 id={headingId} className="font-semibold text-ink">
            {t("Sua própria chave Gemini (opcional)", "Your own Gemini key (optional)")}
          </h2>
          <p className="text-small text-ink-muted">
            {t(
              "Com conta, você pode usar sua chave gratuita do Google AI Studio. Assim suas análises não dependem do limite diário compartilhado.",
              "With an account you can use your free Google AI Studio key, so your analyses do not depend on the shared daily limit.",
            )}
          </p>
        </div>
      </div>

      {!isLoaded || status === null ? (
        <p className="flex items-center gap-2 text-small text-ink-muted" role="status">
          <LoaderCircle aria-hidden className="size-4 animate-spin" />
          {t("Carregando…", "Loading…")}
        </p>
      ) : !status.available ? (
        <p className="text-small text-ink-muted">
          {t("A chave própria não está ativada neste servidor.", "Personal keys are not enabled on this server.")}
        </p>
      ) : !isSignedIn || !status.signedIn ? (
        <SignInButton mode="modal">
          <button type="button" className="btn-secondary w-full bg-panel text-snow hover:bg-panel-raised">
            <LogIn aria-hidden className="size-5" />
            {t("Entrar para usar sua chave", "Sign in to use your key")}
          </button>
        </SignInButton>
      ) : (
        <div className="space-y-3">
          {status.hasKey ? (
            <div className="flex items-center justify-between gap-3 rounded-[1.125rem] bg-card px-4 py-3">
              <div className="min-w-0">
                <p className="text-meta text-ink-muted">{t("Chave salva", "Saved key")}</p>
                <p className="truncate font-mono text-small font-semibold text-ink" data-testid="byok-masked">
                  {status.unreadable ? t("Precisa ser salva de novo", "Needs to be saved again") : status.maskedKey}
                </p>
                {savedOn ? <p className="text-meta text-ink-muted">{t(`Salva em ${savedOn}`, `Saved ${savedOn}`)}</p> : null}
              </div>
              <ShieldCheck aria-hidden className="size-6 shrink-0 text-ink" />
            </div>
          ) : null}

          <form onSubmit={save} className="space-y-2">
            <label htmlFor="byok-input" className="text-small font-medium text-ink">
              {status.hasKey ? t("Trocar por outra chave", "Replace with another key") : t("Cole sua chave da API Gemini", "Paste your Gemini API key")}
            </label>
            {/* Uncontrolled on purpose: React mirrors controlled values into the DOM `value` attribute. */}
            <input
              ref={inputRef}
              id="byok-input"
              type="password"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              maxLength={200}
              onChange={(event) => setHasDraft(event.target.value.trim().length > 0)}
              placeholder="AIza…"
              className="h-12 w-full rounded-pill bg-card px-4 font-mono text-small text-ink shadow-card placeholder:text-ink-muted"
            />
            <button type="submit" className="btn-primary w-full" disabled={busy !== null || !hasDraft}>
              {busy === "save" ? <LoaderCircle aria-hidden className="size-5 animate-spin" /> : <CheckCircle2 aria-hidden className="size-5" />}
              {t("Conferir e salvar", "Check and save")}
            </button>
          </form>

          {status.hasKey ? (
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={test} disabled={busy !== null} className="pill-btn bg-card">
                {busy === "test" ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <ShieldCheck aria-hidden className="size-4" />}
                {t("Testar", "Test")}
              </button>
              <button type="button" onClick={remove} disabled={busy !== null} className="pill-btn bg-card text-risk-high-ink">
                {busy === "delete" ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <Trash2 aria-hidden className="size-4" />}
                {t("Remover", "Remove")}
              </button>
            </div>
          ) : null}

          <ExternalLink href="https://aistudio.google.com/apikey" className="text-small font-medium text-ink underline underline-offset-4">
            {t("Criar uma chave grátis no Google AI Studio", "Create a free key in Google AI Studio")}
          </ExternalLink>
        </div>
      )}

      {feedback ? (
        <p role="status" aria-live="polite" className={`text-small font-medium ${feedback.tone === "ok" ? "text-ink" : "text-risk-high-ink"}`}>
          {feedback.text}
        </p>
      ) : null}

      <p className="text-meta text-ink-muted">
        {t(
          "Guardamos a chave criptografada (AES-256-GCM) só na sua conta, nunca no celular. O navegador só vê o começo e o fim dela. Se sua chave falhar, avisamos você em vez de usar a chave compartilhada.",
          "We keep the key encrypted (AES-256-GCM) only in your account, never on the phone. The browser only sees its first and last characters. If your key fails, we tell you instead of using the shared key.",
        )}
      </p>
    </section>
  );
}
