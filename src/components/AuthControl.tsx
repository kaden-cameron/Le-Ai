"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { SignInButton, UserButton, useAuth } from "@clerk/nextjs";
import { KeyRound, LogIn, X } from "lucide-react";
import { useAuthAvailable } from "@/components/AuthAvailability";
import { ByokPanel } from "@/components/ByokPanel";
import { useLanguage } from "@/lib/languageStore";

/** Optional sign-in for screen headers. Renders nothing when Clerk is not configured. */
export function AuthControl() {
  return useAuthAvailable() ? <ClerkAuthControl /> : null;
}

function ClerkAuthControl() {
  const { isEn } = useLanguage();
  const { isLoaded, isSignedIn } = useAuth();
  const [keySheetOpen, setKeySheetOpen] = useState(false);

  if (!isLoaded) {
    return <span aria-hidden className="size-11 shrink-0 animate-pulse rounded-full bg-panel" />;
  }

  if (!isSignedIn) {
    return (
      <SignInButton mode="modal">
        <button type="button" className="icon-btn size-11 bg-panel text-snow hover:bg-panel-raised" aria-label={isEn ? "Sign in (optional)" : "Entrar (opcional)"}>
          <LogIn aria-hidden className="size-5" />
        </button>
      </SignInButton>
    );
  }

  return (
    <>
      <span className="flex size-11 shrink-0 items-center justify-center" data-testid="auth-user-button">
        <UserButton appearance={{ elements: { avatarBox: "size-10 ring-2 ring-lime" } }}>
          <UserButton.MenuItems>
            <UserButton.Action
              label={isEn ? "My Gemini key" : "Minha chave Gemini"}
              labelIcon={<KeyRound aria-hidden className="size-4" />}
              onClick={() => setKeySheetOpen(true)}
            />
          </UserButton.MenuItems>
        </UserButton>
      </span>
      {keySheetOpen ? <ByokSheet onClose={() => setKeySheetOpen(false)} /> : null}
    </>
  );
}

function ByokSheet({ onClose }: { onClose: () => void }) {
  const { isEn } = useLanguage();

  useEffect(() => {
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
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/70 animate-fade-in" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="byok-sheet-heading"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-[2rem] bg-graphite px-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] pt-4"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-3 flex justify-end">
          <button type="button" onClick={onClose} className="icon-btn size-11" aria-label={isEn ? "Close" : "Fechar"}>
            <X aria-hidden className="size-5" />
          </button>
        </div>
        <ByokPanel headingId="byok-sheet-heading" />
      </div>
    </div>,
    document.body,
  );
}
