import { useState, useEffect } from 'react';
import { Waves, Clock, ArrowUpRight, ArrowDownRight, Radio } from 'lucide-react';
import { playRadioClick, playSonarPing } from '../utils/audio';

// Tide times and heights come from NOAA CO-OPS published predictions (high/low water for a
// reference station near each harbor). Between those predicted extremes the current height is
// interpolated, the standard cosine approximation. Nothing here is modelled or invented.

interface HarborTide {
  name: string;
  state: string;
  stationId: string;
  stationName: string;
  timeZone: string;
}

const TIDE_HARBORS: HarborTide[] = [
  { name: 'Dutch Harbor', state: 'AK', stationId: '9462620', stationName: 'Unalaska', timeZone: 'America/Anchorage' },
  { name: 'Kodiak', state: 'AK', stationId: '9457261', stationName: 'Kodiak, Port of Kodiak', timeZone: 'America/Anchorage' },
  { name: 'Westport / Grays Harbor', state: 'WA', stationId: '9441102', stationName: 'Westport, Point Chehalis', timeZone: 'America/Los_Angeles' },
  { name: 'Newport (Yaquina Bay)', state: 'OR', stationId: '9435380', stationName: 'South Beach', timeZone: 'America/Los_Angeles' },
  { name: 'New Bedford', state: 'MA', stationId: '8447636', stationName: 'New Bedford Harbor', timeZone: 'America/New_York' },
  { name: 'Gloucester', state: 'MA', stationId: '8441841', stationName: 'Gloucester Harbor', timeZone: 'America/New_York' },
  { name: 'Portland', state: 'ME', stationId: '8418150', stationName: 'Portland', timeZone: 'America/New_York' },
  { name: 'Houma / Terrebonne', state: 'LA', stationId: '8762928', stationName: 'Cocodrie, Terrebonne Bay', timeZone: 'America/Chicago' },
  { name: 'Galveston Channel', state: 'TX', stationId: '8771450', stationName: 'Galveston Channel', timeZone: 'America/Chicago' },
];

interface Extreme {
  t: number;          // ms since epoch (UTC)
  v: number;          // feet above MLLW
  type: 'H' | 'L';
}

const HOUR = 3600_000;
const cache = new Map<string, { at: number; extremes: Extreme[] }>();

const yyyymmdd = (ms: number) => new Date(ms).toISOString().slice(0, 10).replace(/-/g, '');

async function loadExtremes(stationId: string, signal: AbortSignal): Promise<Extreme[]> {
  const now = Date.now();
  const cached = cache.get(stationId);
  // Reuse for 6 hours, as long as the data still reaches well past "now".
  if (cached && now - cached.at < 6 * HOUR && cached.extremes[cached.extremes.length - 1].t > now + 12 * HOUR) {
    return cached.extremes;
  }
  const url =
    'https://api.tidesandcurrents.noaa.gov/api/prod/datagetter' +
    `?product=predictions&application=Dockline&station=${stationId}` +
    `&begin_date=${yyyymmdd(now - 24 * HOUR)}&end_date=${yyyymmdd(now + 72 * HOUR)}` +
    '&datum=MLLW&time_zone=gmt&units=english&interval=hilo&format=json';
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`NOAA answered ${res.status}`);
  const body = await res.json();
  const extremes: Extreme[] = (body.predictions || [])
    .map((p: { t: string; v: string; type: string }) => ({
      t: Date.parse(p.t.replace(' ', 'T') + ':00Z'),
      v: parseFloat(p.v),
      type: p.type === 'H' ? 'H' : 'L',
    }))
    .filter((e: Extreme) => Number.isFinite(e.t) && Number.isFinite(e.v))
    .sort((a: Extreme, b: Extreme) => a.t - b.t);
  if (extremes.length < 4) throw new Error('NOAA returned no predictions');
  cache.set(stationId, { at: now, extremes });
  return extremes;
}

const fmtHeight = (v: number) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}`;

const fmtCountdown = (ms: number) => {
  const total = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${h}h ${m < 10 ? '0' : ''}${m}m`;
};

const fmtClock = (ms: number, timeZone: string) =>
  new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone, timeZoneName: 'short' });

