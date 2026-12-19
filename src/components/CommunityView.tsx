"use client";

import { useState, useSyncExternalStore } from "react";
import {
  ChevronDown,
  ChevronRight,
  Lightbulb,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  Send,
  ThumbsUp,
  Users,
} from "lucide-react";
import caseStudiesData from "@/data/case_studies.json";
import {
  ANONYMIZATION_NOTICE_EN,
  localizeAuthorLabel,
  localizeCaseStudy,
  localizeCommunityIssue,
  localizeResourceGroup,
} from "@/data/content_en";
import localResourcesData from "@/data/local_resources.json";
import {
  ExternalLink,
  IconCircle,
  LegalFooter,
  ListPanel,
  ScreenHeader,
  SegmentedTabs,
  StatusChip,
  telHref,
} from "@/components/ui";
import { AuthControl } from "@/components/AuthControl";
import { LanguageToggle } from "@/components/LanguageToggle";
import { AUTHOR_LABELS, COMMENT_MAX_LENGTH, communityStore, type AuthorLabel } from "@/lib/communityStore";
import { useLanguage } from "@/lib/languageStore";
import { getLegalRuleById, normalizeText } from "@/lib/sourceMatcher";
import type { CaseStudiesFile, CaseStudyCategory, LocalResourcesFile } from "@/types/analysis";
import { CASE_STUDY_CATEGORY_LABELS_PTBR, LEGAL_FOOTER_PTBR } from "@/types/analysis";

const CASES_FILE = caseStudiesData as CaseStudiesFile;
const RESOURCES = localResourcesData as LocalResourcesFile;

type FilterCategory = "all" | CaseStudyCategory;
type CommunityTab = "casos" | "duvidas" | "perus";

const FILTER_OPTIONS: readonly { id: FilterCategory; labelPt: string; labelEn: string }[] = [
  { id: "all", labelPt: "Todos", labelEn: "All" },
  { id: "moradia_energia", labelPt: CASE_STUDY_CATEGORY_LABELS_PTBR.moradia_energia, labelEn: "Housing & power" },
  { id: "contratos", labelPt: CASE_STUDY_CATEGORY_LABELS_PTBR.contratos, labelEn: "Contracts" },
  { id: "cartoes_credito", labelPt: CASE_STUDY_CATEGORY_LABELS_PTBR.cartoes_credito, labelEn: "Cards & credit" },
];

const CATEGORY_LABELS_EN: Record<CaseStudyCategory, string> = {
  moradia_energia: "Housing & power",
  contratos: "Contracts",
  cartoes_credito: "Cards & credit",
};

const LEGAL_FOOTER_EN =
  "Lê AÍ is informational and does not replace a lawyer, Public Defender, or Procon.";

