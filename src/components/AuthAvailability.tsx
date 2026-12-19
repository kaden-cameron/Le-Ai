"use client";

import { createContext, useContext, type ReactNode } from "react";

/** Whether ClerkProvider is mounted. Clerk hooks may only run when this is true. */
const AuthAvailableContext = createContext(false);

export function AuthAvailableProvider({ children }: { children: ReactNode }) {
  return <AuthAvailableContext.Provider value>{children}</AuthAvailableContext.Provider>;
}

export function useAuthAvailable(): boolean {
  return useContext(AuthAvailableContext);
}
