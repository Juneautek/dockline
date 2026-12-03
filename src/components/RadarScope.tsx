import { useState } from 'react';
import { Radio,Anchor,Volume2 } from 'lucide-react';
import { harbors } from '../data';
import { playSonarPing,playRadioClick } from '../utils/audio';
import { Link } from 'react-router-dom';

interface RadarContact {
  id: string;
  name: string;
  bearingDeg: number;   // where the blip sits on the display (decorative)
  distancePct: number;  // 20 to 85% of the radius (decorative)
  catchText: string;
  vhf: string;
  link: string;
}

// A decorative harbor directory: every blip is a real harbor from the app's own data, and its details
// (main catch, working VHF channel) are that harbor's real entries. Positions are for layout only.
const PICKS: [id: string, bearingDeg: number, distancePct: number][] = [
  ['dutch-harbor-ak', 310, 65],
  ['kodiak-ak', 20, 45],
  ['westport-wa', 275, 35],
  ['new-bedford-ma', 120, 75],
  ['gloucester-ma', 85, 48],
  ['galveston-tx', 160, 60],
];

const RADAR_CONTACTS: RadarContact[] = PICKS.flatMap(([id, bearingDeg, distancePct]) => {
  const h = harbors.find((x) => x.id === id);
  return h
    ? [{
        id: h.id,
        name: `${h.name} (${h.state})`,
        bearingDeg,
        distancePct,
        catchText: h.primaryCatch.slice(0, 2).join(' & '),
        vhf: h.vhf ?? '16',
        link: `/map?harbor=${h.id}`,
      }]
    : [];
});

