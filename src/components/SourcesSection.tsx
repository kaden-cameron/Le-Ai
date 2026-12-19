"use client";

import { AlertTriangle, Building2, ChevronDown, Landmark, MessageSquareWarning, Scale } from "lucide-react";
import { ExternalLink, StatusChip } from "@/components/ui";
import { COMPLAINTS_DISCLAIMER_EN, localizeSource } from "@/data/content_en";
import { formatCnpj } from "@/lib/externalApis";
import { useLanguage } from "@/lib/languageStore";
import { formatBrl } from "@/lib/riskEngine";
import { LEGAL_VALIDATION } from "@/lib/sourceMatcher";
import type { AnalysisResponse, VerifiedSourceItem } from "@/types/analysis";
import { COMPLAINTS_DISCLAIMER_PTBR } from "@/types/analysis";

interface SourcesSectionProps {
  sources: AnalysisResponse["sources"];
  companyCheck: AnalysisResponse["companyCheck"];
}

function formatAge(months: number | null, isEn: boolean): string {
  if (months === null) return isEn ? "Not reported" : "Não informada";
  if (months < 12) return isEn ? `${months} ${months === 1 ? "month" : "months"}` : `${months} ${months === 1 ? "mês" : "meses"}`;
  const years = Math.floor(months / 12);
  return isEn ? `${years} ${years === 1 ? "year" : "years"}` : `${years} ${years === 1 ? "ano" : "anos"}`;
}

