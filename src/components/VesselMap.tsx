import { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, Marker, Popup, useMap, useMapEvents } from './leaflet';
import L from 'leaflet';
import { api } from '../lib/api';
import Basemap from './Basemap';

// Live fishing-vessel positions from the server's AIS relay (see server/ais.ts). Only boats that report themselves as
// fishing vessels are shown. Positions are whatever the boats broadcast, picked up by volunteer shore receivers.

interface Vessel { mmsi: string; name: string; lat: number; lon: number; sog: number | null; cog: number | null; heading: number | null; ageSeconds: number }
interface Feed {
  status: 'disabled' | 'connecting' | 'live' | 'error';
  message?: string;
  total: number;
  shown: number;
  vessels: Vessel[];
}

const iconCache = new Map<string, L.DivIcon>();
function vesselIcon(degrees: number | null, moving: boolean) {
  const bucket = degrees === null ? 0 : Math.round(degrees / 10) * 10 % 360;
  const key = `${moving ? bucket : 's'}`;
  let icon = iconCache.get(key);
  if (!icon) {
    icon = L.divIcon({
      className: moving ? 'vessel-pin' : 'vessel-pin vessel-pin-still',
      html: `<span style="transform:rotate(${bucket}deg)"></span>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8],
      popupAnchor: [0, -8],
    });
    iconCache.set(key, icon);
  }
  return icon;
}

const ago = (s: number) => (s < 90 ? `${s}s ago` : s < 5400 ? `${Math.round(s / 60)} min ago` : `${Math.round(s / 3600)} h ago`);

function Watcher({ onBounds }: { onBounds: (b: L.LatLngBounds) => void }) {
  const map = useMapEvents({ moveend: () => onBounds(map.getBounds()), zoomend: () => onBounds(map.getBounds()) });
  useEffect(() => { onBounds(map.getBounds()); }, [map]);
  return null;
}

function Recenter({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  const last = useRef(`${center}|${zoom}`);
  useEffect(() => {
    const key = `${center}|${zoom}`;
    if (last.current === key) return;
    last.current = key;
    const size = map.getSize();
    if (size.x && size.y) map.flyTo(center, zoom, { duration: 1 });
  }, [center[0], center[1], zoom]);
  return null;
}

export default function VesselMap({ center, zoom, placeName }: { center: [number, number]; zoom: number; placeName: string }) {
  const [bounds, setBounds] = useState<L.LatLngBounds | null>(null);
  const [feed, setFeed] = useState<Feed | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!bounds) return;
    let cancelled = false;
    const load = () => {
      const q = `south=${bounds.getSouth().toFixed(3)}&west=${bounds.getWest().toFixed(3)}&north=${bounds.getNorth().toFixed(3)}&east=${bounds.getEast().toFixed(3)}`;
      api.get<Feed>(`/api/ais?${q}`)
        .then((d) => { if (!cancelled) { setFeed(d); setFailed(false); } })
        .catch(() => { if (!cancelled) setFailed(true); });
    };
    load();
    const id = window.setInterval(load, 30_000);
    return () => { cancelled = true; window.clearInterval(id); };
  }, [bounds?.toBBoxString()]);

  const chip = useMemo(() => {
    if (failed && !feed) return { tone: 'text-amber-300', text: 'Vessel feed unavailable right now' };
    if (!feed) return { tone: 'text-muted', text: 'Loading vessels…' };
    if (feed.status === 'live') {
      const more = feed.total > feed.shown ? ` (showing the ${feed.shown} most recent)` : '';
      return { tone: 'text-emerald-300', text: `Live • ${feed.total} fishing ${feed.total === 1 ? 'vessel' : 'vessels'} in view${more}` };
    }
    if (feed.status === 'error') return { tone: 'text-amber-300', text: feed.message || 'Vessel feed error' };
    return { tone: 'text-muted', text: 'Connecting to the AIS feed…' };
  }, [feed, failed]);

  return (
    <div className="flex-1 relative">
      <MapContainer center={center} zoom={zoom} className="h-full w-full z-0 absolute inset-0" scrollWheelZoom zoomControl={false}>
        <Basemap variant="dark" />
        <Watcher onBounds={setBounds} />
        <Recenter center={center} zoom={zoom} />
        {(feed?.vessels ?? []).map((v) => {
          const direction = v.heading ?? v.cog;
          const moving = (v.sog ?? 0) >= 0.5 && direction !== null;
          return (
            <Marker key={v.mmsi} position={[v.lat, v.lon]} icon={vesselIcon(direction, moving)}>
              <Popup>
                <div className="font-mono text-gray-900 min-w-[190px]">
                  <div className="font-bold text-sm uppercase">{v.name || 'Unnamed vessel'}</div>
                  <div className="text-[10px] text-gray-600 mt-1 leading-relaxed">
                    MMSI {v.mmsi}<br />
                    {v.sog !== null ? `${v.sog.toFixed(1)} kt` : 'Speed unknown'}{v.cog !== null ? ` • course ${Math.round(v.cog)}°` : ''}<br />
                    Last heard {ago(v.ageSeconds)}
                  </div>
                  <a href={`https://www.marinetraffic.com/en/ais/details/ships/mmsi:${v.mmsi}`} target="_blank" rel="noopener noreferrer" className="block mt-2 text-[10px] uppercase tracking-widest text-blue-800 underline">
                    Open on MarineTraffic ↗
                  </a>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      <div className="absolute top-3 left-3 right-3 z-[1000] flex flex-wrap items-start justify-between gap-2 pointer-events-none">
        <div className="bg-ink/90 border border-line px-3 py-2 font-mono text-[10px] uppercase tracking-widest pointer-events-auto">
          <span className={chip.tone}>{chip.text}</span>
          <span className="block text-muted mt-0.5 normal-case tracking-normal">{placeName}</span>
        </div>
      </div>

      <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-md z-[1000] bg-ink/90 border border-line px-3 py-2 font-mono text-[9px] uppercase tracking-widest text-muted leading-relaxed pointer-events-none">
        <span className="text-cyan-300">▲</span> moving &nbsp; <span className="text-amber-300">●</span> stopped. Fishing vessels only (AIS type 30); a boat appears once it has reported its type.
        AIS shows only boats that transmit, near a receiver, and positions lag. Not for navigation.
      </div>
    </div>
  );
}
