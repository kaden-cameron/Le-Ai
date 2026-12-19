"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Search, Sparkles, X } from "lucide-react";
import { renderPaperSvg } from "@/data/demo_samples";
import {
  TEST_DOCUMENTS,
  TEST_DOCUMENT_CATEGORY_LABELS,
  type TestDocumentCategory,
} from "@/data/test_documents";
import { useLanguage } from "@/lib/languageStore";

const CATEGORY_LABELS_EN: Record<TestDocumentCategory, string> = {
  contratos: "Contracts",
  credito: "Credit & debt",
  energia_agua: "Power & water",
  aluguel: "Rent",
  servicos: "Telecom & services",
};
function normalizeText(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

type CategoryFilter = TestDocumentCategory | "todos";

const CATEGORY_FILTERS: readonly CategoryFilter[] = [
  "todos",
  ...(Object.keys(TEST_DOCUMENT_CATEGORY_LABELS) as TestDocumentCategory[]),
];

interface TestLibrarySheetProps {
  onClose: () => void;
  onSelect: (id: string) => void;
}

export default function TestLibrarySheet({ onClose, onSelect }: TestLibrarySheetProps) {
  const { isEn } = useLanguage();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("todos");
  const searchRef = useRef<HTMLInputElement>(null);
  const catLabel = (c: TestDocumentCategory) => (isEn ? CATEGORY_LABELS_EN[c] : TEST_DOCUMENT_CATEGORY_LABELS[c]);

  const previews = useMemo(
    () => new Map(TEST_DOCUMENTS.map((doc) => [doc.id, renderPaperSvg(doc.document)])),
    [],
  );

  const visible = useMemo(() => {
    const needle = normalizeText(query.trim());
    return TEST_DOCUMENTS.filter((doc) => {
      if (category !== "todos" && doc.category !== category) return false;
      if (!needle) return true;
      return normalizeText(`${doc.number} ${doc.title} ${doc.description}`).includes(needle);
    });
  }, [query, category]);

  useEffect(() => {
    searchRef.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[70] flex justify-center bg-ink/70 animate-fade-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="test-library-title"
        className="flex h-dvh w-full max-w-md flex-col bg-graphite"
      >
        <div className="space-y-4 px-5 pb-4 pt-[max(env(safe-area-inset-top),1.25rem)]">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-meta font-medium uppercase tracking-[0.14em] text-lime">
                {isEn ? "Test library" : "Biblioteca de testes"}
              </p>
              <h2 id="test-library-title" className="text-[1.75rem] font-light leading-tight tracking-tight text-snow">
                {isEn ? `${TEST_DOCUMENTS.length} fictional documents` : `${TEST_DOCUMENTS.length} documentos fictícios`}
              </h2>
            </div>
            <button type="button" onClick={onClose} className="icon-btn shrink-0" aria-label={isEn ? "Close test library" : "Fechar biblioteca de testes"}>
              <X aria-hidden className="size-5" />
            </button>
          </div>

          <p className="flex items-start gap-2.5 rounded-[1.125rem] bg-panel px-3.5 py-3 text-small text-fog">
            <Sparkles aria-hidden className="mt-0.5 size-4 shrink-0 text-lime" />
            <span>
              {isEn
                ? "Each document becomes an image and is read live by AI like a real photo. Nothing is pre-tested. Documents are in Portuguese, like real Brazilian paperwork. Limit: 10 analyses per minute."
                : "Cada documento vira uma imagem e é lido pela IA na hora, como uma foto real. Nenhum resultado fica pronto antes. Limite: 10 análises por minuto."}
            </span>
          </p>

          <label className="flex h-12 items-center gap-2.5 rounded-pill bg-paper px-4 text-ink focus-within:ring-2 focus-within:ring-lime">
            <Search aria-hidden className="size-5 shrink-0 text-ink-muted" />
            <span className="sr-only">{isEn ? "Search test document" : "Buscar documento de teste"}</span>
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={isEn ? "Search: card, rent, shutoff, #42…" : "Buscar: cartão, aluguel, corte, nº 42…"}
              className="min-w-0 flex-1 bg-transparent text-body outline-none focus-visible:shadow-none focus-visible:outline-none placeholder:text-ink-muted"
            />
          </label>

          <div role="group" aria-label={isEn ? "Filter by category" : "Filtrar por categoria"} className="-mx-5 flex gap-2 overflow-x-auto px-5 no-scrollbar">
            {CATEGORY_FILTERS.map((option) => {
              const active = option === category;
              const count =
                option === "todos" ? TEST_DOCUMENTS.length : TEST_DOCUMENTS.filter((d) => d.category === option).length;
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategory(option)}
                  className={`shrink-0 whitespace-nowrap rounded-pill px-3.5 py-2 text-meta font-medium transition-colors ${
                    active ? "bg-lime text-ink" : "border border-white/25 text-fog"
                  }`}
                >
                  {option === "todos" ? (isEn ? "All" : "Todos") : catLabel(option)} · {count}
                </button>
              );
            })}
          </div>
        </div>

        <ul aria-label={isEn ? "Test documents" : "Documentos de teste"} className="flex-1 space-y-2.5 overflow-y-auto px-5 pb-[max(env(safe-area-inset-bottom),1.5rem)]">
          {visible.length === 0 ? (
            <li className="rounded-[1.25rem] bg-panel px-4 py-6 text-center text-small text-fog">
              {isEn ? "No documents found." : "Nenhum documento encontrado."}
            </li>
          ) : (
            visible.map((doc) => (
              <li key={doc.id}>
                <button
                  type="button"
                  onClick={() => onSelect(doc.id)}
                  className="group flex w-full items-center gap-3 rounded-[1.25rem] bg-card p-2.5 pr-3.5 text-left shadow-card transition-transform active:scale-[0.99]"
                >
                  <span className="relative block h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-panel">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previews.get(doc.id)}
                      alt=""
                      loading="lazy"
                      className="absolute inset-x-1 top-1 w-[calc(100%-0.5rem)] rounded-t object-cover object-top"
                    />
                  </span>
                  <span className="min-w-0 flex-1 space-y-0.5">
                    <span className="flex items-center gap-2 text-meta text-ink-muted">
                      <span className="font-semibold text-ink">{isEn ? `#${doc.number}` : `Nº ${doc.number}`}</span>
                      <span aria-hidden>·</span>
                      <span className="truncate">{catLabel(doc.category)}</span>
                    </span>
                    <span className="block truncate font-semibold text-ink">{doc.title}</span>
                    <span className="line-clamp-1 block text-small text-ink-muted">{doc.description}</span>
                  </span>
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-panel text-lime transition-transform group-hover:translate-x-0.5">
                    <ArrowRight aria-hidden className="size-4" />
                    <span className="sr-only">{isEn ? "Analyze now" : "Analisar agora"}</span>
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>,
    document.body,
  );
}
