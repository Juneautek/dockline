import { ExternalLink, ShieldAlert, Waves } from 'lucide-react';
import type { Harbor } from '../data';
import type { HarborMarine } from '../lib/harborMarine';
import { severityTone } from '../lib/harborMarine';

const label = 'font-mono text-[10px] uppercase tracking-widest';
const until = (iso: string | null) => (iso ? new Date(iso).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }) : null);
const dash = (v: number | null | undefined, unit = '') => (v === null || v === undefined ? '--' : `${v}${unit}`);
const age = (m: number) => (m < 90 ? `${m} min ago` : `${Math.round(m / 60)} h ago`);

// Alerts first (they are the part that can keep a boat at the dock), then what the nearest instruments are measuring.
export default function MarineWatch({ harbor, data, status }: { harbor: Harbor; data: HarborMarine | null; status: 'loading' | 'ready' | 'failed' }) {
  const nws = `https://marine.weather.gov/MapClick.php?lat=${harbor.coordinates[0]}&lon=${harbor.coordinates[1]}`;

  if (status === 'loading') return <div className="border border-line bg-surface/60 h-32 animate-pulse" aria-label="Loading alerts and buoy readings" />;
  if (status === 'failed' || !data) {
    return (
      <div className="border border-line bg-surface p-4">
        <h3 className={`${label} text-white mb-2`}>Alerts and buoys</h3>
        <p className="font-sans text-xs text-neutral-300 leading-relaxed">Live alerts and buoy readings could not be loaded. Check the <a href={nws} target="_blank" rel="noopener noreferrer" className="text-maritime underline underline-offset-2">NWS marine forecast</a> before you leave the dock.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section aria-label="Active weather alerts">
        <h3 className={`${label} text-white mb-2 flex items-center gap-2`}><ShieldAlert className="h-4 w-4 text-maritime" /> Weather alerts</h3>
        {!data.alertsOk ? (
          <p className="border border-line bg-surface p-3 font-sans text-xs text-neutral-300">Alerts are unavailable right now. Check the <a href={nws} target="_blank" rel="noopener noreferrer" className="text-maritime underline underline-offset-2">NWS marine forecast</a>.</p>
        ) : data.alerts.length === 0 ? (
          <p className="border border-emerald-400/30 bg-emerald-400/5 p-3 font-sans text-xs text-emerald-100 leading-relaxed">No active National Weather Service alerts at the harbor or in the waters within 6 nautical miles. That is not a forecast: read the marine forecast before you go.</p>
        ) : (
          <ul className="space-y-2">
            {data.alerts.map((a) => (
              <li key={a.id} className={`border p-3 ${severityTone(a.severity)}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-display text-xl uppercase leading-none">{a.event}</span>
                  {a.ends && <span className={label}>until {until(a.ends)}</span>}
                </div>
                <p className="font-sans text-xs leading-relaxed mt-1.5 text-neutral-200">{a.headline}</p>
                <p className={`${label} mt-1.5 text-neutral-400 normal-case tracking-normal`}>{a.area}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Nearby buoy and station readings">
        <h3 className={`${label} text-white mb-2 flex items-center gap-2`}><Waves className="h-4 w-4 text-maritime" /> Measured at nearby stations</h3>
        {!data.buoysOk ? (
          <p className="border border-line bg-surface p-3 font-sans text-xs text-neutral-300">Buoy readings are unavailable right now.</p>
        ) : data.buoys.length === 0 ? (
          <p className="border border-line bg-surface p-3 font-sans text-xs text-neutral-300 leading-relaxed">No buoy or coastal station within 90 nautical miles has reported wind or waves in the last six hours.</p>
        ) : (
          <div className="border border-line bg-surface divide-y divide-line">
            {data.buoys.map((b) => (
              <div key={b.id} className="p-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <a href={`https://www.ndbc.noaa.gov/station_page.php?station=${b.id}`} target="_blank" rel="noopener noreferrer" className="font-display text-lg uppercase text-white hover:text-maritime inline-flex items-center gap-1.5">
                    {b.name} <ExternalLink className="h-3 w-3 text-muted" />
                  </a>
                  <span className={`${label} text-muted`}>{b.id} • {b.distanceNm} nm {b.bearing} • {age(b.ageMinutes)}</span>
                </div>
                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-line border border-line mt-2 text-center">
                  {([
                    ['Wind', b.windKt === null ? '--' : `${b.windFrom ?? ''} ${b.windKt} kt${b.gustKt ? ` (g${b.gustKt})` : ''}`.trim()],
                    ['Waves', b.wavesFt === null ? '--' : `${b.wavesFt} ft${b.periodSec ? ` @${b.periodSec}s` : ''}`],
                    ['Air / water', `${dash(b.airF, '°')} / ${dash(b.waterF, '°')}`],
                    ['Pressure', dash(b.pressureHpa, ' hPa')],
                  ] as const).map(([k, v]) => (
                    <div key={k} className="bg-ink px-2 py-1.5"><dt className={`${label} text-muted text-[9px]`}>{k}</dt><dd className="font-mono text-xs text-white mt-0.5">{v}</dd></div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        )}
      </section>

      <p className={`${label} text-muted text-[9px] leading-relaxed`}>
        Alerts: National Weather Service, checked at the harbor and 6 nm around it. Readings: NOAA National Data Buoy Center. Checked {new Date(data.checkedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.
        {' '}<a href={nws} target="_blank" rel="noopener noreferrer" className="text-maritime underline underline-offset-2">Full NWS marine forecast</a>. Not for navigation.
      </p>
    </div>
  );
}
