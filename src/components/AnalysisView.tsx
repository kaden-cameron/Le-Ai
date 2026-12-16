import type { Analysis, Citation } from "@/lib/analysis/types";

function Cites({ citations }: { citations: Citation[] }) {
  if (!citations.length) return null;
  return (
    <>
      <p className="small" style={{ margin: "8px 0 0" }}><strong>Fontes oficiais:</strong></p>
      <ul className="cites">
        {citations.map((c) => (
          <li key={c.sourceId}>
            <a href={c.url} target="_blank" rel="noopener noreferrer">
              {c.reference}
            </a>{" "}
            — {c.title} <span className="sr-only">(abre em nova aba)</span>
          </li>
        ))}
      </ul>
    </>
  );
}

export function AnalysisView({ a }: { a: Analysis }) {
  const problems = a.flags.filter((f) => f.level === "possivel_problema").length;
  return (
    <section aria-labelledby="titulo-resultado">
      <h2 id="titulo-resultado">Resultado: {a.docTypeLabel}</h2>
      <div className="card">
        <h3>Resumo em linguagem simples</h3>
        <p>{a.summary}</p>
        {a.keyFacts.length > 0 && (
          <dl className="facts">
            {a.keyFacts.map((f) => (
              <div key={f.label} style={{ display: "contents" }}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
        <p className="small">
          {a.mode === "ia" ? "Feito com verificações automáticas e inteligência artificial." : "Feito com verificações automáticas por regras (sem inteligência artificial)."}{" "}
          {a.extractionMethod === "ocr" ? "Texto lido de imagem (OCR)." : "Texto lido do PDF."}
        </p>
      </div>

      <h2>Pontos que merecem atenção ({a.flags.length})</h2>
      {a.flags.length === 0 && <p>Não encontramos pontos nas verificações que fazemos. Isso não garante que o contrato esteja livre de problemas.</p>}
      {problems > 0 && (
        <p className="small">
          <strong>“Possível problema”</strong> = pode ir contra uma regra da lei. <strong>“Atenção”</strong> = merece cuidado, mas pode ser permitido. Nenhum é uma violação confirmada.
        </p>
      )}
      {a.flags.map((f) => (
        <article key={f.id} className={`card flag ${f.level}`} aria-labelledby={`flag-${f.id}`}>
          <span className="badge">{f.level === "possivel_problema" ? "Possível problema" : "Atenção"}</span>
          {f.origin === "ia" && <span className="badge" style={{ marginLeft: 6 }}>Sugerido pela IA</span>}
          <h3 id={`flag-${f.id}`}>{f.title}</h3>
          {f.excerpt && <blockquote>“{f.excerpt}”</blockquote>}
          <p>{f.explanation}</p>
          {f.whyItMatters && <p><strong>Por que importa:</strong> {f.whyItMatters}</p>}
          <Cites citations={f.citations} />
        </article>
      ))}

      <h2>O que fazer agora</h2>
      <ol>
        {a.nextSteps.map((s) => <li key={s}>{s}</li>)}
      </ol>

      <h2>Limites desta análise</h2>
      <ul>
        {a.uncertainty.map((s) => <li key={s}>{s}</li>)}
      </ul>
      <p className="notice" role="note">{a.disclaimer}</p>
    </section>
  );
}
