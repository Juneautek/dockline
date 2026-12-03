import { useEffect, useState } from 'react';
import { api } from './api';
import type { Harbor } from '../data';

// Active National Weather Service alerts and the latest readings from nearby NOAA buoys, from the server (server/marine.ts).

export interface MarineAlert { id: string; event: string; severity: 'Extreme' | 'Severe' | 'Moderate' | 'Minor' | 'Unknown'; headline: string; area: string; onset: string | null; ends: string | null; sender: string }
export interface BuoyReading {
  id: string; name: string; type: string; distanceNm: number; bearing: string; observedAt: string; ageMinutes: number;
  windKt: number | null; windFrom: string | null; gustKt: number | null; wavesFt: number | null; periodSec: number | null;
  pressureHpa: number | null; airF: number | null; waterF: number | null;
}
export interface HarborMarine { harborId: string; checkedAt: string; alerts: MarineAlert[]; alertsOk: boolean; buoys: BuoyReading[]; buoysOk: boolean }

const cache = new Map<string, { at: number; data: HarborMarine }>();
const FRESH_MS = 5 * 60_000;

export function useHarborMarine(harbor: Harbor | null) {
  const [data, setData] = useState<HarborMarine | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');

  useEffect(() => {
    if (!harbor) { setData(null); setStatus('loading'); return; }
    const hit = cache.get(harbor.id);
    if (hit && Date.now() - hit.at < FRESH_MS) { setData(hit.data); setStatus('ready'); return; }
    let cancelled = false;
    setStatus('loading');
    setData(null);
    api.get<HarborMarine>(`/api/harbors/${harbor.id}/marine`)
      .then((d) => { cache.set(harbor.id, { at: Date.now(), data: d }); if (!cancelled) { setData(d); setStatus('ready'); } })
      .catch(() => { if (!cancelled) setStatus('failed'); });
    return () => { cancelled = true; };
  }, [harbor?.id]);

  return { data, status };
}

// The measured reading to show as "wind" or "seas" for a harbor: a real observation close by beats the model, which is the fallback.
export function observedWind(d: HarborMarine | null) {
  const b = d?.buoys.find((x) => x.windKt !== null && x.distanceNm <= 15 && x.ageMinutes <= 120);
  return b ? { text: `${b.windFrom ?? ''} ${b.windKt}`.trim(), gust: b.gustKt, from: b.name, id: b.id } : null;
}
export function observedWaves(d: HarborMarine | null) {
  const b = d?.buoys.find((x) => x.wavesFt !== null && x.distanceNm <= 45 && x.ageMinutes <= 180);
  return b ? { ft: b.wavesFt as number, from: b.name, id: b.id } : null;
}

export const severityTone = (s: MarineAlert['severity']) =>
  s === 'Extreme' || s === 'Severe' ? 'border-red-500/70 bg-red-500/10 text-red-200' : s === 'Moderate' ? 'border-amber-400/70 bg-amber-400/10 text-amber-200' : 'border-yellow-300/50 bg-yellow-300/5 text-yellow-100';
