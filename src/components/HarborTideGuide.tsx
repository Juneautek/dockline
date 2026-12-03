import { useEffect, useState } from 'react';
import { Waves, ExternalLink } from 'lucide-react';
import type { Harbor } from '../data';
import { harborTideStations } from '../harborTideStations';

// Tide numbers come from NOAA CO-OPS published predictions for the tide station nearest the harbor (see
// scripts/harbor-tide-stations.ts). Nothing here is estimated by region: a harbor with no station nearby says so.

interface Extreme { t: number; v: number; type: 'H' | 'L'; label: string }
interface Summary {
  next: { H?: Extreme; L?: Extreme };
  highest: number;
  lowest: number;
  typicalSwing: number;
  biggestSwing: number;
}

const HOUR = 3600_000;
const DAYS = 7;
const cache = new Map<string, { at: number; extremes: Extreme[] }>();

const compact = (d: number) => new Date(d).toISOString().slice(0, 10).replace(/-/g, '');

async function ask(stationId: string, zone: 'gmt' | 'lst_ldt', signal: AbortSignal) {
  const now = Date.now();
  const url =
    'https://api.tidesandcurrents.noaa.gov/api/prod/datagetter' +
    `?product=predictions&application=Dockline&station=${stationId}` +
    `&begin_date=${compact(now - 24 * HOUR)}&end_date=${compact(now + (DAYS + 1) * 24 * HOUR)}` +
    `&datum=MLLW&time_zone=${zone}&units=english&interval=hilo&format=json`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`NOAA answered ${res.status}`);
  const body = await res.json();
  const rows: { t: string; v: string; type: string }[] = body.predictions ?? [];
  if (rows.length < 4) throw new Error('NOAA returned no predictions');
  return rows;
}

// The same predictions twice: once in UTC to work out what is next, once in the station's own clock to print.
async function loadExtremes(stationId: string, signal: AbortSignal): Promise<Extreme[]> {
  const hit = cache.get(stationId);
  if (hit && Date.now() - hit.at < 6 * HOUR) return hit.extremes;
  const [utc, local] = await Promise.all([ask(stationId, 'gmt', signal), ask(stationId, 'lst_ldt', signal)]);
  const extremes = utc
    .map((p, i): Extreme => ({
      t: Date.parse(p.t.replace(' ', 'T') + ':00Z'),
      v: parseFloat(p.v),
      type: p.type === 'H' ? 'H' : 'L',
      label: stationClock(local[i]?.t ?? ''),
    }))
    .filter((e) => Number.isFinite(e.t) && Number.isFinite(e.v))
    .sort((a, b) => a.t - b.t);
  cache.set(stationId, { at: Date.now(), extremes });
  return extremes;
}

// "2026-10-29 19:43" -> "Thu 7:43 PM"
function stationClock(t: string) {
  const m = t.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/);
  if (!m) return '';
  const day = new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString('en-US', { weekday: 'short' });
  const h = +m[4];
  return `${day} ${((h + 11) % 12) + 1}:${m[5]} ${h < 12 ? 'AM' : 'PM'}`;
}

function summarize(all: Extreme[], now: number): Summary | null {
  const week = all.filter((e) => e.t >= now - 12 * HOUR && e.t <= now + DAYS * 24 * HOUR);
  const ahead = all.filter((e) => e.t > now);
  const highs = week.filter((e) => e.type === 'H').map((e) => e.v);
  const lows = week.filter((e) => e.type === 'L').map((e) => e.v);
  if (!highs.length || !lows.length) return null;
  const swings: number[] = [];
  for (let i = 1; i < week.length; i++) swings.push(Math.abs(week[i].v - week[i - 1].v));
  return {
    next: { H: ahead.find((e) => e.type === 'H'), L: ahead.find((e) => e.type === 'L') },
    highest: Math.max(...highs),
    lowest: Math.min(...lows),
    typicalSwing: swings.reduce((a, b) => a + b, 0) / swings.length,
    biggestSwing: Math.max(...swings),
  };
}

