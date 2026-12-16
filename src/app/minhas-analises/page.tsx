"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase/client";
import { useUser } from "@/components/useUser";

interface Row {
  id: string;
  title: string;
  doc_type: string;
  created_at: string;
  document_path: string | null;
}

export default function MinhasAnalises() {
  const { user, ready, enabled } = useUser();
  const [rows, setRows] = useState<Row[]>([]);
  const [msg, setMsg] = useState("");
  const sb = getSupabase();

  const load = useCallback(async () => {
    if (!sb) return;
    const { data } = await sb.from("analyses").select("id,title,doc_type,created_at,document_path").order("created_at", { ascending: false });
    setRows(data ?? []);
  }, [sb]);
  useEffect(() => { if (user) load(); }, [user, load]);

  if (!enabled) return <p>As contas não estão disponíveis neste servidor.</p>;
  if (!ready) return <p>Carregando…</p>;
  if (!user) return <p>Você precisa <Link href="/entrar">entrar</Link> para ver suas análises salvas.</p>;

  async function removeOne(r: Row) {
    if (!confirm(`Apagar “${r.title}” e a conversa dela? Isso não pode ser desfeito.`)) return;
    if (r.document_path) await sb!.storage.from("documentos").remove([r.document_path]);
    const { error } = await sb!.from("analyses").delete().eq("id", r.id);
    setMsg(error ? "Não foi possível apagar. Tente de novo." : "Análise apagada.");
    load();
  }

  async function removeAll() {
    if (!confirm("Apagar TODAS as suas análises, conversas e arquivos? Isso não pode ser desfeito.")) return;
    const paths = rows.map((r) => r.document_path).filter(Boolean) as string[];
    if (paths.length) await sb!.storage.from("documentos").remove(paths);
    const { error } = await sb!.from("analyses").delete().eq("user_id", user!.id);
    setMsg(error ? "Não foi possível apagar tudo. Tente de novo." : "Tudo foi apagado.");
    load();
  }

  async function deleteAccount() {
    if (!confirm("Excluir sua conta e todos os dados dela? Isso não pode ser desfeito.")) return;
    const { data } = await sb!.auth.getSession();
    const r = await fetch("/api/conta/excluir", { method: "POST", headers: { authorization: `Bearer ${data.session?.access_token ?? ""}` } });
    if (r.ok) {
      await sb!.auth.signOut();
      window.location.href = "/";
    } else setMsg((await r.json().catch(() => ({}))).erro ?? "Não foi possível excluir a conta.");
  }

  return (
    <>
      <h1>Minhas análises</h1>
      {msg && <p role="status" className="notice">{msg}</p>}
      {rows.length === 0 && <p>Você ainda não salvou nenhuma análise. <Link href="/">Analisar um documento</Link>.</p>}
      <ul className="plain">
        {rows.map((r) => (
          <li key={r.id} className="card">
            <h2 style={{ margin: 0, fontSize: "1.1rem" }}><Link href={`/minhas-analises/${r.id}`}>{r.title}</Link></h2>
            <p className="small">{new Date(r.created_at).toLocaleDateString("pt-BR")} · {r.document_path ? "com arquivo original" : "sem arquivo original"}</p>
            <button className="danger" onClick={() => removeOne(r)}>Apagar</button>
          </li>
        ))}
      </ul>
      <h2>Seus dados</h2>
      <div className="row">
        {rows.length > 0 && <button className="danger" onClick={removeAll}>Apagar todas as análises</button>}
        <button className="danger" onClick={deleteAccount}>Excluir minha conta</button>
      </div>
    </>
  );
}
