import { ArrowUp, ExternalLink, Wind } from 'lucide-react';
import type { Harbor } from '../data';
import type { CurrentReading, HarborCurrents } from '../lib/harborCurrents';
import { compassPoint } from '../lib/geo';

const label = 'font-mono text-[10px] uppercase tracking-widest';

const strength = (kt: number) => (kt < 0.5 ? 'weak' : kt < 1.5 ? 'moderate' : kt < 3 ? 'strong' : 'very strong');
const tone = (kt: number) => (kt >= 3 ? 'text-red-300' : kt >= 1.5 ? 'text-amber-300' : 'text-white');

function clock(iso: string, timeZone: string, withDay = false) {
  return new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit', ...(withDay ? { weekday: 'short' } : {}) }).format(new Date(iso));
}
const sameDay = (a: string, b: string, tz: string) => new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date(a)) === new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date(b));

const EVENT_NAME = { slack: 'Slack water', flood: 'Strongest flood', ebb: 'Strongest ebb' } as const;

function Station({ r, timeZone }: { r: CurrentReading; timeZone: string }) {
  const n = r.now;
  return (
    <div className="p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <a href={`https://tidesandcurrents.noaa.gov/noaacurrents/predictions?id=${r.station.id}`} target="_blank" rel="noopener noreferrer" className="font-display text-lg uppercase text-white hover:text-maritime inline-flex items-center gap-1.5">
          {r.station.name} <ExternalLink className="h-3 w-3 text-muted" />
        </a>
        <span className={`${label} text-muted`}>{r.station.id} • {r.station.distanceNm < 0.1 ? 'at the harbor' : `${r.station.distanceNm} nm away`}{r.station.depthFt ? ` • ${r.station.depthFt} ft deep` : ''}</span>
      </div>

      {n && (
        <div className="mt-2 flex items-center gap-4 border border-line bg-ink p-3">
          <div className="relative h-12 w-12 shrink-0 rounded-full border border-line flex items-center justify-center" aria-hidden="true">
            {n.setDeg !== null ? <ArrowUp className="h-7 w-7 text-maritime" style={{ transform: `rotate(${n.setDeg}deg)` }} /> : <span className="h-2 w-2 rounded-full bg-neutral-400" />}
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className={`font-display text-4xl leading-none ${tone(n.speedKt)}`}>{n.phase === 'slack' ? 'SLACK' : `${n.speedKt} kt`}</span>
              <span className={`${label} text-neutral-300`}>{n.phase === 'slack' ? `${n.speedKt} kt, turning` : `${n.phase === 'flood' ? 'flooding' : 'ebbing'} • ${strength(n.speedKt)}`}</span>
            </div>
            <div className={`${label} text-muted mt-1 normal-case tracking-normal`}>
              {n.setDeg !== null ? `Setting toward ${String(Math.round(n.setDeg)).padStart(3, '0')}° true (${compassPoint(n.setDeg)}). ` : ''}
              {n.estimated ? 'Estimated between the predicted turning points.' : 'Predicted for right now.'}
            </div>
          </div>
        </div>
      )}

      <ol className="mt-2 divide-y divide-line border border-line">
        {r.events.slice(0, 6).map((e) => (
          <li key={e.at + e.type} className="flex items-center justify-between gap-3 px-3 py-1.5 bg-surface/60">
            <span className={`${label} text-neutral-200`}>
              {clock(e.at, timeZone)}{!sameDay(e.at, r.events[0].at, timeZone) ? ` ${new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short' }).format(new Date(e.at))}` : ''}
            </span>
            <span className={`${label} ${e.type === 'slack' ? 'text-muted' : tone(e.speedKt)}`}>
              {EVENT_NAME[e.type]}{e.type !== 'slack' ? ` ${e.speedKt} kt${r.floodDir !== null && e.type === 'flood' ? ` → ${compassPoint(r.floodDir)}` : r.ebbDir !== null && e.type === 'ebb' ? ` → ${compassPoint(r.ebbDir)}` : ''}` : ''}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

// Predicted tidal current at the nearest NOAA stations: what the water is doing now, and when it turns.
export default function CurrentsCard({ harbor, data, status, timeZone }: { harbor: Harbor; data: HarborCurrents | null; status: 'loading' | 'ready' | 'failed'; timeZone: string }) {
  const header = <h3 className={`${label} text-white mb-2 flex items-center gap-2`}><Wind className="h-4 w-4 text-maritime rotate-90" /> Tidal currents</h3>;
  const note = `https://tidesandcurrents.noaa.gov/noaacurrents/Regions`;

  if (status === 'loading') return <section><div className="h-28 border border-line bg-surface/60 animate-pulse" aria-label="Loading tidal currents" /></section>;
  if (status === 'failed' || !data || !data.ok) {
    return <section>{header}<p className="border border-line bg-surface p-3 font-sans text-xs text-neutral-300 leading-relaxed">Current predictions could not be loaded right now. See <a href={note} target="_blank" rel="noopener noreferrer" className="text-maritime underline underline-offset-2">NOAA tidal current predictions</a>.</p></section>;
  }
  if (!data.hasStations || data.stations.length === 0) {
    return (
      <section>{header}
        <p className="border border-line bg-surface p-3 font-sans text-xs text-neutral-300 leading-relaxed">
          NOAA publishes no tidal current predictions within 25 nautical miles of {harbor.name}. Currents here may still be strong in passes, over bars and around river mouths: ask the harbormaster, and see the <a href={note} target="_blank" rel="noopener noreferrer" className="text-maritime underline underline-offset-2">NOAA current stations map</a>.
        </p>
      </section>
    );
  }
  return (
    <section aria-label="Tidal currents">
      {header}
      <div className="border border-line bg-surface/80 divide-y divide-line">
        {data.stations.map((r) => <Station key={r.station.id} r={r} timeZone={timeZone} />)}
      </div>
      <p className={`${label} text-muted text-[9px] leading-relaxed mt-2`}>
        NOAA CO-OPS tidal current predictions, in this harbor's time. Predictions come from the tides only: wind, river flow, storms and opening
        sluices can change real currents a lot. A station {data.stations[0].station.distanceNm} nm away says only so much about the water you are in. Not for navigation.
      </p>
    </section>
  );
}
