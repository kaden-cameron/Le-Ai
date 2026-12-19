"use client";

import { useLanguage } from "@/lib/languageStore";

/** Compact PT / EN language switcher pill for screen headers. */
export function LanguageToggle() {
  const { lang, setLang } = useLanguage();

  return (
    <div
      role="group"
      aria-label={lang === "en" ? "Language" : "Idioma"}
      className="inline-flex h-11 items-center rounded-pill bg-panel p-1 shadow-sm"
    >
      <button
        type="button"
        onClick={() => setLang("pt")}
        aria-pressed={lang === "pt"}
        aria-label="Português (Brasil)"
        className={`flex h-9 items-center rounded-pill px-2.5 text-meta font-semibold transition-colors ${
          lang === "pt" ? "bg-lime text-ink" : "text-fog hover:text-snow"
        }`}
      >
        PT
      </button>
      <button
        type="button"
        onClick={() => setLang("en")}
        aria-pressed={lang === "en"}
        aria-label="English"
        className={`flex h-9 items-center rounded-pill px-2.5 text-meta font-semibold transition-colors ${
          lang === "en" ? "bg-lime text-ink" : "text-fog hover:text-snow"
        }`}
      >
        EN
      </button>
    </div>
  );
}
