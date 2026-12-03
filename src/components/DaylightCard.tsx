import { Moon, Sun } from 'lucide-react';
import type { Harbor } from '../data';
import { localDay, moon, sunTimes } from '../lib/sun';

const label = 'font-mono text-[10px] uppercase tracking-widest';

// Daylight and moon for the harbor, worked out on this device (see src/lib/sun.ts). Times are the harbor's own clock.
export default function DaylightCard({ harbor, timeZone }: { harbor: Harbor; timeZone: string }) {
  const now = new Date();
  const day = localDay(now, timeZone);
  const sun = sunTimes(day, harbor.coordinates[0], harbor.coordinates[1]);
  const m = moon(now);
  const clock = (d: Date | null) => (d ? new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit' }).format(d) : '--');
  const dayOf = (d: Date) => new Intl.DateTimeFormat('en-US', { timeZone, month: 'short', day: 'numeric' }).format(d);
  const length = sun.dayLengthHours === null ? '--' : `${Math.floor(sun.dayLengthHours)} h ${Math.round((sun.dayLengthHours % 1) * 60)} min`;

  const tiles: [string, string][] = sun.polar
    ? [['Sun', sun.polar === 'day' ? 'Up all day' : 'Down all day'], ['Moon', `${m.phase}, ${Math.round(m.illumination * 100)}%`]]
    : [['First light', clock(sun.firstLight)], ['Sunrise', clock(sun.sunrise)], ['Sunset', clock(sun.sunset)], ['Last light', clock(sun.lastLight)]];

  return (
    <section className="border border-line bg-surface/80 p-3.5" aria-label="Daylight and moon">
      <h3 className={`${label} text-white mb-2 flex items-center gap-2`}><Sun className="h-4 w-4 text-maritime" /> Daylight and moon</h3>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-line border border-line text-center">
        {tiles.map(([k, v]) => <div key={k} className="bg-ink px-2 py-2"><div className={`${label} text-muted text-[9px]`}>{k}</div><div className="font-display text-xl text-white leading-none mt-1">{v}</div></div>)}
      </div>
      <p className="font-sans text-xs text-neutral-300 leading-relaxed mt-2.5 flex items-start gap-2">
        <Moon className="h-4 w-4 text-maritime shrink-0 mt-0.5" />
        <span>
          {m.phase}, about {Math.round(m.illumination * 100)}% lit. Next full moon about {dayOf(m.nextFull)}, new moon about {dayOf(m.nextNew)}.
          {sun.dayLengthHours !== null && !sun.polar && <> Daylight today: {length}.</>}
        </span>
      </p>
      <p className={`${label} text-muted text-[9px] mt-2 leading-relaxed`}>Calculated for {harbor.name} on this device, in the harbor's time ({timeZone.replace(/_/g, ' ')}). Sun to about a minute, moon to about half a day.</p>
    </section>
  );
}
