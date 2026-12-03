import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import L from 'leaflet';

// A small set of React wrappers over plain Leaflet (BSD-2). They cover what the Docks Map, the Home map and the vessel
// map use, with the same names and props as the react-leaflet components they replace, so the pages read the same.
// react-leaflet itself is under the Hippocratic License 2.1, which does not fit this project's MIT licence.

const MapContext = createContext<L.Map | null>(null);
const MarkerContext = createContext<L.Marker | null>(null);

export function useMap(): L.Map {
  const map = useContext(MapContext);
  if (!map) throw new Error('useMap must be used inside a MapContainer');
  return map;
}

// Listens for map events (moveend, zoomend ...) for as long as the component is mounted. Returns the map.
export function useMapEvents(handlers: L.LeafletEventHandlerFnMap): L.Map {
  const map = useMap();
  const latest = useRef(handlers);
  latest.current = handlers;
  useEffect(() => {
    const bound: L.LeafletEventHandlerFnMap = {};
    for (const name of Object.keys(latest.current)) (bound as any)[name] = (e: L.LeafletEvent) => (latest.current as any)[name]?.(e);
    map.on(bound);
    return () => { map.off(bound); };
  }, [map]);
  return map;
}

// The map is created once, from the first center and zoom. Move it afterwards with the map object (flyTo, setView).
export function MapContainer({ center, zoom, className, style, scrollWheelZoom = true, zoomControl = true, attributionControl = true, children }: {
  center: L.LatLngExpression;
  zoom: number;
  className?: string;
  style?: CSSProperties;
  scrollWheelZoom?: boolean;
  zoomControl?: boolean;
  attributionControl?: boolean;
  children?: ReactNode;
}) {
  const el = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<L.Map | null>(null);
  useEffect(() => {
    const m = L.map(el.current!, { center, zoom, scrollWheelZoom, zoomControl, attributionControl });
    setMap(m);
    return () => { m.remove(); setMap(null); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div ref={el} className={className} style={style}>
      {map && <MapContext.Provider value={map}>{children}</MapContext.Provider>}
    </div>
  );
}

type TileProps = { url: string; attribution?: string; maxZoom?: number; maxNativeZoom?: number; minZoom?: number; opacity?: number };

export function TileLayer({ url, ...options }: TileProps) {
  const map = useMap();
  const key = JSON.stringify(options);
  useEffect(() => {
    const layer = L.tileLayer(url, options).addTo(map);
    return () => { layer.remove(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, url, key]);
  return null;
}

export function WMSTileLayer({ url, ...options }: TileProps & { layers: string; format?: string; transparent?: boolean }) {
  const map = useMap();
  const key = JSON.stringify(options);
  useEffect(() => {
    const layer = L.tileLayer.wms(url, options).addTo(map);
    return () => { layer.remove(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, url, key]);
  return null;
}

export function Marker({ position, icon, eventHandlers, children }: {
  position: L.LatLngExpression;
  icon?: L.Icon | L.DivIcon;
  eventHandlers?: { click?: (e: L.LeafletMouseEvent) => void };
  children?: ReactNode;
}) {
  const map = useMap();
  const [marker, setMarker] = useState<L.Marker | null>(null);
  const handlers = useRef(eventHandlers);
  handlers.current = eventHandlers;
  const first = useRef({ position, icon });

  useEffect(() => {
    const m = L.marker(first.current.position, first.current.icon ? { icon: first.current.icon } : {});
    m.on('click', (e) => handlers.current?.click?.(e));
    m.addTo(map);
    setMarker(m);
    return () => { m.remove(); setMarker(null); };
  }, [map]);
  const at = JSON.stringify(position);
  useEffect(() => { marker?.setLatLng(position); }, [marker, at]);
  useEffect(() => { if (marker && icon) marker.setIcon(icon); }, [marker, icon]);

  return <MarkerContext.Provider value={marker}>{children}</MarkerContext.Provider>;
}

// A popup on the enclosing Marker. Its content is only built while the popup is open (the vessel map can have hundreds of
// markers), and Leaflet is told to re-measure once the content is there.
export function Popup({ children, className, openOnMount = false }: { children?: ReactNode; className?: string; openOnMount?: boolean }) {
  const marker = useContext(MarkerContext);
  const [el] = useState(() => document.createElement('div'));
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!marker) return;
    marker.bindPopup(el, className ? { className } : {});
    const onOpen = () => setOpen(true);
    const onClose = () => setOpen(false);
    marker.on('popupopen', onOpen);
    marker.on('popupclose', onClose);
    if (openOnMount) marker.openPopup(); // after the listeners, so the content is rendered when it opens
    return () => { marker.off('popupopen', onOpen); marker.off('popupclose', onClose); marker.unbindPopup(); };
  }, [marker, el, className]);

  useEffect(() => { if (open) marker?.getPopup()?.update(); }, [open, marker]);

  return open ? createPortal(children, el) : null;
}
