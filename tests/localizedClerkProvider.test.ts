import { createElement, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { enUS, ptBR } from "@clerk/localizations";

const seen: unknown[] = [];
let isEn = false;

vi.mock("@clerk/nextjs", () => ({
  ClerkProvider: ({ localization, children }: { localization: unknown; children: ReactNode }) => {
    seen.push(localization);
    return children;
  },
}));
vi.mock("@/lib/languageStore", () => ({ useLanguage: () => ({ isEn, lang: isEn ? "en" : "pt" }) }));

describe("LocalizedClerkProvider", () => {
  it("gives Clerk's modal and user menu the app's language", async () => {
    const { LocalizedClerkProvider } = await import("@/components/LocalizedClerkProvider");
    renderToStaticMarkup(createElement(LocalizedClerkProvider, null, "x"));
    isEn = true;
    renderToStaticMarkup(createElement(LocalizedClerkProvider, null, "x"));
    expect(seen).toEqual([ptBR, enUS]);
  });
});
