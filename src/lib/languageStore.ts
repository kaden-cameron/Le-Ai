"use client";

import { useEffect, useSyncExternalStore } from "react";

export type AppLanguage = "pt" | "en";

export const LANGUAGE_STORAGE_KEY = "leai:lang";

const listeners = new Set<() => void>();
let memoryLang: AppLanguage = "pt";

function notify(): void {
  listeners.forEach((listener) => listener());
}

function onStorage(event: StorageEvent): void {
  if (event.key === null || event.key === LANGUAGE_STORAGE_KEY) notify();
}

export function subscribeLanguage(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

export function getLanguage(): AppLanguage {
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === "en" || saved === "pt") return saved;
  } catch {
    /* blocked storage */
  }
  return memoryLang;
}

export function getServerLanguage(): AppLanguage {
  return "pt";
}

export function setLanguage(next: AppLanguage): void {
  memoryLang = next;
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
  } catch {
    /* ignore */
  }
  if (typeof document !== "undefined") {
    document.documentElement.lang = next === "en" ? "en" : "pt-BR";
  }
  notify();
}

export function useLanguage() {
  const lang = useSyncExternalStore(subscribeLanguage, getLanguage, getServerLanguage);

  useEffect(() => {
    document.documentElement.lang = lang === "en" ? "en" : "pt-BR";
  }, [lang]);

  return {
    lang,
    isEn: lang === "en",
    setLang: setLanguage,
    toggleLang: () => setLanguage(lang === "pt" ? "en" : "pt"),
  };
}
