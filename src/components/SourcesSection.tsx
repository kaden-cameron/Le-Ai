import { AlertTriangle, Building2, ChevronDown, Landmark, MessageSquareWarning, Scale } from "lucide-react";
import { ExternalLink, StatusChip } from "@/components/ui";
import { formatCnpj } from "@/lib/externalApis";
import { formatBrl, formatPct } from "@/lib/riskEngine";
import type { AnalysisResponse, VerifiedSourceItem } from "@/types/analysis";
import { COMPLAINTS_DISCLAIMER_PTBR } from "@/types/analysis";

interface SourcesSectionProps {
  sources: AnalysisResponse["sources"];
  companyCheck: AnalysisResponse["companyCheck"];
}

function formatAge(months: number | null): string {
  if (months === null) return "Não informada";
  if (months < 12) return `${months} ${months === 1 ? "mês" : "meses"}`;
  const years = Math.floor(months / 12);
  return `${years} ${years === 1 ? "ano" : "anos"}`;
}

const BUCKET_STYLE = {
  legislation: { icon: Scale, swatch: "bg-src-legislation", text: "text-src-legislation", link: "Ler texto oficial" },
  official_guidance: { icon: Landmark, swatch: "bg-src-guidance", text: "text-src-guidance", link: "Abrir guia oficial" },
} as const;

function BucketHeader({
  number,
  title,
  subtitle,
  count,
  swatch,
  icon: Icon,
  id,
}: {
  number: number;
  title: string;
  subtitle: string;
  count?: number;
  swatch: string;
  icon: typeof Scale;
  id: string;
}) {
  return (
    <div className="mb-3 flex items-center gap-3">
      <span className={`flex size-11 shrink-0 items-center justify-center rounded-full text-ink ${swatch}`}>
        <Icon aria-hidden className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 id={id} className="font-medium text-snow">
          <span className="sr-only">Grupo {number}: </span>
          {title}
        </h3>
        <p className="text-meta text-fog-dark">{subtitle}</p>
      </div>
      {count !== undefined ? (
        <span className="text-[1.75rem] font-light leading-none text-snow" aria-label={`${count} itens`}>
          {count}
        </span>
      ) : null}
    </div>
  );
}

