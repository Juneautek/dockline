import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import L from 'leaflet';
import { Copy, Link2, LocateFixed, Ruler, Trash2, Undo2, X } from 'lucide-react';
import { Marker, Popup, useMap, useMapEvents } from './leaflet';
import { bearingDeg, compassPoint, distanceNm, formatHours, formatPosition, niceScaleNm } from '../lib/geo';
import { toast } from '../lib/toast';

// Tools that sit on the Docks Map: measure a route, find yourself, read coordinates, a scale in nautical miles, a link to this view.
// All of them live inside the MapContainer so they can reach the map.

async function copy(text: string, done = 'Copied.') {
  try { await navigator.clipboard.writeText(text); toast(done); }
  catch { toast('Could not copy. Select the text instead.', 'error'); }
}

// A panel floating over the map. Clicks, drags and scrolls on it must not reach the map underneath.
export function MapOverlay({ className = '', children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    L.DomEvent.disableClickPropagation(ref.current);
    L.DomEvent.disableScrollPropagation(ref.current);
  }, []);
  return <div ref={ref} className={`absolute z-[1000] ${className}`}>{children}</div>;
}

const toolButton = 'bg-ink/95 border border-line text-white hover:bg-white hover:text-ink transition-colors p-2.5 flex items-center justify-center';

// ------------------------------------------------------------------ cursor position (or the map centre on a touch screen)
export function CoordinateReadout() {
  const map = useMap();
  const [pos, setPos] = useState<L.LatLng>(() => map.getCenter());
  const [touch, setTouch] = useState(false);
  useMapEvents({
    mousemove: (e) => { setTouch(false); setPos((e as L.LeafletMouseEvent).latlng); },
    move: () => { if (touch) setPos(map.getCenter()); },
  });
  useEffect(() => {
    const el = map.getContainer();
    const onTouch = () => { setTouch(true); setPos(map.getCenter()); };
    el.addEventListener('touchstart', onTouch, { passive: true });
    return () => el.removeEventListener('touchstart', onTouch);
  }, [map]);
  const text = formatPosition(pos.lat, ((pos.lng + 540) % 360) - 180);
  return (
    <button type="button" onClick={() => copy(text, 'Position copied.')} title="Copy this position"
      className="bg-ink/90 border border-line px-2.5 py-1.5 font-mono text-[10px] tracking-widest text-neutral-200 hover:text-white text-left">
      {touch ? 'CENTER ' : ''}{text}
    </button>
  );
}

// ------------------------------------------------------------------ scale bar in nautical miles
export function ScaleBar() {
  const map = useMap();
  const [bar, setBar] = useState({ nm: 1, px: 60 });
  const update = () => {
    const size = map.getSize();
    const y = size.y - 20;
    const left = map.containerPointToLatLng([10, y]);
    const right = map.containerPointToLatLng([110, y]);
    const meters = left.distanceTo(right);       // what 100 px is worth here
    const nm = niceScaleNm(meters);
    setBar({ nm, px: Math.max(20, Math.round((nm * 1852 / meters) * 100)) });
  };
  useMapEvents({ zoomend: update, moveend: update, resize: update });
  useEffect(update, [map]);
  return (
    <div className="bg-ink/90 border border-line px-2 py-1 font-mono text-[9px] tracking-widest text-neutral-200" aria-label="Map scale">
      <div className="border-b border-x border-neutral-300 h-1.5" style={{ width: bar.px }} />
      <div className="mt-0.5">{bar.nm >= 1 ? bar.nm : bar.nm.toFixed(2)} NM</div>
    </div>
  );
}

// ------------------------------------------------------------------ measure a route
const numbered = (n: number) => L.divIcon({ className: 'measure-pin', html: `<span>${n}</span>`, iconSize: [22, 22], iconAnchor: [11, 11] });

