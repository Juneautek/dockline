import { useEffect, useState } from 'react';
import { api } from './api';
import type { Harbor } from '../data';

export interface CurrentEvent { type: 'slack' | 'flood' | 'ebb'; at: string; speedKt: number }
export interface CurrentReading {
  station: { id: string; name: string; type: string; distanceNm: number; depthFt: number | null };
  floodDir: number | null; ebbDir: number | null;
  now: { speedKt: number; phase: 'flood' | 'ebb' | 'slack'; setDeg: number | null; at: string; estimated: boolean } | null;
  events: CurrentEvent[];
  strongestNext24h: { type: 'flood' | 'ebb'; at: string; speedKt: number } | null;
  nextSlack: string | null;
}
export interface HarborCurrents { harborId: string; checkedAt: string; hasStations: boolean; ok: boolean; stations: CurrentReading[] }

const cache = new Map<string, { at: number; data: HarborCurrents }>();

export function useHarborCurrents(harbor: Harbor | null) {
  const [data, setData] = useState<HarborCurrents | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  useEffect(() => {
    if (!harbor) { setData(null); setStatus('loading'); return; }
    const hit = cache.get(harbor.id);
    if (hit && Date.now() - hit.at < 10 * 60_000) { setData(hit.data); setStatus('ready'); return; }
    let cancelled = false;
    setStatus('loading'); setData(null);
    api.get<HarborCurrents>(`/api/harbors/${harbor.id}/currents`)
      .then((d) => { cache.set(harbor.id, { at: Date.now(), data: d }); if (!cancelled) { setData(d); setStatus('ready'); } })
      .catch(() => { if (!cancelled) setStatus('failed'); });
    return () => { cancelled = true; };
  }, [harbor?.id]);
  return { data, status };
}