function SourceRows({ items, category }: { items: readonly VerifiedSourceItem[]; category: keyof typeof BUCKET_STYLE }) {
  const style = BUCKET_STYLE[category];
  return (
    <ul className="space-y-1.5">
      {items.map((item) => (
        <li key={item.id}>
          <details className="group rounded-[1.125rem] bg-panel-raised open:bg-graphite-deep">
            <summary className="flex min-h-14 items-center gap-3 px-3.5 py-3">
              <span aria-hidden className={`size-2 shrink-0 rounded-full ${style.swatch}`} />
              <span className="min-w-0 flex-1">
                <span className={`block text-meta font-semibold ${style.text}`}>{item.citation}</span>
                <span className="block text-small text-snow">{item.title}</span>
              </span>
              <ChevronDown aria-hidden className="size-4 shrink-0 text-fog transition-transform group-open:rotate-180" />
            </summary>
            <div className="space-y-2.5 px-3.5 pb-3.5 pl-[2.375rem]">
              <p className="text-small text-fog">{item.summaryPtBr}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 text-meta text-fog-dark">
                <ExternalLink
                  href={item.officialUrl}
                  className="min-h-10 rounded-pill bg-card px-3.5 text-small font-medium text-ink"
                >
                  {style.link}
                </ExternalLink>
                <span>Verificado em {item.lastVerified}</span>
              </div>
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}

/**
 * Strictly separated into 3 distinct visual buckets (SPEC guardrail 3):
 *   1. Legislação (legislation)
 *   2. Orientação Oficial (official_guidance)
 *   3. Empresa & Reclamações de Consumidores (BrasilAPI + consumer_complaints)
 */
export function SourcesSection({ sources, companyCheck }: SourcesSectionProps) {
  const complaints = sources.consumerComplaints;

  return (
    <div className="space-y-4">
      <p className="px-1 text-small text-fog">
        Três grupos separados de propósito: leis, guias oficiais e histórico de empresas não se misturam.
      </p>

      {/* Bucket 1: Legislação */}
      <section aria-labelledby="src-legislation" className="panel p-4">
        <BucketHeader
          id="src-legislation"
          number={1}
          title="Legislação"
          subtitle="Leis federais oficiais (Planalto)"
          count={sources.legislation.length}
          swatch="bg-src-legislation"
          icon={Scale}
        />
        {sources.legislation.length === 0 ? (
          <p className="rounded-[1.125rem] bg-panel-raised p-3.5 text-small text-fog-dark">
            Nenhuma lei específica listada para este documento.
          </p>
        ) : (
          <SourceRows items={sources.legislation} category="legislation" />
        )}
      </section>

      {/* Bucket 2: Orientação Oficial */}
      <section aria-labelledby="src-guidance" className="panel p-4">
        <BucketHeader
          id="src-guidance"
          number={2}
          title="Orientação Oficial"
          subtitle="ANEEL, Procon-SP, Banco Central, Defensoria"
          count={sources.officialGuidance.length}
          swatch="bg-src-guidance"
          icon={Landmark}
        />
        {sources.officialGuidance.length === 0 ? (
          <p className="rounded-[1.125rem] bg-panel-raised p-3.5 text-small text-fog-dark">
            Nenhuma orientação oficial específica listada.
          </p>
        ) : (
          <SourceRows items={sources.officialGuidance} category="official_guidance" />
        )}
      </section>

      {/* Bucket 3: Empresa & Reclamações de Consumidores */}
      <section aria-labelledby="src-complaints" className="panel space-y-3 p-4">
        <BucketHeader
          id="src-complaints"
          number={3}
          title="Empresa & Reclamações"
          subtitle="Receita Federal (BrasilAPI) e Consumidor.gov.br"
          swatch="bg-src-complaints"
          icon={MessageSquareWarning}
        />

        {companyCheck ? (
          <div className="card-paper space-y-3 rounded-[1.375rem] p-4">
            <div className="flex items-start gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-card text-ink">
                <Building2 aria-hidden className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold leading-snug text-ink">{companyCheck.nomeFantasia || companyCheck.razaoSocial}</p>
                <p className="text-meta text-ink-muted">CNPJ {formatCnpj(companyCheck.cnpj)}</p>
              </div>
              <StatusChip
                tone={
                  companyCheck.situacaoCadastral === "ATIVA"
                    ? "green"
                    : companyCheck.dataSource === "unavailable"
                      ? "neutral"
                      : "coral"
                }
              >
                {companyCheck.situacaoCadastral}
              </StatusChip>
            </div>

            {companyCheck.dataSource !== "unavailable" ? (
              <>
                <div aria-hidden className="dash-line h-px" />
                <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-small">
                  <div>
                    <dt className="text-meta text-ink-muted">Aberta há</dt>
                    <dd className="font-medium text-ink">{formatAge(companyCheck.companyAgeMonths)}</dd>
                  </div>
                  <div>
                    <dt className="text-meta text-ink-muted">Cidade / UF</dt>
                    <dd className="font-medium text-ink">
                      {[companyCheck.municipio, companyCheck.uf].filter(Boolean).join(" / ") || "Não informado"}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-meta text-ink-muted">Atividade principal</dt>
                    <dd className="font-medium text-ink">{companyCheck.cnaePrincipal || "Não informada"}</dd>
                  </div>
                  {companyCheck.capitalSocialBrl > 0 ? (
                    <div className="col-span-2">
                      <dt className="text-meta text-ink-muted">Capital social</dt>
                      <dd className="font-medium text-ink">{formatBrl(companyCheck.capitalSocialBrl)}</dd>
                    </div>
                  ) : null}
                </dl>
              </>
            ) : null}

            <p className="text-meta text-ink-muted">
              {companyCheck.dataSource === "live_brasilapi"
                ? "Consulta ao vivo na Receita Federal (BrasilAPI)"
                : companyCheck.dataSource === "cached_fallback"
                  ? "Referência em cache (consulta ao vivo indisponível)"
                  : "Consulta à Receita Federal indisponível agora"}
            </p>
          </div>
        ) : (
          <p className="rounded-[1.125rem] bg-panel-raised p-3.5 text-small text-fog-dark">
            Nenhum CNPJ válido apareceu neste documento para consulta na Receita Federal.
          </p>
        )}

        {complaints ? (
          <div className="space-y-3 rounded-[1.375rem] bg-panel-raised p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
              <p className="font-medium text-snow">{complaints.companyMatched}</p>
              <span className="text-meta text-fog-dark">{complaints.snapshotPeriod}</span>
            </div>

            {complaints.resolutionRatePct !== null ? (
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between text-small">
                  <span className="text-fog">Reclamações resolvidas</span>
                  <span className="text-xl font-semibold text-lime">{formatPct(complaints.resolutionRatePct)}</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-panel">
                  <div
                    className="h-full origin-left rounded-full bg-lime animate-grow-x"
                    style={{ width: `${Math.min(100, complaints.resolutionRatePct)}%` }}
                  />
                </div>
              </div>
            ) : null}

            {complaints.dataKind === "official" ? (
              <dl className="grid grid-cols-2 gap-2 text-center">
                <div className="rounded-[0.875rem] bg-panel px-2 py-2.5">
                  <dt className="text-meta text-fog-dark">Reclamações respondidas</dt>
                  <dd className="font-medium text-snow">{complaints.totalComplaints.toLocaleString("pt-BR")}</dd>
                </div>
                <div className="rounded-[0.875rem] bg-panel px-2 py-2.5">
                  <dt className="text-meta text-fog-dark">Procedentes</dt>
                  <dd className="font-medium text-snow">
                    {complaints.validComplaints !== null ? complaints.validComplaints.toLocaleString("pt-BR") : "Não publicado"}
                  </dd>
                </div>
                <div className="rounded-[0.875rem] bg-panel px-2 py-2.5">
                  <dt className="text-meta text-fog-dark">Índice por 1 mi de clientes</dt>
                  <dd className="font-medium text-snow">
                    {complaints.complaintIndexPerMillionClients !== null
                      ? complaints.complaintIndexPerMillionClients.toLocaleString("pt-BR", { maximumFractionDigits: 2 })
                      : "Não publicado"}
                  </dd>
                </div>
                <div className="rounded-[0.875rem] bg-panel px-2 py-2.5">
                  <dt className="text-meta text-fog-dark">Clientes</dt>
                  <dd className="font-medium text-snow">
                    {complaints.totalClients !== null ? complaints.totalClients.toLocaleString("pt-BR") : "Não publicado"}
                  </dd>
                </div>
              </dl>
            ) : (
              <dl className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-[0.875rem] bg-panel px-2 py-2.5">
                  <dt className="text-meta text-fog-dark">Reclamações</dt>
                  <dd className="font-medium text-snow">{complaints.totalComplaints.toLocaleString("pt-BR")}</dd>
                </div>
                <div className="rounded-[0.875rem] bg-panel px-2 py-2.5">
                  <dt className="text-meta text-fog-dark">Resposta</dt>
                  <dd className="font-medium text-snow">
                    {complaints.avgResponseDays !== null
                      ? `${complaints.avgResponseDays.toFixed(1).replace(".", ",")} dias`
                      : "—"}
                  </dd>
                </div>
                <div className="rounded-[0.875rem] bg-panel px-2 py-2.5">
                  <dt className="text-meta text-fog-dark">Nota</dt>
                  <dd className="font-medium text-snow">
                    {complaints.satisfactionScoreOutOf5 !== null
                      ? `${complaints.satisfactionScoreOutOf5.toFixed(1).replace(".", ",")}/5`
                      : "—"}
                  </dd>
                </div>
              </dl>
            )}

            <ExternalLink href={complaints.sourceUrl} className="min-h-11 text-small font-medium text-lime">
              {complaints.dataKind === "official" ? "Ver dados oficiais do Banco Central" : "Fonte dos dados"}
            </ExternalLink>
          </div>
        ) : (
          <p className="rounded-[1.125rem] bg-panel-raised p-3.5 text-small text-fog-dark">
            Não encontramos histórico desta empresa no recorte local do Consumidor.gov.br.
          </p>
        )}

        {/* Mandatory inline complaints disclaimer (SPEC guardrail 3 — exact wording) */}
        <div className="flex items-start gap-2.5 rounded-[1.125rem] border border-src-complaints/50 p-3.5 text-small text-fog">
          <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0 text-src-complaints" />
          <p>{complaints?.legalDisclaimer ?? COMPLAINTS_DISCLAIMER_PTBR}</p>
        </div>
      </section>
    </div>
  );
}