const BUCKET_STYLE = {
  legislation: { icon: Scale, swatch: "bg-src-legislation", text: "text-src-legislation", linkPt: "Ler texto oficial", linkEn: "Read official text" },
  official_guidance: { icon: Landmark, swatch: "bg-src-guidance", text: "text-src-guidance", linkPt: "Abrir guia oficial", linkEn: "Open official guide" },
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

function SourceRows({ items, category, isEn }: { items: readonly VerifiedSourceItem[]; category: keyof typeof BUCKET_STYLE; isEn: boolean }) {
  const style = BUCKET_STYLE[category];
  return (
    <ul className="space-y-1.5">
      {items.map((source) => localizeSource(source, isEn)).map((item) => (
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
                  {isEn ? style.linkEn : style.linkPt}
                </ExternalLink>
                <span>
                  {isEn ? `Verified ${item.lastVerified}` : `Verificado em ${item.lastVerified}`}
                  {item.verification === "secondary_copy"
                    ? isEn
                      ? " · from a copy (official site unreachable)"
                      : " · em cópia (site oficial fora do ar)"
                    : isEn
                      ? " · official text"
                      : " · texto oficial"}
                </span>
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
  const { isEn } = useLanguage();
  const complaints = sources.consumerComplaints;

  return (
    <div className="space-y-4">
      <p className="px-1 text-small text-fog">
        {isEn
          ? "Three separate groups by design: laws, official guides, and company records are never mixed."
          : "Três grupos separados de propósito: leis, guias oficiais e histórico de empresas não se misturam."}
      </p>

      {LEGAL_VALIDATION.status !== "professionally_reviewed" ? (
        <section aria-label={isEn ? "Source validation status" : "Status de validação das fontes"} className="panel space-y-2 p-4">
          <StatusChip tone="coral">{isEn ? LEGAL_VALIDATION.statusLabelEn : LEGAL_VALIDATION.statusLabelPtBr}</StatusChip>
          <p className="text-small text-fog">{isEn ? LEGAL_VALIDATION.whatWasDoneEn : LEGAL_VALIDATION.whatWasDonePtBr}</p>
          <p className="text-small text-fog">{isEn ? LEGAL_VALIDATION.nextStepEn : LEGAL_VALIDATION.nextStepPtBr}</p>
          <p className="text-small text-fog-dark">{isEn ? LEGAL_VALIDATION.pendingReformsEn : LEGAL_VALIDATION.pendingReformsPtBr}</p>
        </section>
      ) : null}

      {/* Bucket 1: Legislação */}
      <section aria-labelledby="src-legislation" className="panel p-4">
        <BucketHeader
          id="src-legislation"
          number={1}
          title={isEn ? "Legislation" : "Legislação"}
          subtitle={isEn ? "Official Brazilian federal laws (Planalto)" : "Leis federais oficiais (Planalto)"}
          count={sources.legislation.length}
          swatch="bg-src-legislation"
          icon={Scale}
        />
        {sources.legislation.length === 0 ? (
          <p className="rounded-[1.125rem] bg-panel-raised p-3.5 text-small text-fog-dark">
            {isEn ? "No specific federal law listed for this document." : "Nenhuma lei específica listada para este documento."}
          </p>
        ) : (
          <SourceRows items={sources.legislation} category="legislation" isEn={isEn} />
        )}
      </section>

      {/* Bucket 2: Orientação Oficial */}
      <section aria-labelledby="src-guidance" className="panel p-4">
        <BucketHeader
          id="src-guidance"
          number={2}
          title={isEn ? "Official Guidance" : "Orientação Oficial"}
          subtitle={isEn ? "ANEEL, Procon-SP, Central Bank, Public Defender" : "ANEEL, Procon-SP, Banco Central, Defensoria"}
          count={sources.officialGuidance.length}
          swatch="bg-src-guidance"
          icon={Landmark}
        />
        {sources.officialGuidance.length === 0 ? (
          <p className="rounded-[1.125rem] bg-panel-raised p-3.5 text-small text-fog-dark">
            {isEn ? "No specific official guidance listed." : "Nenhuma orientação oficial específica listada."}
          </p>
        ) : (
          <SourceRows items={sources.officialGuidance} category="official_guidance" isEn={isEn} />
        )}
      </section>

      {/* Bucket 3: Empresa & Reclamações de Consumidores */}
      <section aria-labelledby="src-complaints" className="panel space-y-3 p-4">
        <BucketHeader
          id="src-complaints"
          number={3}
          title={isEn ? "Company & Complaints" : "Empresa & Reclamações"}
          subtitle={isEn ? "Federal Revenue, Central Bank & Procons (Sindec)" : "Receita Federal, Banco Central e Procons (Sindec)"}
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
                    <dt className="text-meta text-ink-muted">{isEn ? "Open for" : "Aberta há"}</dt>
                    <dd className="font-medium text-ink">{formatAge(companyCheck.companyAgeMonths, isEn)}</dd>
                  </div>
                  <div>
                    <dt className="text-meta text-ink-muted">{isEn ? "City / State" : "Cidade / UF"}</dt>
                    <dd className="font-medium text-ink">
                      {[companyCheck.municipio, companyCheck.uf].filter(Boolean).join(" / ") || (isEn ? "Not reported" : "Não informado")}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-meta text-ink-muted">{isEn ? "Main activity" : "Atividade principal"}</dt>
                    <dd className="font-medium text-ink">{companyCheck.cnaePrincipal || (isEn ? "Not reported" : "Não informada")}</dd>
                  </div>
                  {companyCheck.capitalSocialBrl > 0 ? (
                    <div className="col-span-2">
                      <dt className="text-meta text-ink-muted">{isEn ? "Share capital" : "Capital social"}</dt>
                      <dd className="font-medium text-ink">{formatBrl(companyCheck.capitalSocialBrl)}</dd>
                    </div>
                  ) : null}
                </dl>
              </>
            ) : null}

            <p className="text-meta text-ink-muted">
              {companyCheck.dataSource === "live_brasilapi"
                ? isEn ? "Live lookup at Receita Federal (BrasilAPI)" : "Consulta ao vivo na Receita Federal (BrasilAPI)"
                : companyCheck.dataSource === "cached_fallback"
                  ? isEn ? "Cached reference (live lookup unavailable)" : "Referência em cache (consulta ao vivo indisponível)"
                  : isEn ? "Receita Federal lookup unavailable right now" : "Consulta à Receita Federal indisponível agora"}
            </p>
          </div>
        ) : (
          <p className="rounded-[1.125rem] bg-panel-raised p-3.5 text-small text-fog-dark">
            {isEn
              ? "No valid CNPJ appeared in this document to look up at Receita Federal."
              : "Nenhum CNPJ válido apareceu neste documento para consulta na Receita Federal."}
          </p>
        )}

        {complaints ? (
          <div className="space-y-3 rounded-[1.375rem] bg-panel-raised p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
              <p className="font-medium text-snow">{complaints.companyMatched}</p>
              <span className="text-meta text-fog-dark">{complaints.snapshotPeriod}</span>
            </div>

            {complaints.sourceKind === "bcb_ranking" ? (
              <dl className="grid grid-cols-2 gap-2 text-center">
                <div className="rounded-[0.875rem] bg-panel px-2 py-2.5">
                  <dt className="text-meta text-fog-dark">{isEn ? "Complaints answered" : "Reclamações respondidas"}</dt>
                  <dd className="font-medium text-snow">{complaints.totalComplaints.toLocaleString(isEn ? "en-US" : "pt-BR")}</dd>
                </div>
                <div className="rounded-[0.875rem] bg-panel px-2 py-2.5">
                  <dt className="text-meta text-fog-dark">{isEn ? "Upheld" : "Procedentes"}</dt>
                  <dd className="font-medium text-snow">
                    {complaints.validComplaints !== null
                      ? complaints.validComplaints.toLocaleString(isEn ? "en-US" : "pt-BR")
                      : isEn ? "Not published" : "Não publicado"}
                  </dd>
                </div>
                <div className="rounded-[0.875rem] bg-panel px-2 py-2.5">
                  <dt className="text-meta text-fog-dark">{isEn ? "Index per 1M clients" : "Índice por 1 mi de clientes"}</dt>
                  <dd className="font-medium text-snow">
                    {complaints.complaintIndexPerMillionClients !== null
                      ? complaints.complaintIndexPerMillionClients.toLocaleString(isEn ? "en-US" : "pt-BR", { maximumFractionDigits: 2 })
                      : isEn ? "Not published" : "Não publicado"}
                  </dd>
                </div>
                <div className="rounded-[0.875rem] bg-panel px-2 py-2.5">
                  <dt className="text-meta text-fog-dark">{isEn ? "Clients" : "Clientes"}</dt>
                  <dd className="font-medium text-snow">
                    {complaints.totalClients !== null
                      ? complaints.totalClients.toLocaleString(isEn ? "en-US" : "pt-BR")
                      : isEn ? "Not published" : "Não publicado"}
                  </dd>
                </div>
              </dl>
            ) : (
              <dl className="grid grid-cols-2 gap-2 text-center">
                <div className="rounded-[0.875rem] bg-panel px-2 py-2.5">
                  <dt className="text-meta text-fog-dark">{isEn ? "Procon demands" : "Demandas nos Procons"}</dt>
                  <dd className="font-medium text-snow">{complaints.totalComplaints.toLocaleString(isEn ? "en-US" : "pt-BR")}</dd>
                </div>
                <div className="rounded-[0.875rem] bg-panel px-2 py-2.5">
                  <dt className="text-meta text-fog-dark">{isEn ? "National rank" : "Ranking nacional"}</dt>
                  <dd className="font-medium text-snow">
                    {complaints.nationalRank !== null
                      ? isEn ? `#${complaints.nationalRank} of 50` : `${complaints.nationalRank}º de 50`
                      : isEn ? "Not published" : "Não publicado"}
                  </dd>
                </div>
              </dl>
            )}

            <ExternalLink href={complaints.sourceUrl} className="min-h-11 text-small font-medium text-lime">
              {complaints.sourceKind === "bcb_ranking"
                ? isEn ? "View official Central Bank data" : "Ver dados oficiais do Banco Central"
                : isEn ? "View official Procon bulletin (Senacon)" : "Ver boletim oficial dos Procons (Senacon)"}
            </ExternalLink>
          </div>
        ) : (
          <p className="rounded-[1.125rem] bg-panel-raised p-3.5 text-small text-fog-dark">
            {isEn
              ? "We did not find this company in the Central Bank or Procon (Sindec) complaint rankings."
              : "Não encontramos esta empresa nos rankings de reclamações do Banco Central nem dos Procons (Sindec)."}
          </p>
        )}

        {/* Mandatory inline complaints disclaimer (SPEC guardrail 3 — exact wording) */}
        <div className="flex items-start gap-2.5 rounded-[1.125rem] border border-src-complaints/50 p-3.5 text-small text-fog">
          <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0 text-src-complaints" />
          <p>
            {isEn ? COMPLAINTS_DISCLAIMER_EN : complaints?.legalDisclaimer ?? COMPLAINTS_DISCLAIMER_PTBR}
          </p>
        </div>
      </section>
    </div>
  );
}
