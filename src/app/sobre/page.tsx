import { LEGAL_SOURCES } from "@/lib/legal/sources";

export const metadata = { title: "Como funciona — Lê Pra Mim" };

export default function Sobre() {
  return (
    <>
      <h1>Como funciona</h1>
      <ol>
        <li>Você envia um PDF ou uma foto do contrato.</li>
        <li>Lemos o texto. Se for foto ou PDF escaneado, usamos leitura de imagem (OCR).</li>
        <li>Verificações automáticas procuram cláusulas que costumam causar problemas em contratos de aluguel e contratos financeiros.</li>
        <li>Cada ponto vem com a explicação e o link da lei ou do órgão público oficial.</li>
        <li>Você pode fazer perguntas sobre o seu documento.</li>
      </ol>
      <h2>O que o Lê Pra Mim não é</h2>
      <p>Não somos advogados nem escritório de advocacia. Não entramos com ação, não representamos ninguém e não garantimos resultado. Para o seu caso, procure a Defensoria Pública do seu estado (gratuita), o Procon ou um advogado.</p>
      <h2>Fontes que usamos</h2>
      <p className="small">Lista inicial de fontes oficiais, conferida em 16/12/2026. Leis mudam: confira sempre o texto oficial.</p>
      <ul>
        {LEGAL_SOURCES.map((s) => (
          <li key={s.id}>
            <a href={s.url} target="_blank" rel="noopener noreferrer">{s.reference}</a> — {s.title}
          </li>
        ))}
      </ul>
    </>
  );
}
