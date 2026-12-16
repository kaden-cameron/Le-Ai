"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase/client";
import { useUser } from "@/components/useUser";
import { AnalysisView } from "@/components/AnalysisView";
import { Chat, type Msg } from "@/components/Chat";
import type { Analysis } from "@/lib/analysis/types";

export default function VerAnalise({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user, ready } = useUser();
  const sb = getSupabase();
  const [row, setRow] = useState<{ title: string; result: Analysis; doc_text_redacted: string | null; document_path: string | null } | null>(null);
  const [msgs, setMsgs] = useState<Msg[] | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!sb || !user) return;
    (async () => {
      const { data } = await sb.from("analyses").select("title,result,doc_text_redacted,document_path").eq("id", id).maybeSingle();
      if (!data) return setNotFound(true);
      setRow(data);
      const m = await sb.from("chat_messages").select("role,content").eq("analysis_id", id).order("created_at");
      setMsgs((m.data as Msg[]) ?? []);
    })();
  }, [sb, user, id]);

  if (!ready) return <p>Carregando…</p>;
  if (!user) return <p>Você precisa <Link href="/entrar">entrar</Link>.</p>;
  if (notFound) return <p>Análise não encontrada. <Link href="/minhas-analises">Voltar</Link></p>;
  if (!row || !msgs) return <p>Carregando…</p>;

  async function openFile() {
    const { data } = await sb!.storage.from("documentos").createSignedUrl(row!.document_path!, 60);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank", "noopener");
  }

  return (
    <>
      <p><Link href="/minhas-analises">← Minhas análises</Link></p>
      <h1>{row.title}</h1>
      {row.document_path && <button className="secondary" onClick={openFile}>Abrir arquivo original</button>}
      <AnalysisView a={row.result} />
      {row.doc_text_redacted && (
        <Chat
          docText={row.doc_text_redacted}
          docType={row.result.docType}
          initial={msgs}
          onExchange={async (q, a) => {
            await sb!.from("chat_messages").insert([
              { analysis_id: id, role: "user", content: q.content },
              { analysis_id: id, role: "assistant", content: a.content },
            ]);
          }}
        />
      )}
    </>
  );
}
