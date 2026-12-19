"use client";

import { ScanLine, ShieldCheck, Users } from "lucide-react";
import { useLanguage } from "@/lib/languageStore";

export type AppTab = "analisar" | "comunidade" | "privacidade";

const TABS: readonly { id: AppTab; labelPt: string; labelEn: string; icon: typeof ScanLine }[] = [
  { id: "analisar", labelPt: "Analisar", labelEn: "Analyze", icon: ScanLine },
  { id: "comunidade", labelPt: "Comunidade", labelEn: "Community", icon: Users },
  { id: "privacidade", labelPt: "Privacidade", labelEn: "Privacy", icon: ShieldCheck },
];

interface BottomNavProps {
  activeTab: AppTab;
  onSelect: (tab: AppTab) => void;
}

export function BottomNav({ activeTab, onSelect }: BottomNavProps) {
  const { isEn } = useLanguage();

  return (
    <nav
      aria-label={isEn ? "Main navigation" : "Navegação principal"}
      className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-md px-4 pb-[max(env(safe-area-inset-bottom),0.75rem)] pt-2"
    >
      <div className="flex items-stretch justify-between gap-1 rounded-[1.75rem] bg-panel/95 p-1.5 shadow-[0_18px_40px_-12px_rgb(20_22_27/0.75)] backdrop-blur">
        {TABS.map(({ id, labelPt, labelEn, icon: Icon }) => {
          const active = activeTab === id;
          const label = isEn ? labelEn : labelPt;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              aria-current={active ? "page" : undefined}
              className="group flex flex-1 flex-col items-center gap-1 rounded-[1.375rem] py-1.5 tap-target"
            >
              <span
                className={`flex h-8 w-14 items-center justify-center rounded-pill transition-colors ${
                  active ? "bg-lime text-ink" : "text-fog group-hover:bg-panel-raised group-hover:text-snow"
                }`}
              >
                <Icon aria-hidden className="size-5" strokeWidth={active ? 2.4 : 2} />
              </span>
              <span className={`text-meta leading-none ${active ? "font-semibold text-snow" : "text-fog"}`}>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
