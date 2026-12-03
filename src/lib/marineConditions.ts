import { useEffect, useState } from 'react';
import type { Harbor } from '../data';

// Current conditions at a harbor from Open-Meteo (air temperature, wind, and wave height where it publishes one).
// No reading means "unavailable", never a guess.

export interface MarineConditions {
  tempF: number;
  windKt: number;
  windFrom: string;
  seasFt: number | null;
  sky: string;
  timeZone: string; // the harbor's own, as Open-Meteo reports it
}

const SKY: Record<number, string> = {
  0: 'Clear skies', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Depositing rime fog',
  51: 'Light drizzle', 53: 'Moderate drizzle', 55: 'Dense drizzle', 61: 'Slight rain', 63: 'Moderate rain', 65: 'Heavy rain',
  71: 'Slight snow fall', 73: 'Moderate snow fall', 75: 'Heavy snow fall', 77: 'Snow grains',
  80: 'Slight rain showers', 81: 'Moderate rain showers', 82: 'Violent rain showers', 95: 'Thunderstorm',
};
const POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];

export const compass = (degrees: number) => POINTS[Math.floor(degrees / 22.5 + 0.5) % 16];

const cache = new Map<string, { at: number; data: MarineConditions }>(); // the header tiles and the Conditions tab share one request

export function useMarineConditions(harbor: Harbor | null) {
  const [data, setData] = useState<MarineConditions | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');

  useEffect(() => {
    if (!harbor) { setData(null); setStatus('loading'); return; }
    const hit = cache.get(harbor.id);
    if (hit && Date.now() - hit.at < 10 * 60_000) { setData(hit.data); setStatus('ready'); return; }
    let cancelled = false; // a slower answer for a previous harbor must not overwrite this one
    setStatus('loading');
    setData(null);
    const coords = `latitude=${harbor.coordinates[0]}&longitude=${harbor.coordinates[1]}`;
    Promise.all([
      fetch(`https://api.open-meteo.com/v1/forecast?${coords}&current=temperature_2m,wind_speed_10m,wind_direction_10m,weather_code&temperature_unit=fahrenheit&wind_speed_unit=kn&timezone=auto`),
      fetch(`https://marine-api.open-meteo.com/v1/marine?${coords}&current=wave_height&length_unit=imperial&timezone=auto`).catch(() => null),
    ])
      .then(async ([weather, marine]) => {
        if (!weather.ok) throw new Error('weather request failed');
        const wBody = await weather.json();
        const w = wBody.current;
        const m = marine && marine.ok ? await marine.json() : null;
        if (typeof w?.temperature_2m !== 'number' || typeof w?.wind_speed_10m !== 'number') throw new Error('no current conditions');
        const waves = m?.current?.wave_height;
        const now: MarineConditions = {
          tempF: Math.round(w.temperature_2m),
          windKt: Math.round(w.wind_speed_10m),
          windFrom: compass(w.wind_direction_10m),
          seasFt: typeof waves === 'number' ? waves : null,
          sky: SKY[w.weather_code] ?? 'Unknown conditions',
          timeZone: typeof wBody.timezone === 'string' ? wBody.timezone : Intl.DateTimeFormat().resolvedOptions().timeZone,
        };
        cache.set(harbor.id, { at: Date.now(), data: now });
        if (!cancelled) { setData(now); setStatus('ready'); }
      })
      .catch((e) => {
        console.error('Marine conditions unavailable:', e);
        if (!cancelled) setStatus('failed');
      });
    return () => { cancelled = true; };
  }, [harbor?.id]);

  return { data, status };
}