export function CommunityView() {
  const { isEn } = useLanguage();
  const [tab, setTab] = useState<CommunityTab>("casos");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<FilterCategory>("all");
  const [openCaseId, setOpenCaseId] = useState<string | null>(null);
  const [openIssueId, setOpenIssueId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState("");
  const [authorLabel, setAuthorLabel] = useState<AuthorLabel>(AUTHOR_LABELS[0]);
  const [formError, setFormError] = useState<string | null>(null);

  const community = useSyncExternalStore(
    communityStore.subscribe,
    communityStore.getSnapshot,
    communityStore.getServerSnapshot,
  );

  const normalizedQuery = normalizeText(query);
  const filteredCases = CASES_FILE.caseStudies.filter((item) => {
    if (category !== "all" && item.category !== category) return false;
    if (!normalizedQuery) return true;
    const haystack = normalizeText(
      [item, localizeCaseStudy(item, true)]
        .flatMap((study) => [study.title, study.anonymizedPersona, study.situationPtBr, study.plainLessonPtBr, ...study.tags])
        .join(" "),
    );
    return haystack.includes(normalizedQuery);
  });

  const issues = community.issues.map((issue) => localizeCommunityIssue(issue, isEn));
  const officialChannels = localizeResourceGroup("officialChannels", RESOURCES.officialChannels, isEn);
  const communityChannels = localizeResourceGroup("communityChannels", RESOURCES.communityChannels, isEn);
  const totalComments = issues.reduce((sum, issue) => sum + issue.comments.length, 0);
  const openIssue = issues.find((issue) => issue.id === openIssueId) ?? null;

  const handleSubmitComment = (issueId: string, event: React.FormEvent) => {
    event.preventDefault();
    const res = communityStore.addComment(issueId, draftText, authorLabel);
    if (!res.ok) {
      setFormError(res.messagePtBr);
      return;
    }
    setFormError(null);
    setDraftText("");
  };

  return (
    <div className="flex flex-1 flex-col gap-5 pb-nav animate-fade-in">
      <ScreenHeader
        leading={<StatusChip tone="dark">Perus · São Paulo</StatusChip>}
        actions={
          <>
            <LanguageToggle />
            <AuthControl />
          </>
        }
        title={isEn ? "Community" : "Comunidade"}
        subtitle={
          isEn
            ? "Similar cases, neighbor questions, and where to get free help."
            : "Casos parecidos com o seu, dúvidas de vizinhos e onde pedir ajuda."
        }
      />

      <div className="sticky top-0 z-30 bg-graphite/90 px-5 py-2 backdrop-blur-md">
        <SegmentedTabs<CommunityTab>
          idPrefix="community"
          label={isEn ? "Community sections" : "Seções da comunidade"}
          value={tab}
          onChange={(next) => {
            setTab(next);
            setFormError(null);
          }}
          options={
            isEn
              ? [
                  { id: "casos", label: "Cases", badge: CASES_FILE.caseStudies.length },
                  { id: "duvidas", label: "Questions", badge: issues.length },
                  { id: "perus", label: "Where to go" },
                ]
              : [
                  { id: "casos", label: "Casos", badge: CASES_FILE.caseStudies.length },
                  { id: "duvidas", label: "Dúvidas", badge: issues.length },
                  { id: "perus", label: "Onde ir" },
                ]
          }
        />
      </div>

      <div
        id="community-panel"
        role="tabpanel"
        aria-labelledby={`community-tab-${tab}`}
        key={tab}
        className="space-y-4 px-5 animate-fade-in"
      >
        {tab === "casos" ? (
          <>
            <div className="relative">
              <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={isEn ? "Search: rent, card, power, fine..." : "Buscar: aluguel, cartão, luz, multa..."}
                aria-label={isEn ? "Search illustrative cases" : "Buscar casos ilustrativos"}
                className="h-13 w-full rounded-pill bg-paper pl-12 pr-4 text-ink shadow-card placeholder:text-ink-muted"
              />
            </div>

            <div className="-mx-5 flex gap-2 overflow-x-auto px-5 no-scrollbar">
              {FILTER_OPTIONS.map((opt) => {
                const active = category === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCategory(opt.id)}
                    aria-pressed={active}
                    className={`min-h-11 shrink-0 rounded-pill px-4 text-small font-medium transition-colors ${
                      active ? "bg-lime font-semibold text-ink" : "border border-white/25 text-fog hover:text-snow"
                    }`}
                  >
                    {isEn ? opt.labelEn : opt.labelPt}
                  </button>
                );
              })}
            </div>

            <p className="px-1 text-meta text-fog">
              {isEn ? ANONYMIZATION_NOTICE_EN : CASES_FILE.anonymizationNotice}
            </p>

            {filteredCases.length === 0 ? (
              <div className="card p-5 text-small text-ink">
                {isEn
                  ? `No cases found for “${query}”. Try another word or tap “All”.`
                  : `Nenhum caso encontrado para “${query}”. Tente outra palavra ou toque em “Todos”.`}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredCases.map((item) => {
                  const study = localizeCaseStudy(item, isEn);
                  const open = openCaseId === study.id;
                  const legislation = study.legislationIds
                    .map(getLegalRuleById)
                    .filter((item): item is NonNullable<typeof item> => Boolean(item));
                  const guidance = study.officialGuidanceIds
                    .map(getLegalRuleById)
                    .filter((item): item is NonNullable<typeof item> => Boolean(item));

                  return (
                    <article
                      key={study.id}
                      className={`overflow-hidden rounded-card text-ink shadow-card ${open ? "bg-paper" : "bg-card"}`}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenCaseId(open ? null : study.id)}
                        aria-expanded={open}
                        className="flex w-full flex-col gap-3 p-5 text-left"
                      >
                        <span className="flex w-full items-start justify-between gap-3">
                          <span className="min-w-0">
                            <span className="block font-semibold leading-snug">{study.title}</span>
                            <span className="mt-0.5 block text-meta text-ink-muted">{study.anonymizedPersona}</span>
                          </span>
                          <StatusChip tone="lime">
                            {isEn ? CATEGORY_LABELS_EN[study.category] : CASE_STUDY_CATEGORY_LABELS_PTBR[study.category]}
                          </StatusChip>
                        </span>
                        <span className="grid w-full grid-cols-3 gap-2 text-meta">
                          <span>
                            <span className="block text-ink-muted">{isEn ? "Laws" : "Leis"}</span>
                            <span className="block font-medium">{legislation.length}</span>
                          </span>
                          <span>
                            <span className="block text-ink-muted">{isEn ? "Official guides" : "Guias oficiais"}</span>
                            <span className="block font-medium">{guidance.length}</span>
                          </span>
                          <span>
                            <span className="block text-ink-muted">{isEn ? "Steps" : "Passos"}</span>
                            <span className="block font-medium">{study.nextSteps.length}</span>
                          </span>
                        </span>
                        <span className="flex w-full items-center justify-between border-t border-line-dark pt-3 text-small font-medium text-ink-muted">
                          {open ? (isEn ? "Close case" : "Fechar caso") : isEn ? "Read case" : "Ler o caso"}
                          <ChevronDown aria-hidden className={`size-5 transition-transform ${open ? "rotate-180" : ""}`} />
                        </span>
                      </button>

                      {open ? (
                        <div className="space-y-4 px-5 pb-5 text-small animate-fade-in">
                          <p className="text-ink-muted">{study.situationPtBr}</p>

                          <div className="rounded-[1.25rem] bg-panel p-4 text-snow">
                            <p className="inline-flex items-center gap-1.5 text-meta font-semibold uppercase tracking-wide text-lime">
                              <Lightbulb aria-hidden className="size-3.5" />
                              {isEn ? "In plain words" : "Em palavras simples"}
                            </p>
                            <p className="mt-1.5 text-fog">{study.plainLessonPtBr}</p>
                          </div>

                          {legislation.length > 0 || guidance.length > 0 ? (
                            <div className="space-y-2">
                              {legislation.length > 0 ? (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-meta font-medium text-ink-muted">
                                    {isEn ? "Legislation:" : "Legislação:"}
                                  </span>
                                  {legislation.map((rule) => (
                                    <ExternalLink
                                      key={rule.id}
                                      href={rule.officialUrl}
                                      className="min-h-9 rounded-pill bg-card px-3 text-meta text-ink"
                                    >
                                      {rule.citation}
                                    </ExternalLink>
                                  ))}
                                </div>
                              ) : null}
                              {guidance.length > 0 ? (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-meta font-medium text-ink-muted">
                                    {isEn ? "Official guidance:" : "Orientação Oficial:"}
                                  </span>
                                  {guidance.map((rule) => (
                                    <ExternalLink
                                      key={rule.id}
                                      href={rule.officialUrl}
                                      className="min-h-9 rounded-pill bg-card px-3 text-meta text-ink"
                                    >
                                      {rule.citation}
                                    </ExternalLink>
                                  ))}
                                </div>
                              ) : null}
                            </div>
                          ) : null}

                          {study.complaintsNotePtBr ? (
                            <p className="rounded-[1.125rem] bg-card p-3.5 text-ink-muted">{study.complaintsNotePtBr}</p>
                          ) : null}

                          {study.nextSteps.length > 0 ? (
                            <ol className="space-y-2.5">
                              {study.nextSteps.map((step, index) => (
                                <li key={step.title} className="flex gap-3">
                                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-panel text-meta font-semibold text-lime">
                                    {index + 1}
                                  </span>
                                  <span className="pt-0.5 text-ink-muted">
                                    <span className="font-medium text-ink">{step.title}: </span>
                                    {step.description}
                                  </span>
                                </li>
                              ))}
                            </ol>
                          ) : null}
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            )}
          </>
        ) : null}

        {tab === "duvidas" ? (
          openIssue ? (
            <div className="space-y-4">
              <button type="button" onClick={() => setOpenIssueId(null)} className="pill-btn">
                <ChevronRight aria-hidden className="size-4 rotate-180" />
                {isEn ? "All questions" : "Todas as dúvidas"}
              </button>

              <div className="card-paper space-y-1.5 p-5">
                <h2 className="text-lg font-semibold text-ink">{openIssue.title}</h2>
                <p className="text-small text-ink-muted">{openIssue.descriptionPtBr}</p>
              </div>

              <ListPanel id="comments-heading" title={isEn ? "Replies" : "Respostas"} counter={openIssue.comments.length}>
                <ul className="space-y-2">
                  {openIssue.comments.map((comment) => {
                    const voted = community.helpfulIds.has(comment.id);
                    return (
                      <li key={comment.id} className="space-y-2 rounded-[1.125rem] bg-panel-raised p-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-bubble text-meta font-semibold text-ink">
                            {comment.authorLabel.charAt(0)}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-small font-medium text-snow">{comment.authorLabel}</span>
                          {!comment.isSeed ? (
                            <span className="shrink-0 text-meta text-fog-dark">{isEn ? "On this device" : "Neste celular"}</span>
                          ) : null}
                        </div>
                        <p className="text-small text-fog">{comment.text}</p>
                        <button
                          type="button"
                          onClick={() => communityStore.toggleHelpful(comment.id)}
                          aria-pressed={voted}
                          className={`inline-flex min-h-10 items-center gap-1.5 rounded-pill px-3.5 text-meta font-medium transition-colors ${
                            voted ? "bg-lime text-ink" : "bg-panel text-fog hover:text-snow"
                          }`}
                        >
                          <ThumbsUp aria-hidden className="size-3.5" />
                          {isEn ? "Helpful" : "Útil"} · {comment.helpfulCount}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </ListPanel>

              <form onSubmit={(event) => handleSubmitComment(openIssue.id, event)} className="card space-y-3 p-4">
                <h3 className="font-medium text-ink">{isEn ? "Share a tip" : "Deixe uma dica"}</h3>
                <p className="text-meta text-ink-muted">
                  {isEn
                    ? "Do not post anyone's CPF, phone number, or full name. Saved only on this device (demo)."
                    : "Não publique CPF, telefone ou nome completo de ninguém. Fica salvo só neste celular (demonstração)."}
                </p>

                <div className="flex items-center gap-2">
                  <label htmlFor="author-label" className="shrink-0 text-small text-ink-muted">
                    {isEn ? "Post as" : "Aparecer como"}
                  </label>
                  <select
                    id="author-label"
                    value={authorLabel}
                    onChange={(event) => setAuthorLabel(event.target.value as AuthorLabel)}
                    className="min-h-11 min-w-0 flex-1 rounded-pill bg-paper px-3.5 text-ink"
                  >
                    {AUTHOR_LABELS.map((label) => (
                      <option key={label} value={label}>
                        {localizeAuthorLabel(label, isEn)}
                      </option>
                    ))}
                  </select>
                </div>

                <label htmlFor="comment-text" className="sr-only">
                  {isEn ? "Write a tip or experience" : "Escreva uma dica ou relato"}
                </label>
                <textarea
                  id="comment-text"
                  rows={3}
                  maxLength={COMMENT_MAX_LENGTH}
                  value={draftText}
                  onChange={(event) => {
                    setDraftText(event.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder={isEn ? "Write a helpful tip for neighbors..." : "Escreva uma dica útil para vizinhos de Perus..."}
                  className="w-full rounded-[1.25rem] bg-paper p-3.5 text-ink placeholder:text-ink-muted"
                />
                <div className="flex items-center justify-between gap-3">
                  <span className="text-meta text-ink-muted tabular-nums">
                    {draftText.length}/{COMMENT_MAX_LENGTH}
                  </span>
                  <button type="submit" className="btn-primary min-h-12 px-5">
                    <Send aria-hidden className="size-4" />
                    {isEn ? "Post" : "Publicar"}
                  </button>
                </div>
                {formError ? (
                  <p role="alert" className="text-small font-medium text-risk-high-ink">
                    {formError}
                  </p>
                ) : null}
              </form>
            </div>
          ) : (
            <ListPanel id="issues-heading" title={isEn ? "Common questions" : "Dúvidas comuns"} counter={issues.length}>
              <p className="-mt-2 mb-2 text-meta text-fog-dark">
                {isEn
                  ? `${totalComments} neighbor replies · local demo mode`
                  : `${totalComments} respostas de vizinhos · modo demonstração local`}
              </p>
              <ul className="space-y-1">
                {issues.map((issue) => (
                  <li key={issue.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenIssueId(issue.id);
                        setFormError(null);
                      }}
                      className="flex w-full items-center gap-3 rounded-[1.125rem] py-2.5 text-left transition-colors hover:bg-panel-raised"
                    >
                      <IconCircle size="sm">
                        <MessageCircle aria-hidden className="size-4" />
                      </IconCircle>
                      <span className="min-w-0 flex-1">
                        <span className="block text-small font-medium leading-snug text-snow">{issue.title}</span>
                        <span className="block text-meta text-fog-dark">
                          {isEn ? CATEGORY_LABELS_EN[issue.category] : CASE_STUDY_CATEGORY_LABELS_PTBR[issue.category]} ·{" "}
                          {issue.comments.length} {isEn ? "reply(ies)" : "resposta(s)"}
                        </span>
                      </span>
                      <ChevronRight aria-hidden className="size-5 shrink-0 text-fog" />
                    </button>
                  </li>
                ))}
              </ul>
            </ListPanel>
          )
        ) : null}

        {tab === "perus" ? (
          <>
            <section aria-labelledby="official-heading" className="card-paper p-4">
              <div className="mb-3 flex items-center gap-3 px-1">
                <IconCircle tone="dark">
                  <MapPin aria-hidden className="size-5" />
                </IconCircle>
                <div>
                  <h2 id="official-heading" className="font-semibold text-ink">
                    {officialChannels.groupTitle}
                  </h2>
                  <p className="text-meta text-ink-muted">{officialChannels.groupNote}</p>
                </div>
              </div>
              <ul className="space-y-2">
                {officialChannels.items.map((item) => (
                  <li key={item.id} className="space-y-2 rounded-[1.25rem] bg-card p-4">
                    <p className="font-medium text-ink">{item.name}</p>
                    <p className="text-small text-ink-muted">{item.descriptionPtBr}</p>
                    {item.addressHint ? <p className="text-meta text-ink-muted">{item.addressHint}</p> : null}
                    <div className="flex flex-wrap gap-2 pt-0.5">
                      {item.phone ? (
                        <a
                          href={telHref(item.phone)}
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-pill bg-panel px-4 text-small font-medium text-lime"
                        >
                          <Phone aria-hidden className="size-4" />
                          {item.phone}
                        </a>
                      ) : null}
                      {item.url ? (
                        <ExternalLink href={item.url} className="min-h-11 rounded-pill bg-paper px-4 text-small font-medium text-ink">
                          {isEn ? "Official site" : "Site oficial"}
                        </ExternalLink>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="community-channels-heading" className="panel p-4">
              <div className="mb-3 flex items-center gap-3 px-1">
                <IconCircle>
                  <Users aria-hidden className="size-5" />
                </IconCircle>
                <div>
                  <h2 id="community-channels-heading" className="font-medium text-snow">
                    {communityChannels.groupTitle}
                  </h2>
                  <p className="text-meta text-fog-dark">{communityChannels.groupNote}</p>
                </div>
              </div>
              <ul className="space-y-2">
                {communityChannels.items.map((item) => (
                  <li key={item.id} className="space-y-2 rounded-[1.25rem] bg-panel-raised p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-medium text-snow">{item.name}</p>
                      <StatusChip tone="neutral" dot={false}>
                        {isEn ? "Not a legal body" : "Não é órgão jurídico"}
                      </StatusChip>
                    </div>
                    <p className="text-small text-fog">{item.descriptionPtBr}</p>
                    {item.url ? (
                      <ExternalLink href={item.url} className="min-h-11 text-small font-medium text-lime">
                        {isEn ? "Open community page" : "Abrir página comunitária"}
                      </ExternalLink>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          </>
        ) : null}
      </div>

      <LegalFooter>{isEn ? LEGAL_FOOTER_EN : LEGAL_FOOTER_PTBR}</LegalFooter>
    </div>
  );
}
