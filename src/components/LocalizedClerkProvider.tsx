"use client";

import type { ReactNode } from "react";
import { ClerkProvider } from "@clerk/nextjs";
import { enUS, ptBR } from "@clerk/localizations";
import { useLanguage } from "@/lib/languageStore";

/** Clerk's sign-in modal and user menu follow the app's PT/EN toggle. */
export function LocalizedClerkProvider({ children }: { children: ReactNode }) {
  const { isEn } = useLanguage();
  return <ClerkProvider localization={isEn ? enUS : ptBR}>{children}</ClerkProvider>;
}
