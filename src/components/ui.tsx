import type { ReactNode } from "react";
import { ArrowLeft, ExternalLink as ExternalLinkIcon } from "lucide-react";

/* Small shared building blocks that follow the reference design language. */

export function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="shrink-0">
      <rect width="64" height="64" rx="18" fill="#192E23" />
      <path d="M19 13h17l9 9v28a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3V16a3 3 0 0 1 3-3z" fill="#FFF5A6" />
      <path d="M36 13v9h9" fill="#F9FFCB" />
      <path d="M22 29h13M22 35h16M22 41h9" stroke="#3C4D35" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="44" cy="45" r="10" fill="#85DE77" />
      <path d="M39.6 45.2l3 3 5.6-6" fill="none" stroke="#142218" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-light tracking-tight ${className}`}>
      Lê <span className="font-semibold text-lime">AÍ</span>
    </span>
  );
}

interface ScreenHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  eyebrow?: ReactNode;
  onBack?: () => void;
  backLabel?: string;
  actions?: ReactNode;
  leading?: ReactNode;
}

/** Round back button + pill actions on one row, then a large light title (reference header). */
export function ScreenHeader({ title, subtitle, eyebrow, onBack, backLabel = "Voltar", actions, leading }: ScreenHeaderProps) {
  return (
    <header className="space-y-4 px-5 pt-[max(env(safe-area-inset-top),1.25rem)]">
      <div className={`flex min-h-12 items-center justify-between gap-3 ${!onBack && !leading && !actions ? "hidden" : ""}`}>
        {onBack ? (
          <button type="button" onClick={onBack} className="icon-btn" aria-label={backLabel}>
            <ArrowLeft aria-hidden className="size-5" />
          </button>
        ) : (
          (leading ?? <span />)
        )}
        {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
      </div>
      <div className="space-y-1">
        {eyebrow ? <p className="text-meta font-medium text-fog">{eyebrow}</p> : null}
        <h1 className="text-[2.375rem] font-light leading-[1.08] tracking-tight text-snow">{title}</h1>
        {subtitle ? <div className="text-body font-light text-fog">{subtitle}</div> : null}
      </div>
    </header>
  );
}

type ChipTone = "lime" | "coral" | "neutral" | "dark" | "green" | "amber" | "paper";

const CHIP_TONES: Record<ChipTone, { box: string; dot: string }> = {
  lime: { box: "bg-lime-soft text-ink", dot: "bg-lime-dot" },
  green: { box: "bg-risk-low-soft text-ink", dot: "bg-lime-dot" },
  amber: { box: "bg-risk-moderate-soft text-ink", dot: "bg-ink" },
  coral: { box: "bg-risk-high-soft text-risk-high-ink", dot: "bg-risk-high-ink" },
  neutral: { box: "bg-bubble text-ink", dot: "bg-ink-muted" },
  paper: { box: "bg-paper text-ink", dot: "bg-ink" },
  dark: { box: "bg-panel text-snow", dot: "bg-lime" },
};

/** Status pill with a leading dot ("• Invited" in the reference). */
export function StatusChip({ tone = "lime", children, dot = true }: { tone?: ChipTone; children: ReactNode; dot?: boolean }) {
  const t = CHIP_TONES[tone];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-pill px-3 py-1 text-meta font-medium ${t.box}`}>
      {dot ? <span aria-hidden className={`size-1.5 rounded-full ${t.dot}`} /> : null}
      {children}
    </span>
  );
}

export function SectionTitle({ children, aside, id }: { children: ReactNode; aside?: ReactNode; id?: string }) {
  return (
    <div className="flex items-end justify-between gap-3 px-1">
      <h2 id={id} className="text-[1.375rem] font-light tracking-tight text-snow">
        {children}
      </h2>
      {aside}
    </div>
  );
}

export type StatTone = "dark" | "lime" | "hatched" | "outline";

export interface StatItem {
  label: string;
  value: ReactNode;
  tone: StatTone;
  /** Relative width, like the proportional pills in the reference. */
  weight?: number;
  srLabel?: string;
}

const STAT_TONES: Record<StatTone, string> = {
  dark: "bg-panel text-snow",
  lime: "bg-lime text-ink font-semibold",
  hatched: "hatched border border-white/25 text-snow",
  outline: "border-[1.5px] border-snow/70 text-snow",
};

/** Row of labelled stat pills ("Interviews · Hired · Project time · Output" in the reference). */
export function StatStrip({ items, label }: { items: readonly StatItem[]; label: string }) {
  return (
    <dl aria-label={label} className="flex items-end gap-1.5 px-5">
      {items.map((item) => (
        <div key={item.label} className="min-w-0 space-y-1.5" style={{ flex: `${item.weight ?? 1} 1 0%` }}>
          <dt className="truncate px-1 text-meta font-light text-fog">{item.label}</dt>
          <dd
            className={`flex h-11 items-center truncate rounded-pill px-3.5 text-small ${STAT_TONES[item.tone]}`}
            aria-label={item.srLabel}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export interface SegmentOption<T extends string> {
  id: T;
  label: string;
  badge?: number;
}

/** Pill segmented control used for in-screen tabs. */
export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  label,
  idPrefix,
}: {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (next: T) => void;
  label: string;
  idPrefix: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 rounded-pill bg-panel p-1 shadow-card">
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            id={`${idPrefix}-tab-${opt.id}`}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={`${idPrefix}-panel`}
            onClick={() => onChange(opt.id)}
            className={`flex min-h-11 flex-auto items-center justify-center gap-1.5 whitespace-nowrap rounded-pill px-2.5 text-meta font-medium transition-colors ${
              active ? "bg-card text-ink font-semibold" : "text-fog hover:text-snow"
            }`}
          >
            {opt.label}
            {opt.badge !== undefined ? (
              <span
                className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 text-[0.75rem] font-semibold leading-5 ${
                  active ? "bg-panel text-lime" : "bg-panel-raised text-snow"
                }`}
              >
                {opt.badge}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/** Round icon "avatar" used at the start of list rows. */
export function IconCircle({ children, tone = "bubble", size = "md" }: { children: ReactNode; tone?: "bubble" | "lime" | "dark" | "paper"; size?: "sm" | "md" }) {
  const tones = {
    bubble: "bg-bubble text-ink",
    lime: "bg-lime text-ink",
    dark: "bg-panel text-lime",
    paper: "bg-paper text-ink",
  } as const;
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full ${size === "sm" ? "size-9" : "size-11"} ${tones[tone]}`}>
      {children}
    </span>
  );
}

/** Charcoal list panel with a big counter on the right ("Session History 2/8"). */
export function ListPanel({
  title,
  counter,
  children,
  id,
}: {
  title: ReactNode;
  counter?: ReactNode;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section aria-labelledby={id} className="panel p-5">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 id={id} className="text-lg font-light text-snow">
          {title}
        </h2>
        {counter !== undefined ? <span className="text-[1.75rem] font-light leading-none text-snow">{counter}</span> : null}
      </div>
      {children}
    </section>
  );
}

export function ExternalLink({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-1.5 ${className}`}
    >
      {children}
      <ExternalLinkIcon aria-hidden className="size-3.5 shrink-0" />
      <span className="sr-only"> (abre em nova aba)</span>
    </a>
  );
}

/** "0800 773 4340" → "tel:08007734340" */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export function LegalFooter({ children }: { children?: ReactNode }) {
  return (
    <footer className="mx-5 rounded-[1.5rem] border border-line px-4 py-4 text-center text-meta text-fog">
      {children}
    </footer>
  );
}
