"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { AnalysisView } from "@/components/AnalysisView";
import { Chat, type Msg } from "@/components/Chat";
import { useUser } from "@/components/useUser";
import { getSupabase } from "@/lib/supabase/client";
import type { Analysis } from "@/lib/analysis/types";

type Result = { analysis: Analysis; docText: string };

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [res, setRes] = useState<Result | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  async function analyze(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    setErr("");
    setRes(null);
    setSavedId(null);
    try {
      const fd = new FormData();
      fd.append("arquivo", file);
      const r = await fetch("/api/analisar", { method: "POST", body: fd });
      const data = await r.json().catch(() => ({ erro: "Resposta inválida do servidor." }));
      if (!r.ok) throw new Error(data.erro || "Não foi possível analisar.");
      setRes(data);
      setTimeout(() => resultRef.current?.focus(), 50);
    } catch (e) {
      setErr((e as Error).message === "Failed to fetch" ? "Sem conexão. Verifique sua internet e tente de novo." : (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Entenda seu contrato antes de assinar</h1>
      <p className="lead">
        Envie um contrato de <strong>aluguel</strong> ou um contrato <strong>financeiro</strong> (empréstimo, financiamento, crediário). A gente explica em
        palavras simples, mostra os pontos que merecem atenção e as leis oficiais sobre eles.
      </p>
      <p className="notice">
        Não precisa criar conta. Sem conta, seu documento é apagado logo depois da análise. Isto é informação, não é orientação de advogado.
      </p>

      <form onSubmit={analyze} aria-describedby="dica-arquivo">
        <div
          className={`drop ${over ? "over" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files?.[0]; if (f) setFile(f); }}
        >
          <label htmlFor="arquivo">Escolha o documento ou tire uma foto</label>
          <p id="dica-arquivo" className="small">PDF ou foto (JPG, PNG, WEBP), até 10 MB e 20 páginas. Na foto: boa luz, papel reto e inteiro.</p>
          {/* Native file button text follows the browser language ("Choose File"), so it is visually replaced by a PT-BR button. */}
          <input id="arquivo" name="arquivo" type="file" className="file-hidden" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <label htmlFor="arquivo" className="btn secondary file-btn">Escolher arquivo ou tirar foto</label>
          <p className="small" aria-live="polite">{file ? <>Selecionado: <strong>{file.name}</strong></> : "Nenhum arquivo escolhido."}</p>
        </div>
        {err && <p className="error" role="alert">{err}</p>}
        <div className="row" style={{ marginTop: 12 }}>
          <button type="submit" disabled={!file || busy}>{busy ? "Analisando…" : "Analisar documento"}</button>
          {busy && <span className="row small" role="status"><span className="spinner" aria-hidden /> Lendo o documento. Fotos podem levar até 1 minuto.</span>}
        </div>
      </form>

      {res && (
        <div ref={resultRef} tabIndex={-1} style={{ outline: "none" }}>
          <AnalysisView a={res.analysis} />
          <SaveBox res={res} file={file} savedId={savedId} onSaved={setSavedId} />
          <Chat
            docText={res.docText}
            docType={res.analysis.docType}
            onExchange={async (q: Msg, a: Msg) => {
              const sb = getSupabase();
              if (!sb || !savedId) return;
              await sb.from("chat_messages").insert([
                { analysis_id: savedId, role: "user", content: q.content },
                { analysis_id: savedId, role: "assistant", content: a.content },
              ]);
            }}
          />
          <p className="row">
            <button type="button" className="secondary" onClick={() => { setRes(null); setFile(null); window.scrollTo(0, 0); }}>
              Analisar outro documento
            </button>
          </p>
        </div>
      )}
    </>
  );
}

function SaveBox({ res, file, savedId, onSaved }: { res: Result; file: File | null; savedId: string | null; onSaved: (id: string) => void }) {
  const { user, enabled } = useUser();
  const [keepFile, setKeepFile] = useState(false);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  if (!enabled) return null;
  if (!user)
    return (
      <p className="card small">
        Quer guardar esta análise para ver depois? <Link href="/entrar">Crie uma conta ou entre</Link>. É opcional.
      </p>
    );
  if (savedId)
    return (
      <p className="card" role="status">
        Análise salva. Veja em <Link href="/minhas-analises">Minhas análises</Link>. As perguntas desta conversa também serão salvas.
      </p>
    );

  async function save() {
    const sb = getSupabase()!;
    setBusy(true);
    setMsg("");
    try {
      const { data, error } = await sb
        .from("analyses")
        .insert({ title: title.trim() || res.analysis.docTypeLabel, doc_type: res.analysis.docType, result: res.analysis, doc_text_redacted: res.docText })
        .select("id")
        .single();
      if (error) throw error;
      if (keepFile && file) {
        const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z]/g, "") || "pdf";
        const path = `${user!.id}/${data.id}.${ext}`;
        const up = await sb.storage.from("documentos").upload(path, file, { upsert: false, contentType: file.type });
        if (up.error) throw up.error;
        await sb.from("analyses").update({ document_path: path }).eq("id", data.id);
      }
      onSaved(data.id);
    } catch {
      setMsg("Não foi possível salvar agora. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Salvar na sua conta (opcional)</h2>
      <label htmlFor="titulo">Nome para lembrar (ex.: “Aluguel casa da Rua X”)</label>
      <input id="titulo" type="text" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
      <p>
        <input id="guardar-arquivo" type="checkbox" checked={keepFile} onChange={(e) => setKeepFile(e.target.checked)} />{" "}
        <label htmlFor="guardar-arquivo" style={{ display: "inline", fontWeight: 400 }}>Guardar também o arquivo original (em área privada). Se não marcar, só a análise é salva.</label>
      </p>
      {msg && <p className="error" role="alert">{msg}</p>}
      <button type="button" onClick={save} disabled={busy}>{busy ? "Salvando…" : "Salvar análise"}</button>
      <p className="small">Você pode apagar tudo quando quiser em Minhas análises.</p>
    </div>
  );
}
