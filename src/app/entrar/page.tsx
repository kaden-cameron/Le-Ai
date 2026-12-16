"use client";
import { useState } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase/client";

export default function Entrar() {
  const sb = getSupabase();
  const [mode, setMode] = useState<"entrar" | "criar">("entrar");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [consent, setConsent] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  if (!sb)
    return (
      <>
        <h1>Contas</h1>
        <p>As contas não estão disponíveis neste servidor. Você pode usar a análise normalmente, sem cadastro.</p>
        <p><Link href="/">Voltar para a análise</Link></p>
      </>
    );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setMsg("");
    setBusy(true);
    try {
      if (mode === "criar") {
        const { error } = await sb!.auth.signUp({ email, password: pw, options: { emailRedirectTo: `${window.location.origin}/minhas-analises` } });
        if (error) throw error;
        setMsg("Conta criada. Se pedirmos confirmação, abra o link enviado para o seu e-mail.");
      } else {
        const { error } = await sb!.auth.signInWithPassword({ email, password: pw });
        if (error) throw error;
        window.location.href = "/minhas-analises";
      }
    } catch {
      setErr(mode === "criar" ? "Não foi possível criar a conta. Confira o e-mail e use uma senha com pelo menos 8 caracteres." : "E-mail ou senha incorretos.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>{mode === "entrar" ? "Entrar" : "Criar conta"}</h1>
      <p className="notice">A conta é opcional. Ela serve só para guardar análises e conversas. Você pode apagar tudo quando quiser.</p>
      <form onSubmit={submit} className="card">
        <label htmlFor="email">E-mail</label>
        <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <label htmlFor="senha">Senha (mínimo 8 caracteres)</label>
        <input id="senha" type="password" autoComplete={mode === "entrar" ? "current-password" : "new-password"} minLength={8} required value={pw} onChange={(e) => setPw(e.target.value)} />
        {mode === "criar" && (
          <p>
            <input id="consent" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required />{" "}
            <label htmlFor="consent" style={{ display: "inline", fontWeight: 400 }}>
              Li e concordo com a <Link href="/privacidade">política de privacidade</Link>.
            </label>
          </p>
        )}
        {err && <p className="error" role="alert">{err}</p>}
        {msg && <p role="status">{msg}</p>}
        <div className="row" style={{ marginTop: 10 }}>
          <button type="submit" disabled={busy || (mode === "criar" && !consent)}>{mode === "entrar" ? "Entrar" : "Criar conta"}</button>
          <button type="button" className="secondary" onClick={() => setMode(mode === "entrar" ? "criar" : "entrar")}>
            {mode === "entrar" ? "Não tenho conta" : "Já tenho conta"}
          </button>
        </div>
      </form>
    </>
  );
}
