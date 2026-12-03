import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';

// Small building blocks for dense, dashboard-style panels: a stat tile, a tab bar, and a titled card.

export function StatTile({ label, value, sub, to, tone = 'default' }: { label: string; value: ReactNode; sub?: ReactNode; to?: string; tone?: 'default' | 'good' | 'warn' }) {
  const color = tone === 'good' ? 'text-emerald-300' : tone === 'warn' ? 'text-amber-300' : 'text-white';
  const body = (
    <>
      <div className="font-mono text-[9px] uppercase tracking-widest text-muted leading-none">{label}</div>
      <div className={`font-display text-xl leading-none mt-1.5 truncate ${color}`}>{value}</div>
      {sub !== undefined && <div className="font-mono text-[9px] uppercase tracking-wider text-muted mt-1 truncate">{sub}</div>}
    </>
  );
  const base = 'bg-ink/80 px-3 py-2.5 min-w-0 text-left';
  return to ? <Link to={to} className={`${base} hover:bg-maritime/15 transition-colors block`}>{body}</Link> : <div className={base}>{body}</div>;
}

// `stack` puts two tiles per row on a phone, for tiles whose labels would otherwise be cut off.
export function StatGrid({ children, cols = 4, stack = false }: { children: ReactNode; cols?: 2 | 3 | 4 | 5; stack?: boolean }) {
  const c = cols === 2 ? 'grid-cols-2' : cols === 3 ? 'grid-cols-3' : cols === 5 ? 'grid-cols-2 sm:grid-cols-5' : stack ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-4';
  return <div className={`grid ${c} gap-px bg-line border border-line`}>{children}</div>;
}

export function TabBar<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div role="tablist" className="flex bg-ink border-y border-line overflow-x-auto custom-scrollbar">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={`flex-1 whitespace-nowrap px-3 py-2.5 font-mono text-[10px] uppercase tracking-widest transition-colors border-b-2 ${
            value === t.id ? 'text-maritime border-maritime bg-maritime/10 font-bold' : 'text-muted border-transparent hover:text-white'
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Card({ title, icon, children, tone = 'default' }: { title: string; icon?: ReactNode; children: ReactNode; tone?: 'default' | 'amber' }) {
  const box = tone === 'amber' ? 'bg-amber-950/20 border-amber-500/40' : 'bg-surface/80 border-line';
  return (
    <section className={`border p-3.5 ${box}`}>
      <h3 className={`font-mono text-[11px] uppercase tracking-widest mb-2 flex items-center gap-2 ${tone === 'amber' ? 'text-amber-300' : 'text-white'}`}>
        <span className="text-maritime">{icon}</span>
        {title}
      </h3>
      {children}
    </section>
  );
}

// A titled section that folds to one line. The choice is remembered per `id`; until someone chooses, `defaultOpen` decides
// (usually "open on a wide screen, folded on a phone", to save scrolling).
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const STORE = 'dockline_folds';
const readFolds = (): Record<string, boolean> => { try { return JSON.parse(localStorage.getItem(STORE) || '{}'); } catch { return {}; } };
export const wideScreen = () => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches;

export function Collapsible({ id, title, summary, defaultOpen, children, className = '' }: {
  id: string; title: ReactNode; summary?: ReactNode; defaultOpen?: boolean; children: ReactNode; className?: string;
}) {
  const [open, setOpen] = useState<boolean>(() => {
    const saved = readFolds()[id];
    return typeof saved === 'boolean' ? saved : defaultOpen ?? true;
  });
  const toggle = () => {
    const next = !open;
    setOpen(next);
    try { localStorage.setItem(STORE, JSON.stringify({ ...readFolds(), [id]: next })); } catch { /* not remembered */ }
  };
  return (
    <section className={className}>
      <button
        type="button" onClick={toggle} aria-expanded={open} aria-controls={`fold-${id}`}
        className="w-full flex items-center justify-between gap-3 border border-line bg-surface/80 hover:bg-ink px-3 py-2 text-left transition-colors"
      >
        <span className="min-w-0 flex items-baseline gap-3">
          <span className="font-display text-lg uppercase text-maritime leading-none shrink-0">{title}</span>
          {!open && summary && <span className="font-mono text-[10px] uppercase tracking-widest text-muted truncate">{summary}</span>}
        </span>
        <ChevronDown className={`h-4 w-4 text-muted shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && <div id={`fold-${id}`} className="mt-2">{children}</div>}
    </section>
  );
}
