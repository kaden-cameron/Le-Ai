import { Camera, Landmark, ShieldCheck, Volume2 } from "lucide-react";
import { LEGAL_FOOTER_PTBR } from "@/types/analysis";

const PILLARS = [
  {
    icon: Camera,
    title: "Fotografe o documento",
    text: "Contrato, cartão de loja, conta de luz ou aviso de corte.",
  },
  {
    icon: Landmark,
    title: "Fontes oficiais",
    text: "Receita Federal, Banco Central, leis do Planalto e ANEEL.",
  },
  {
    icon: Volume2,
    title: "Português simples",
    text: "Explicação clara, com áudio para ouvir o resumo.",
  },
] as const;

export default function Home() {
  return (
    <main className="flex flex-1 flex-col px-5 pt-safe">
      <section className="flex flex-1 flex-col justify-center gap-8 py-12 animate-slide-up">
        <header className="space-y-3">
          <p className="inline-flex items-center gap-2 rounded-pill border border-line bg-cyan-soft px-3 py-1 text-small font-medium text-cyan">
            <ShieldCheck aria-hidden className="size-4" />
            Gratuito · Feito para Perus e São Paulo
          </p>
          <h1 className="text-5xl font-extrabold tracking-tight">
            Lê <span className="text-cyan">AÍ</span>
          </h1>
          <p className="text-xl font-medium text-muted">Entenda seus direitos. Proteja seu lar.</p>
        </header>

        <ul className="space-y-3">
          {PILLARS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="card flex items-start gap-4 p-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-cyan-soft text-cyan">
                <Icon aria-hidden className="size-5" />
              </span>
              <div>
                <h2 className="font-semibold">{title}</h2>
                <p className="text-small text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ul>

        <p className="rounded-2xl border border-dashed border-line-strong p-4 text-small text-muted">
          Protótipo em construção — as telas de análise estão sendo montadas.
        </p>
      </section>

      <footer className="border-t border-line py-5 text-center text-small text-subtle pb-safe">
        {LEGAL_FOOTER_PTBR}
        <span className="mt-1 block text-subtle/80">Team K-MAP</span>
      </footer>
    </main>
  );
}