export function MeasureTool({ active, onClose }: { active: boolean; onClose: () => void }) {
  const map = useMap();
  const [points, setPoints] = useState<L.LatLng[]>([]);
  const [speed, setSpeed] = useState(() => { try { return Number(localStorage.getItem('dockline_cruise_kt')) || 10; } catch { return 10; } });
  const layer = useRef<L.LayerGroup | null>(null);
  const line = useRef<L.Polyline | null>(null);
  const pointsRef = useRef(points);
  pointsRef.current = points;

  useEffect(() => {
    layer.current = L.layerGroup().addTo(map);
    return () => { layer.current?.remove(); layer.current = null; };
  }, [map]);

  useEffect(() => {
    map.getContainer().classList.toggle('leaflet-crosshair', active);
    return () => map.getContainer().classList.remove('leaflet-crosshair');
  }, [active, map]);

  useMapEvents({ click: (e) => { if (active) setPoints((p) => [...p, (e as L.LeafletMouseEvent).latlng]); } });

  // Redraw the route whenever the waypoints change. Dragging a waypoint moves the line as it goes.
  useEffect(() => {
    const group = layer.current;
    if (!group) return;
    group.clearLayers();
    if (!points.length) { line.current = null; return; }
    line.current = L.polyline(points, { color: '#f59e0b', weight: 3, dashArray: '8 6' }).addTo(group);
    points.forEach((p, i) => {
      const m = L.marker(p, { icon: numbered(i + 1), draggable: true }).addTo(group);
      m.on('drag', () => { const next = pointsRef.current.slice(); next[i] = m.getLatLng(); line.current?.setLatLngs(next); });
      m.on('dragend', () => { const next = pointsRef.current.slice(); next[i] = m.getLatLng(); setPoints(next); });
    });
  }, [points]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, onClose]);

  const legs = useMemo(() => points.slice(1).map((p, i) => ({
    nm: distanceNm(points[i].lat, points[i].lng, p.lat, p.lng),
    bearing: bearingDeg(points[i].lat, points[i].lng, p.lat, p.lng),
  })), [points]);
  const total = legs.reduce((n, l) => n + l.nm, 0);
  const changeSpeed = (v: number) => { setSpeed(v); try { localStorage.setItem('dockline_cruise_kt', String(v)); } catch { /* the setting just is not remembered */ } };

  if (!active && !points.length) return null;
  const summary = () => [
    `Route, ${points.length} waypoints, ${total.toFixed(1)} nm, ${formatHours(total / (speed || 1))} at ${speed} kt (straight lines, not a navigation plan)`,
    ...points.map((p, i) => `${i + 1}. ${formatPosition(p.lat, p.lng)}${i ? `   ${legs[i - 1].nm.toFixed(1)} nm at ${Math.round(legs[i - 1].bearing)}° T` : ''}`),
  ].join('\n');

  return (
    <MapOverlay className="left-3 top-3 w-[min(22rem,calc(100%-5.5rem))]">
      <div className="bg-ink/95 border border-amber-400/60 p-3 font-mono text-[10px] uppercase tracking-widest text-white" role="region" aria-label="Route measurement">
        <div className="flex items-center justify-between gap-2">
          <span className="text-amber-300 font-bold flex items-center gap-1.5"><Ruler className="h-3.5 w-3.5" /> Measure a route</span>
          <button type="button" onClick={() => { setPoints([]); onClose(); }} aria-label="Close and clear the route" className="text-muted hover:text-white"><X className="h-4 w-4" /></button>
        </div>
        {points.length === 0 ? (
          <p className="mt-2 text-neutral-300 normal-case tracking-normal font-sans text-xs leading-relaxed">Tap the map to place waypoints. Drag a waypoint to move it.</p>
        ) : (
          <>
            <div className="mt-2 flex items-baseline gap-3">
              <span className="font-display text-3xl text-white leading-none">{total.toFixed(1)}</span><span className="text-muted">nm total</span>
              <span className="ml-auto text-neutral-200">{formatHours(total / (speed || 1))}</span>
            </div>
            {legs.length > 0 && (
              <ol className="mt-2 max-h-28 overflow-y-auto space-y-0.5 text-neutral-300">
                {legs.map((l, i) => <li key={i} className="flex justify-between"><span>{i + 1} → {i + 2}</span><span>{l.nm.toFixed(1)} nm • {String(Math.round(l.bearing)).padStart(3, '0')}° T {compassPoint(l.bearing)}</span></li>)}
              </ol>
            )}
          </>
        )}
        <label className="mt-2 flex items-center gap-2 text-neutral-300">Speed
          <input type="number" min={1} max={40} step={0.5} value={speed} onChange={(e) => changeSpeed(Math.max(1, Math.min(40, Number(e.target.value) || 1)))}
            aria-label="Cruising speed in knots" className="w-16 bg-ink border border-line text-white px-1.5 py-1 font-mono text-xs" /> kt
        </label>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <button type="button" disabled={!points.length} onClick={() => setPoints((p) => p.slice(0, -1))} className="border border-line px-2 py-1 flex items-center gap-1 hover:bg-white hover:text-ink disabled:opacity-40"><Undo2 className="h-3 w-3" /> Undo</button>
          <button type="button" disabled={!points.length} onClick={() => setPoints([])} className="border border-line px-2 py-1 flex items-center gap-1 hover:bg-white hover:text-ink disabled:opacity-40"><Trash2 className="h-3 w-3" /> Clear</button>
          <button type="button" disabled={points.length < 2} onClick={() => copy(summary(), 'Route copied.')} className="border border-line px-2 py-1 flex items-center gap-1 hover:bg-white hover:text-ink disabled:opacity-40"><Copy className="h-3 w-3" /> Copy</button>
        </div>
        <p className="mt-2 normal-case tracking-normal font-sans text-[10px] text-muted leading-snug">Straight lines over the water or land. Not a navigation plan: it does not know about land, depths or closures.</p>
      </div>
    </MapOverlay>
  );
}

