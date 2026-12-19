"use client";

import { SignInButton, UserButton, useAuth } from "@clerk/nextjs";
import { LogIn } from "lucide-react";

/** Optional Clerk authentication control: keeps the app usable without login while supporting sign-in. */
export function AuthControl() {
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded) {
    return <span className="pill-btn opacity-70" aria-hidden>Grátis · Perus</span>;
  }

  if (isSignedIn) {
    return (
      <div className="flex items-center gap-2">
        <span className="hidden rounded-pill bg-panel px-3 py-1.5 text-meta font-medium text-fog sm:inline-flex">
          Conta ativa
        </span>
        <UserButton
          appearance={{
            elements: {
              avatarBox: "size-11 ring-2 ring-lime",
            },
          }}
        />
      </div>
    );
  }

  return (
    <SignInButton mode="modal">
      <button type="button" className="pill-btn">
        <LogIn aria-hidden className="size-4" />
        Entrar
      </button>
    </SignInButton>
  );
}
