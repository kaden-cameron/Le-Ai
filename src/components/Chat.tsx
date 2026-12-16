"use client";
import { useState } from "react";
import type { Citation, DocType } from "@/lib/analysis/types";

export interface Msg {
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
  excerpts?: string[];
}

export function Chat({
  docText,
  docType,
  initial = [],
  onExchange,
}: {
  docText: string;
  docType: DocType;
  initial?: Msg[];
  onExchange?: (q: Msg, a: Msg) => void;
}) {
  const [msgs, setMsgs] = useState<Msg[]>(initial);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const question = q.trim();
    if (question.length < 2 || busy) return;
    setErr("");
    setBusy(true);
    const userMsg: Msg = { role: "user", content: question };
    setMsgs((m) => [...m, userMsg]);
    setQ("");
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ docText, docType, question, history: msgs.map(({ role, content }) => ({ role, content })) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.erro || "Erro ao responder.");
      const a: Msg = { role: "assistant", content: data.answer, citations: data.citations, excerpts: data.excerpts };
      setMsgs((m) => [...m, a]);
      onExchange?.(userMsg, a);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="titulo-chat" className="card">
      <h2 id="titulo-chat" style={{ marginTop: 0 }}>Pergunte sobre o seu documento</h2>
      <p className="small">Exemplos: “Posso sair antes do fim do contrato?”, “Quanto é a multa por atraso?”</p>
      <div className="chat-log" aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={`msg ${m.role}`}>
            <span className="sr-only">{m.role === "user" ? "Você perguntou:" : "Resposta:"}</span>
            {m.content}
            {!!m.excerpts?.length && (
              <div className="small" style={{ marginTop: 6 }}>
                <strong>Trechos do seu documento:</strong>
                {m.excerpts.map((x, j) => <blockquote key={j}>“{x}”</blockquote>)}
              </div>
            )}
            {!!m.citations?.length && (
              <ul className="cites">
                {m.citations.map((c) => (
                  <li key={c.sourceId}><a href={c.url} target="_blank" rel="noopener noreferrer">{c.reference}</a></li>
                ))}
              </ul>
            )}
          </div>
        ))}
        {busy && <div className="msg assistant row"><span className="spinner" aria-hidden /> Pensando…</div>}
      </div>
      <form onSubmit={send}>
        <label htmlFor="pergunta">Sua pergunta</label>
        <textarea id="pergunta" value={q} onChange={(e) => setQ(e.target.value)} maxLength={1000} placeholder="Escreva sua dúvida aqui" />
        {err && <p className="error" role="alert">{err}</p>}
        <button type="submit" disabled={busy || q.trim().length < 2} style={{ marginTop: 8 }}>Perguntar</button>
      </form>
    </section>
  );
}