export default function TacticalRadarScope() {
  const [activeContact, setActiveContact] = useState<RadarContact | null>(RADAR_CONTACTS[0] ?? null);

  return (
    <div className="bg-ink/80 brutal-border p-6 relative overflow-hidden backdrop-blur-md">
      <div className="flex items-center justify-between pb-4 border-b border-line mb-6">
        <div className="flex items-center gap-2">
          <Radio className="h-4 w-4 text-maritime animate-pulse" />
          <span className="font-mono text-xs text-white uppercase tracking-widest font-bold">
            HARBOR RADAR // FLEET PORTS
          </span>
        </div>
        <span className="font-mono text-[9px] uppercase tracking-widest text-maritime border border-maritime/40 px-2 py-0.5">
          ILLUSTRATIVE DISPLAY • NOT LIVE
        </span>
      </div>

      <div className="flex flex-col lg:flex-row items-center gap-8">
        {/* Circular Radar Display */}
        <div className="relative w-64 h-64 sm:w-80 sm:h-80 shrink-0 rounded-full border-2 border-maritime/40 bg-[#020b18] overflow-hidden flex items-center justify-center shadow-[0_0_30px_rgba(45,212,191,0.15)]">
          {/* Concentric distance rings */}
          <div className="absolute inset-6 rounded-full border border-maritime/20" />
          <div className="absolute inset-14 rounded-full border border-maritime/20" />
          <div className="absolute inset-24 rounded-full border border-maritime/20" />
          <div className="absolute w-2 h-2 rounded-full bg-maritime" />

          {/* Crosshairs */}
          <div className="absolute inset-x-0 top-1/2 h-px bg-maritime/25 -translate-y-1/2" />
          <div className="absolute inset-y-0 left-1/2 w-px bg-maritime/25 -translate-x-1/2" />

          {/* Range Labels */}
          <span className="absolute top-2 left-1/2 -translate-x-1/2 font-mono text-[8px] text-maritime/60 tracking-wider">000°</span>
          <span className="absolute bottom-2 left-1/2 -translate-x-1/2 font-mono text-[8px] text-maritime/60 tracking-wider">180°</span>
          <span className="absolute right-2 top-1/2 -translate-y-1/2 font-mono text-[8px] text-maritime/60 tracking-wider">090°</span>
          <span className="absolute left-2 top-1/2 -translate-y-1/2 font-mono text-[8px] text-maritime/60 tracking-wider">270°</span>

          {/* Rotating Radar Sweep Needle with Phosphor Gradient */}
          <div className="absolute inset-0 pointer-events-none animate-[spin_4s_linear_infinite] origin-center">
            <div 
              className="w-1/2 h-1/2 absolute top-0 right-0 origin-bottom-left"
              style={{
                background: 'conic-gradient(from 0deg, rgba(45, 212, 191, 0.35) 0deg, rgba(45, 212, 191, 0) 55deg)',
              }}
            />
            <div className="w-1/2 h-px bg-maritime shadow-[0_0_8px_#2dd4bf] absolute top-1/2 left-1/2 origin-left -translate-y-1/2" />
          </div>

          {/* Radar Target Contacts */}
          {RADAR_CONTACTS.map((c) => {
            const rad = (c.bearingDeg - 90) * (Math.PI / 180);
            const radius = (c.distancePct / 100) * 120; // 0 to 120px from center
            const x = Math.cos(rad) * radius;
            const y = Math.sin(rad) * radius;

            const isSelected = activeContact?.id === c.id;

            return (
              <button
                key={c.id}
                onClick={() => {
                  setActiveContact(c);
                  playSonarPing();
                }}
                className="absolute z-20 group -translate-x-1/2 -translate-y-1/2 transition-transform hover:scale-125 focus:outline-none"
                style={{
                  left: `calc(50% + ${x}px)`,
                  top: `calc(50% + ${y}px)`,
                }}
                title={c.name}
              >
                <div className={`relative flex items-center justify-center w-4 h-4 rounded-full ${isSelected ? 'bg-white text-ink' : 'bg-amber-400 text-ink'}`}>
                  <Anchor className="w-2.5 h-2.5" />
                  <span className={`absolute -inset-1 rounded-full animate-ping opacity-60 ${isSelected ? 'bg-white' : 'bg-maritime'}`} />
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Contact Telemetry Panel */}
        <div className="flex-1 w-full flex flex-col justify-between">
          {activeContact ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <div>
                  <span className="font-mono text-[9px] uppercase tracking-widest text-maritime font-bold">
                    COMMERCIAL FISHING PORT
                  </span>
                  <h4 className="font-display text-2xl text-white uppercase mt-0.5">
                    {activeContact.name}
                  </h4>
                </div>
                <span className="px-2 py-1 bg-surface font-mono text-[9px] text-teal-300 border border-line uppercase tracking-widest">
                  VHF CH {activeContact.vhf}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                <div className="bg-surface/60 p-3 brutal-border">
                  <span className="block text-[9px] uppercase tracking-widest text-muted">MAIN CATCH</span>
                  <span className="text-white font-bold">{activeContact.catchText}</span>
                </div>
                <div className="bg-surface/60 p-3 brutal-border">
                  <span className="block text-[9px] uppercase tracking-widest text-muted">WORKING JOBS</span>
                  <Link to={`/jobs?harbor=${activeContact.id}`} className="text-maritime font-bold underline underline-offset-2 hover:text-white">
                    SEE POSITIONS HERE
                  </Link>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <Link
                  to={activeContact.link}
                  onClick={() => playRadioClick()}
                  className="flex-1 bg-maritime hover:bg-white text-ink py-2.5 px-4 font-mono text-xs uppercase tracking-widest font-bold transition-colors text-center"
                >
                  OPEN HARBOR ON THE MAP →
                </Link>
                <button
                  onClick={() => playSonarPing()}
                  className="bg-surface hover:bg-ink border border-line hover:border-maritime text-white p-2.5 transition-colors"
                  title="Ping Target"
                >
                  <Volume2 className="h-4 w-4 text-maritime" />
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-muted font-mono text-xs uppercase tracking-widest">
              SELECT A PORT ON THE RADAR
            </div>
          )}

          {/* Quick Targets Row */}
          <div className="mt-4 pt-4 border-t border-line flex flex-wrap gap-1.5">
            {RADAR_CONTACTS.map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  setActiveContact(c);
                  playSonarPing();
                }}
                className={`px-2 py-1 font-mono text-[9px] uppercase tracking-widest border transition-colors ${
                  activeContact?.id === c.id
                    ? 'bg-maritime text-ink border-maritime font-bold'
                    : 'bg-surface text-neutral-400 border-line hover:text-white'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