const ft = (v: number) => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(1)} ft`;
const countdown = (ms: number) => {
  const m = Math.max(0, Math.round(ms / 60000));
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
};
const niceName = (n: string) => (n === n.toUpperCase() ? n.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : n);

function caution(biggest: number) {
  if (biggest >= 12) return 'Very large tides drive strong currents through channels, passes and over bars. Check NOAA current predictions and plan transits around slack water.';
  if (biggest >= 6) return 'Tidal currents can be strong in narrow passages and at inlets. Check NOAA current predictions before a bar or channel crossing.';
  return 'The tide moves little here, so wind and barometric pressure can change water levels as much as the tide does.';
}

export function useHarborTides(harbor: Harbor | null) {
  const station = harbor ? harborTideStations[harbor.id] : undefined;
  const [summary, setSummary] = useState<Summary | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');

  useEffect(() => {
    if (!station) return;
    const controller = new AbortController();
    setStatus('loading');
    setSummary(null);
    loadExtremes(station.id, controller.signal)
      .then((all) => {
        const s = summarize(all, Date.now());
        setSummary(s);
        setStatus(s ? 'ready' : 'failed');
      })
      .catch((e) => { if (e?.name !== 'AbortError') setStatus('failed'); });
    return () => controller.abort();
  }, [station?.id]);

  return { station, summary, status };
}

export type { Summary as TideSummary };

export default function HarborTideGuide({ harbor }: { harbor: Harbor }) {
  const { station, summary, status } = useHarborTides(harbor);

  const header = (
    <h3 className="text-sm font-mono text-white uppercase tracking-widest flex items-center gap-2 mb-3">
      <Waves className="h-4 w-4 text-maritime" /> Tides at this harbor
    </h3>
  );

  if (!station) {
    return (
      <div className="brutal-border p-4 bg-surface/80">
        {header}
        <p className="text-neutral-300 font-sans text-xs leading-relaxed">
          NOAA publishes no tide predictions for this harbor, which is not tidal. Water levels move with wind and barometric pressure, and rapid changes can reverse
          river-mouth currents. Check the <a href="https://www.weather.gov/marine" target="_blank" rel="noopener noreferrer" className="text-maritime underline underline-offset-2 hover:text-white">NOAA marine forecast</a>.
        </p>
      </div>
    );
  }

  const now = Date.now();
  return (
    <div className="brutal-border p-4 bg-surface/80">
      {header}
      <p className="text-[10px] font-mono uppercase tracking-widest text-muted mb-3">
        NOAA station {station.id} • {niceName(station.name)} • {station.distanceNm < 0.1 ? 'at the harbor' : `${station.distanceNm.toFixed(1)} nm away`}
      </p>

      {status === 'loading' && <div className="h-16 bg-white/5 animate-pulse" aria-label="Loading tide predictions" />}

      {status === 'failed' && (
        <p className="text-neutral-300 font-sans text-xs leading-relaxed">NOAA's tide predictions could not be loaded right now. Use the NOAA table below.</p>
      )}

      {status === 'ready' && summary && (
        <>
          <div className="grid grid-cols-2 gap-3 mb-3">
            {(['H', 'L'] as const).map((k) => {
              const e = summary.next[k];
              return (
                <div key={k} className="brutal-border p-2 bg-ink">
                  <div className="text-[10px] text-muted font-mono uppercase tracking-widest mb-1">Next {k === 'H' ? 'high' : 'low'}</div>
                  {e ? (
                    <>
                      <div className="text-lg font-display text-white">{e.label}</div>
                      <div className="text-[10px] font-mono text-maritime uppercase tracking-widest">{ft(e.v)} • in {countdown(e.t - now)}</div>
                    </>
                  ) : <div className="text-xs text-muted">No prediction</div>}
                </div>
              );
            })}
          </div>
          <p className="text-neutral-300 font-sans text-xs leading-relaxed mb-2">
            Over the next {DAYS} days NOAA predicts the water between {ft(summary.lowest)} and {ft(summary.highest)} (above or below mean lower low water). A typical
            high-to-low swing is {summary.typicalSwing.toFixed(1)} ft and the biggest is {summary.biggestSwing.toFixed(1)} ft.
          </p>
          <p className="text-neutral-300 font-sans text-xs leading-relaxed mb-3">{caution(summary.biggestSwing)}</p>
        </>
      )}

      <a
        href={`https://tidesandcurrents.noaa.gov/noaatidepredictions.html?id=${station.id}`}
        target="_blank"
        rel="noopener noreferrer"
        className="brutal-border bg-ink hover:bg-maritime text-neutral-300 hover:text-ink text-[10px] font-mono uppercase tracking-widest p-2 flex items-center justify-between transition-colors"
      >
        <span>Open NOAA's tide table</span>
        <ExternalLink className="h-3 w-3" />
      </a>
      <p className="text-[9px] font-mono uppercase tracking-widest text-muted mt-2 leading-relaxed">
        Predictions only. Wind, pressure and storm surge change real water levels. Not for navigation.
      </p>
    </div>
  );
}