export default function DynamicTideClock() {
  const [selectedHarbor, setSelectedHarbor] = useState<HarborTide>(TIDE_HARBORS[0]);
  const [extremes, setExtremes] = useState<Extreme[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setExtremes(null);
    setFailed(false);
    loadExtremes(selectedHarbor.stationId, controller.signal)
      .then(setExtremes)
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.error('Tide predictions unavailable:', err);
        setFailed(true);
      });
    return () => controller.abort();
  }, [selectedHarbor]);

  // Where "now" sits between the surrounding predicted high/low.
  let reading: {
    height: number; rising: boolean; elevation: number; low: number; high: number;
    state: string; nextHigh: Extreme | undefined; nextLow: Extreme | undefined;
  } | null = null;
  if (extremes) {
    const nextIdx = extremes.findIndex((e) => e.t > now);
    if (nextIdx > 0) {
      const prev = extremes[nextIdx - 1];
      const next = extremes[nextIdx];
      const frac = (now - prev.t) / (next.t - prev.t);
      const height = (prev.v + next.v) / 2 + ((prev.v - next.v) / 2) * Math.cos(Math.PI * frac);
      const rising = next.type === 'H';
      const nearby = extremes.filter((e) => Math.abs(e.t - now) <= 14 * HOUR);
      const low = Math.min(...nearby.map((e) => e.v));
      const high = Math.max(...nearby.map((e) => e.v));
      const minToExtreme = Math.min(now - prev.t, next.t - now) / 60000;
      const state = minToExtreme < 20
        ? (Math.abs(now - prev.t) < Math.abs(next.t - now) ? prev.type : next.type) === 'H' ? 'HIGH WATER (STAND)' : 'LOW WATER (STAND)'
        : rising ? 'FLOODING (RISING)' : 'EBBING (FALLING)';
      reading = {
        height, rising, low, high, state,
        elevation: high > low ? (2 * (height - low)) / (high - low) - 1 : 0,
        nextHigh: extremes.find((e) => e.t > now && e.type === 'H'),
        nextLow: extremes.find((e) => e.t > now && e.type === 'L'),
      };
    }
  }

  // Moon phase (astronomy, approximate to about a day): spring tides cluster around new and full moon.
  const synodicMonthDays = 29.530588;
  const knownNewMoon = Date.parse('2026-01-18T19:52:00Z');
  const moonAge = ((((now - knownNewMoon) / 86400000) % synodicMonthDays) + synodicMonthDays) % synodicMonthDays;
  const isSpringPeriod = moonAge < 3 || (moonAge > 12 && moonAge < 17) || moonAge > 26.5;
  const lunarCondition = isSpringPeriod ? 'SPRING TIDE PERIOD (STRONGER CURRENTS)' : 'NEAP TIDE PERIOD (WEAKER CURRENTS)';

  const station = `https://tidesandcurrents.noaa.gov/noaatidepredictions.html?id=${selectedHarbor.stationId}`;
  const elevation = reading?.elevation ?? 0;

  return (
    <div className="bg-ink brutal-border p-4 mb-4 relative overflow-hidden">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-line mb-3">
        <div>
          <div className="flex items-center gap-2 font-mono text-[10px] text-maritime uppercase tracking-widest font-bold mb-1">
            <Waves className="h-4 w-4 animate-pulse text-maritime" />
            <span>HARBOR TIDE CLOCK</span>
          </div>
          <h3 className="text-2xl lg:text-3xl font-display uppercase text-white tracking-tight">
            {selectedHarbor.name}, {selectedHarbor.state}
          </h3>
          <p className="text-muted font-mono text-xs uppercase tracking-widest mt-1">
            {lunarCondition}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="bg-surface brutal-border px-4 py-3 text-center">
            <span className="block font-mono text-[9px] uppercase tracking-widest text-muted">CURRENT WATER</span>
            <span className="font-display text-3xl text-maritime">
              {reading ? `${fmtHeight(reading.height)} FT` : '— FT'}
            </span>
          </div>

          <div className="bg-surface brutal-border px-4 py-3 text-center">
            <span className="block font-mono text-[9px] uppercase tracking-widest text-muted">FLOW TENDENCY</span>
            {reading ? (
              <span className={`font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1 mt-1 ${reading.rising ? 'text-teal-300' : 'text-amber-400'}`}>
                {reading.rising ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                {reading.state}
              </span>
            ) : (
              <span className="font-mono text-xs text-muted mt-1 block">—</span>
            )}
          </div>
        </div>
      </div>

      <div className="mb-6">
        <label className="block font-mono text-[9px] uppercase tracking-widest text-muted mb-2">
          SELECT FLEET MOORAGE PORT:
        </label>
        <div className="flex flex-wrap gap-2">
          {TIDE_HARBORS.map((h) => {
            const isSelected = selectedHarbor.name === h.name;
            return (
              <button
                key={h.name}
                onClick={() => {
                  setSelectedHarbor(h);
                  playRadioClick();
                }}
                className={`px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest border transition-all ${
                  isSelected
                    ? 'bg-maritime text-ink border-maritime font-bold shadow-[0_0_12px_rgba(45,212,191,0.25)]'
                    : 'bg-surface text-neutral-300 border-line hover:text-white hover:border-muted'
                }`}
              >
                {h.name} ({h.state})
              </button>
            );
          })}
        </div>
      </div>

      {failed ? (
        <div className="brutal-border bg-surface/50 p-4 font-mono text-[10px] uppercase tracking-widest text-muted leading-relaxed">
          Tide predictions are unavailable right now.{' '}
          <a href={station} target="_blank" rel="noopener noreferrer" className="text-maritime underline underline-offset-2 hover:text-white">
            Open NOAA's tide table for this station
          </a>
        </div>
      ) : !reading ? (
        <div className="animate-pulse h-24 bg-surface/50 brutal-border" aria-label="Loading tide predictions" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-surface/50 brutal-border p-4">
          <div className="col-span-1 md:col-span-2 flex flex-col justify-between">
            <div className="flex justify-between items-center mb-2 font-mono text-[10px] uppercase tracking-widest text-neutral-400">
              <span>LOW ({fmtHeight(reading.low)} FT)</span>
              <span className="text-maritime font-bold">NOW: {fmtHeight(reading.height)} FT</span>
              <span>HIGH ({fmtHeight(reading.high)} FT)</span>
            </div>

            <div className="relative h-14 w-full bg-ink brutal-border overflow-hidden flex items-end">
              <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 400 60">
                <defs>
                  <linearGradient id="tideGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#020813" stopOpacity="0.8" />
                  </linearGradient>
                </defs>
                <path
                  d={`M 0,${30 - elevation * 20} Q 100,${30 - elevation * 26} 200,${30 - elevation * 20} T 400,${30 - elevation * 20} L 400,60 L 0,60 Z`}
                  fill="url(#tideGradient)"
                />
                <path
                  d={`M 0,${30 - elevation * 20} Q 100,${30 - elevation * 26} 200,${30 - elevation * 20} T 400,${30 - elevation * 20}`}
                  fill="none"
                  stroke="#2dd4bf"
                  strokeWidth="2"
                />
              </svg>
              <div
                className="absolute left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-maritime border border-white shadow-[0_0_10px_#2dd4bf] transition-all duration-1000"
                style={{ bottom: `${Math.max(8, Math.min(48, ((elevation + 1) / 2) * 44 + 6))}px` }}
                title={`Level: ${fmtHeight(reading.height)} ft`}
              />
            </div>
          </div>

          <div className="flex flex-col justify-around gap-2 pt-2 md:pt-0 border-t md:border-t-0 md:border-l border-line md:pl-4">
            {([
              ['NEXT HIGH:', reading.nextHigh, 'text-teal-400'],
              ['NEXT LOW:', reading.nextLow, 'text-amber-400'],
            ] as const).map(([label, ext, tone]) => (
              <div key={label} className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase text-muted tracking-widest flex items-center gap-1.5">
                  <Clock className={`h-3.5 w-3.5 ${tone}`} /> {label}
                </span>
                {ext ? (
                  <span className="font-mono text-xs font-bold text-white tracking-widest text-right">
                    +{fmtCountdown(ext.t - now)}
                    <span className="block text-[9px] font-normal text-muted">
                      {fmtClock(ext.t, selectedHarbor.timeZone)} · {fmtHeight(ext.v)} FT
                    </span>
                  </span>
                ) : (
                  <span className="font-mono text-xs text-muted">—</span>
                )}
              </div>
            ))}

            <button
              onClick={() => playSonarPing()}
              className="w-full mt-1 bg-surface hover:bg-ink border border-line hover:border-maritime text-maritime py-1.5 px-2 font-mono text-[9px] uppercase tracking-widest transition-colors flex items-center justify-center gap-1.5"
              title="Sound effect"
            >
              <Radio className="h-3 w-3" /> SONAR PING
            </button>
          </div>
        </div>
      )}

      <p className="mt-4 font-mono text-[9px] uppercase tracking-widest text-muted leading-relaxed">
        Source: NOAA CO-OPS tide predictions, station {selectedHarbor.stationId} ({selectedHarbor.stationName}).
        Heights in feet above MLLW; current height is interpolated between predicted highs and lows.
        Predictions do not include weather or storm surge. Not for navigation: confirm with official tables and local conditions.
      </p>
    </div>
  );
}