// ------------------------------------------------------------------ find me
export interface Fix { lat: number; lon: number; accuracyM: number }

export function LocateButton({ onFix }: { onFix: (fix: Fix) => void }) {
  const map = useMap();
  const layer = useRef<L.LayerGroup | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { layer.current = L.layerGroup().addTo(map); return () => { layer.current?.remove(); }; }, [map]);

  const locate = () => {
    if (!('geolocation' in navigator)) { toast('This browser cannot tell where you are.', 'error'); return; }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setBusy(false);
        const fix = { lat: p.coords.latitude, lon: p.coords.longitude, accuracyM: p.coords.accuracy };
        layer.current?.clearLayers();
        L.circle([fix.lat, fix.lon], { radius: fix.accuracyM, color: '#38bdf8', weight: 1, fillOpacity: 0.12 }).addTo(layer.current!);
        L.circleMarker([fix.lat, fix.lon], { radius: 7, color: '#ffffff', weight: 2, fillColor: '#0ea5e9', fillOpacity: 1 }).addTo(layer.current!).bindTooltip('You are here', { direction: 'top' });
        map.flyTo([fix.lat, fix.lon], Math.max(map.getZoom(), 9), { duration: 1.2 });
        onFix(fix);
      },
      (e) => { setBusy(false); toast(e.code === 1 ? 'Location is blocked for this site. Allow it in the browser settings to use this.' : 'Could not get your position. Try again with a clearer sky view.', 'error'); },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 30_000 }
    );
  };
  return <button type="button" onClick={locate} disabled={busy} title="Show where I am" aria-label="Show where I am" className={`${toolButton} disabled:opacity-60`}><LocateFixed className={`h-4 w-4 ${busy ? 'animate-pulse text-maritime' : ''}`} /></button>;
}

// ------------------------------------------------------------------ the buttons themselves
export function MapToolbox({ measuring, onToggleMeasure, onFix }: { measuring: boolean; onToggleMeasure: () => void; onFix: (fix: Fix) => void }) {
  return (
    <MapOverlay className="right-3 top-3 flex flex-col gap-1.5">
      <button type="button" onClick={onToggleMeasure} aria-pressed={measuring} title="Measure a route" aria-label="Measure a route" className={`${toolButton} ${measuring ? 'bg-amber-400 text-ink border-amber-300' : ''}`}><Ruler className="h-4 w-4" /></button>
      <LocateButton onFix={onFix} />
      <button type="button" onClick={() => copy(window.location.href, 'Link to this view copied.')} title="Copy a link to this view" aria-label="Copy a link to this view" className={toolButton}><Link2 className="h-4 w-4" /></button>
    </MapOverlay>
  );
}

export function ReadoutStack() {
  return (
    <MapOverlay className="left-3 bottom-20 md:bottom-8 flex flex-col items-start gap-1.5 pointer-events-none [&>*]:pointer-events-auto">
      <ScaleBar />
      <CoordinateReadout />
    </MapOverlay>
  );
}

// ------------------------------------------------------------------ keep the address bar in step with the view, so the link opens the same place
export function ViewSync() {
  const map = useMap();
  const timer = useRef<number | null>(null);
  useMapEvents({
    moveend: () => {
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        const c = map.getCenter();
        const url = new URL(window.location.href);
        url.searchParams.set('v', `${c.lat.toFixed(4)},${c.lng.toFixed(4)},${map.getZoom()}`);
        window.history.replaceState(window.history.state, '', url);
      }, 400);
    },
  });
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);
  return null;
}

// ------------------------------------------------------------------ a searched position
const pointIcon = L.divIcon({ className: 'point-pin', html: '<span></span>', iconSize: [20, 20], iconAnchor: [10, 10], popupAnchor: [0, -10] });
export function PointMarker({ point, popup }: { point: { lat: number; lon: number } | null; popup: ReactNode }) {
  if (!point) return null;
  return (
    <Marker key={`${point.lat},${point.lon}`} position={[point.lat, point.lon]} icon={pointIcon}>
      <Popup openOnMount>{popup}</Popup>
    </Marker>
  );
}
