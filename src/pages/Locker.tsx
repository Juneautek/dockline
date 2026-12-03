import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download, ExternalLink, Anchor } from 'lucide-react';
import { COAST_PILOT_INDEX, coastPilots } from '../coastPilots';
import { lockerContent } from '../lockerContent';
import { StatTile, StatGrid } from '../components/dashboard';
import type { LockerSource } from '../lockerContent';

type Tab = 'guide' | 'words' | 'pilots' | 'resources';
const TABS: { id: Tab; label: string }[] = [
  { id: 'guide', label: 'Greenhorn Guide' },
  { id: 'words', label: 'Words You\'ll Hear' },
  { id: 'pilots', label: 'Coast Pilots' },
  { id: 'resources', label: 'Training & Help' },
];

const link = 'text-maritime underline underline-offset-2 hover:text-white';

function Source({ source }: { source: LockerSource }) {
  return (
    <a href={source.url} target="_blank" rel="noopener noreferrer" className={`${link} inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-widest`}>
      Source: {source.label} <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
    </a>
  );
}

function Empty({ children }: { children: string }) {
  return <p className="bg-ink brutal-border border-dashed border-muted/50 p-8 text-center text-muted font-mono text-[10px] uppercase tracking-widest">{children}</p>;
}

export default function Locker() {
  const [params, setParams] = useSearchParams();
  const asked = params.get('tab') as Tab | null;
  const tab: Tab = TABS.some((t) => t.id === asked) ? (asked as Tab) : 'guide';
  const [query, setQuery] = useState('');
  const { modules, glossary, resources, checkedOn, gaps } = lockerContent;
  // The first section opens by default on a wide screen; on a phone it would push everything else far down the page.
  const openFirst = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches, []);

  const words = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...glossary]
      .sort((a, b) => a.term.localeCompare(b.term))
      .filter((g) => !q || g.term.toLowerCase().includes(q) || g.meaning.toLowerCase().includes(q));
  }, [glossary, query]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-12 py-6 sm:py-12 w-full">
      <div className="mb-4 sm:mb-6 pb-4 brutal-border-b">
        <div className="flex items-center gap-2 mb-2 font-mono text-xs text-maritime uppercase tracking-widest font-bold">
          <Anchor className="h-3.5 w-3.5" aria-hidden="true" /> FOR FIRST-TIMERS
        </div>
        <h1 className="text-4xl md:text-5xl font-display uppercase text-white tracking-tight leading-none">THE LOCKER</h1>
        <p className="text-neutral-300 font-sans text-sm sm:text-base leading-relaxed mt-2 max-w-2xl">
          Thinking about going fishing for a living, and never done it? Start here. Plain answers about the work, the dangers, how to find a boat, and how to start safely.
          Every point names the official page it came from.
        </p>
        <p className="mt-3 max-w-2xl border-l-2 border-amber-400/60 pl-3 text-amber-200/90 font-mono text-[10px] uppercase tracking-widest leading-relaxed">
          This is a guide, not legal or medical advice, and it is not a substitute for Coast Guard safety training. Rules change: check the agency page behind each point.
        </p>
      </div>

      <div className="mb-4">
        <StatGrid cols={4} stack>
          <StatTile label="Sections" value={modules.length} sub="in the guide" />
          <StatTile label="Points" value={modules.reduce((n, m) => n + m.items.length, 0)} sub="each with a source" />
          <StatTile label="Words" value={glossary.length} sub="you'll hear" />
          <StatTile label="Coast Pilots" value={coastPilots.length} sub="free NOAA volumes" />
        </StatGrid>
      </div>

      <div role="tablist" aria-label="The Locker sections" className="sticky top-16 z-20 -mx-4 px-4 sm:mx-0 sm:px-0 py-2 mb-4 flex gap-2 overflow-x-auto bg-[#020813]/95 backdrop-blur">
        {TABS.map((t) => (
          <button
            key={t.id} role="tab" type="button" aria-selected={tab === t.id} onClick={() => setParams(t.id === 'guide' ? {} : { tab: t.id })}
            className={`brutal-border shrink-0 whitespace-nowrap px-3 py-2.5 font-mono text-[11px] uppercase tracking-widest transition-colors ${tab === t.id ? 'bg-maritime text-ink font-bold' : 'bg-ink text-white hover:bg-white hover:text-ink'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'guide' && (
        modules.length === 0 ? <Empty>The guide is being written.</Empty> : (
          <div className="space-y-2">
            {modules.map((m, i) => (
              <details key={m.id} className="bg-ink brutal-border group" open={i === 0 && openFirst}>
                <summary className="cursor-pointer list-none p-4 flex items-start justify-between gap-4 hover:bg-surface/60 transition-colors">
                  <span>
                    <span className="block font-display text-xl sm:text-2xl uppercase text-white tracking-wide leading-tight">{m.title}</span>
                    <span className="block font-sans text-sm text-neutral-400 mt-1">{m.summary}</span>
                  </span>
                  <span aria-hidden="true" className="font-mono text-maritime text-xl shrink-0 group-open:rotate-45 transition-transform">+</span>
                </summary>
                <div className="px-4 pb-4 space-y-4">
                  {m.items.map((it, j) => (
                    <div key={j} className="border-t border-white/10 pt-3">
                      <h3 className="font-display text-lg uppercase text-white tracking-wide mb-1">{it.heading}</h3>
                      <p className="font-sans text-sm text-neutral-300 leading-relaxed mb-2">{it.body}</p>
                      <Source source={it.source} />
                    </div>
                  ))}
                </div>
              </details>
            ))}
            {checkedOn && <p className="font-mono text-[10px] uppercase tracking-widest text-muted">Sources read and checked {checkedOn}.</p>}
            {gaps.length > 0 && (
              <section aria-labelledby="gaps-title" className="bg-ink brutal-border border-dashed border-muted/50 p-5 sm:p-6">
                <h2 id="gaps-title" className="font-display text-xl uppercase text-white tracking-wide mb-2">NOT COVERED YET</h2>
                <p className="font-sans text-sm text-neutral-400 mb-3">We only print what an official page says. These topics have no good official source we could read, so they are left out instead of guessed at:</p>
                <ul className="list-disc pl-5 space-y-1.5 marker:text-maritime font-sans text-sm text-neutral-300">
                  {gaps.map((g) => <li key={g}>{g}</li>)}
                </ul>
              </section>
            )}
          </div>
        )
      )}

      {tab === 'words' && (
        glossary.length === 0 ? <Empty>The word list is being written.</Empty> : (
          <div>
            <label htmlFor="locker-search" className="sr-only">Search words</label>
            <input
              id="locker-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="SEARCH WORDS" autoComplete="off"
              className="w-full p-3 mb-3 bg-ink brutal-border text-white placeholder-muted font-mono text-xs tracking-widest outline-none focus:border-maritime transition-colors"
            />
            {words.length === 0 ? <Empty>No word matches.</Empty> : (
              <dl className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {words.map((g) => (
                  <div key={g.term} className="bg-ink brutal-border p-3">
                    <dt className="font-display text-lg uppercase text-white tracking-wide">{g.term}</dt>
                    <dd className="font-sans text-sm text-neutral-300 leading-relaxed mt-1">{g.meaning}</dd>
                    <dd className="mt-2"><Source source={g.source} /></dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        )
      )}

      {tab === 'pilots' && (
        <section aria-labelledby="pilots-title" className="space-y-6">
          <div>
            <h2 id="pilots-title" className="font-display text-3xl uppercase text-white tracking-wide mb-2">U.S. COAST PILOTS</h2>
            <p className="font-sans text-sm text-neutral-300 leading-relaxed max-w-2xl">
              The Coast Pilot is NOAA's book of sailing directions: channels, harbors, hazards, currents, regulations and local knowledge for US waters.
              It is free. These links go straight to NOAA's files, which NOAA updates every week, so you always get the current edition. Save a copy to your phone before you leave signal.
            </p>
          </div>
          <ul className="space-y-2">
            {coastPilots.map((p) => (
              <li key={p.volume} className="bg-ink brutal-border p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="font-mono text-[10px] uppercase tracking-widest text-maritime">COAST PILOT {p.volume}</div>
                  <div className="font-display text-xl uppercase text-white tracking-wide break-words">{p.title}</div>
                </div>
                <a
                  href={p.url} target="_blank" rel="noopener noreferrer"
                  aria-label={`Download Coast Pilot ${p.volume}, ${p.title}, PDF, about ${p.megabytes} megabytes`}
                  className="bg-maritime text-ink px-5 py-3 font-mono text-xs uppercase tracking-widest font-bold hover:bg-white transition-colors flex items-center gap-2 shrink-0"
                >
                  <Download className="h-4 w-4" aria-hidden="true" /> PDF • ~{p.megabytes} MB
                </a>
              </li>
            ))}
          </ul>
          <div className="font-sans text-xs text-neutral-400 leading-relaxed space-y-2 max-w-2xl">
            <p>
              NOAA warns that incomplete and inaccurate copies of the Coast Pilot are sold by other companies. Get it from NOAA.
              The files are large, and file sizes change a little each week. A Coast Pilot goes with current charts and the Notices to Mariners. It does not replace them, and this site is not a navigation aid.
            </p>
            <p>
              <a href={COAST_PILOT_INDEX} target="_blank" rel="noopener noreferrer" className={`${link} inline-flex items-center gap-1`}>
                NOAA Coast Pilot page (maps, weekly updates) <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </p>
          </div>
        </section>
      )}

      {tab === 'resources' && (
        resources.length === 0 ? <Empty>The list is being written.</Empty> : (
          <ul className="space-y-2">
            {resources.map((r) => (
              <li key={r.url} className="bg-ink brutal-border p-4 sm:p-5">
                <a href={r.url} target="_blank" rel="noopener noreferrer" className={`${link} font-display text-lg uppercase tracking-wide inline-flex items-center gap-2`}>
                  {r.name} <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
                <p className="font-sans text-sm text-neutral-300 leading-relaxed mt-1">{r.what}</p>
                {r.phone && <p className="font-mono text-xs text-white mt-2">Phone: {r.phone}</p>}
              </li>
            ))}
          </ul>
        )
      )}

      <p className="mt-6 pt-4 brutal-border-t font-mono text-[10px] uppercase tracking-widest text-muted leading-relaxed">
        Know something this guide gets wrong? <Link to="/contact?topic=bug" className={link}>Tell us</Link>, with the page that says otherwise.
      </p>
    </div>
  );
}
