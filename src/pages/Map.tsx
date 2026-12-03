import React,{ useState,useEffect,useMemo,useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MapContainer,TileLayer,WMSTileLayer,Marker,Popup,useMap } from '../components/leaflet';
import { motion,AnimatePresence } from 'framer-motion';
import {
  Search,Map as MapIcon,Radio,Anchor,Info,Ship,Navigation,Sparkles,
  ExternalLink,Wrench,Layers,Compass,History,Waves,Star,Maximize2,
  Minimize2,Volume2,VolumeX,
  ZoomIn,ZoomOut,RotateCcw,Crosshair
} from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { harbors,Harbor } from '../data';
import { getHarborHistory,HarborHistoryDetail } from '../harborHistories';
import { playSonarPing,playRadioClick } from '../utils/audio';
import Basemap from '../components/Basemap';
import { harborIcon, harborIconHome, harborIconSelected, harborIconWithJobs } from '../components/harborIcon';
import HarborTideGuide, { useHarborTides } from '../components/HarborTideGuide';
import { useMarineConditions } from '../lib/marineConditions';
import { StatTile, StatGrid, TabBar, Card } from '../components/dashboard';
import VesselMap from '../components/VesselMap';
import MarineWatch from '../components/MarineWatch';
import DaylightCard from '../components/DaylightCard';
import CurrentsCard from '../components/CurrentsCard';
import HarborServices from '../components/HarborServices';
import { useHarborCurrents } from '../lib/harborCurrents';
import { MapToolbox, MeasureTool, PointMarker, ReadoutStack, ViewSync } from '../components/MapTools';
import type { Fix } from '../components/MapTools';
import { compassPoint, formatPosition, nearestTo, parseCoordinates } from '../lib/geo';
import { useHarborMarine, observedWind, observedWaves, severityTone } from '../lib/harborMarine';
import { OFFSHORE_FISHING_GROUNDS, type FishingGround } from '../fishingGrounds';
import { api } from '../lib/api';
import { usePolling } from '../lib/hooks';
import { mapsSearchUrl } from '../lib/maps';

// Great Circle Navigation Math
function calculateDistanceNM(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(3440.065 * c);
}

function calculateBearing(lat1: number, lon1: number, lat2: number, lon2: number): { degrees: number, compass: string } {
  const toRad = (x: number) => (x * Math.PI) / 180;
  const toDeg = (x: number) => (x * 180) / Math.PI;
  const y = Math.sin(toRad(lon2 - lon1)) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lon2 - lon1));
  const brng = (toDeg(Math.atan2(y, x)) + 360) % 360;
  const compassPoints = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  const compass = compassPoints[Math.round(brng / 22.5) % 16];
  return { degrees: Math.round(brng), compass };
}

function InvalidateSizeOnMount() {
  const map = useMap();
  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 200);
    return () => clearTimeout(timer);
  }, [map]);
  return null;
}

// Keeps a map's zoom in step with a number held in React state (the +/- buttons).
function SyncZoom({ zoom }: { zoom: number }) {
  const map = useMap();
  useEffect(() => { if (map.getZoom() !== zoom) map.setZoom(zoom); }, [map, zoom]);
  return null;
}

// Fullscreen Aerial Reconnaissance Modal
function HarborReconModal({ harbor, onClose }: { harbor: Harbor, onClose: () => void }) {
  const [modalLayer, setModalLayer] = useState<'satellite' | 'nautical' | 'dark'>('satellite');
  const [currentZoom, setCurrentZoom] = useState(16);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[3000] bg-ink/95 backdrop-blur-md flex flex-col">
      {/* Modal Top Bar */}
      <div className="h-16 brutal-border-b bg-surface px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 bg-emerald-400 rounded-full animate-ping"></div>
          <div>
            <h2 className="text-xl font-display uppercase text-white tracking-wide flex items-center gap-2">
              {harbor.name}, {harbor.state} • AERIAL HARBOR RECONNAISSANCE
            </h2>
            <div className="text-[10px] font-mono text-maritime uppercase tracking-widest">
              LAT {harbor.coordinates[0].toFixed(5)}°N • LON {Math.abs(harbor.coordinates[1]).toFixed(5)}°W • DOCKSLIP SURVEY
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Layer Selector */}
          <div className="flex items-center brutal-border bg-ink p-1 gap-1">
            <button
              onClick={() => setModalLayer('satellite')}
              className={`px-3 py-1 font-mono text-[10px] uppercase tracking-widest transition-colors ${
                modalLayer === 'satellite' ? 'bg-maritime text-ink font-bold' : 'text-muted hover:text-white'
              }`}
            >
              ESRI Satellite
            </button>
            <button
              onClick={() => setModalLayer('nautical')}
              className={`px-3 py-1 font-mono text-[10px] uppercase tracking-widest transition-colors ${
                modalLayer === 'nautical' ? 'bg-maritime text-ink font-bold' : 'text-muted hover:text-white'
              }`}
            >
              NOAA Chart
            </button>
            <button
              onClick={() => setModalLayer('dark')}
              className={`px-3 py-1 font-mono text-[10px] uppercase tracking-widest transition-colors ${
                modalLayer === 'dark' ? 'bg-maritime text-ink font-bold' : 'text-muted hover:text-white'
              }`}
            >
              Dark Ocean
            </button>
          </div>

          <button
            onClick={onClose}
            className="brutal-border px-4 py-2 bg-ink hover:bg-white text-muted hover:text-ink font-mono text-xs uppercase tracking-widest transition-colors flex items-center gap-2"
            title="Press Escape to exit fullscreen reconnaissance"
          >
            <Minimize2 className="h-4 w-4" /> Close Recon <span className="text-[9px] border border-current px-1 py-0.5 opacity-70">ESC</span>
          </button>
        </div>
      </div>

      {/* Map Canvas */}
      <div className="flex-1 relative">
        <MapContainer
          key={`${harbor.id}-recon-${modalLayer}`}
          center={harbor.coordinates}
          zoom={currentZoom}
          className="h-full w-full z-0"
          scrollWheelZoom={true}
          zoomControl={false}
        >
          <InvalidateSizeOnMount />
          <SyncZoom zoom={currentZoom} />
          {modalLayer === 'satellite' && (
            <TileLayer
              attribution="Tiles &copy; Esri"
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              maxNativeZoom={18}
              maxZoom={19}
            />
          )}
          {modalLayer === 'nautical' && (
            <WMSTileLayer
              attribution="NOAA Chart Service"
              url="https://gis.charttools.noaa.gov/arcgis/rest/services/MCS/NOAAChartDisplay/MapServer/exts/MaritimeChartService/WMSServer"
              layers="0"
              format="image/png"
              transparent={true}
            />
          )}
          {modalLayer === 'dark' && (
            <Basemap variant="dark" />
          )}
          <Marker position={harbor.coordinates} icon={harborIcon} />
        </MapContainer>

        {/* Tactical Crosshair */}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <div className="w-24 h-24 border border-maritime/50 rounded-full flex items-center justify-center">
            <div className="w-12 h-12 border border-white/30 rounded-full flex items-center justify-center">
              <div className="w-2 h-2 bg-maritime rounded-full"></div>
            </div>
          </div>
          <div className="absolute w-40 h-[1px] bg-maritime/30"></div>
          <div className="absolute h-40 w-[1px] bg-maritime/30"></div>
        </div>

        {/* Floating Zoom & Controls */}
        <div className="absolute bottom-8 right-8 z-[1000] flex flex-col gap-2">
          <button
            onClick={() => setCurrentZoom(z => Math.min(z + 1, 19))}
            className="brutal-border p-3 bg-ink/90 text-white hover:bg-maritime hover:text-ink transition-colors shadow-xl"
            title="Zoom In"
          >
            <ZoomIn className="h-5 w-5" />
          </button>
          <button
            onClick={() => setCurrentZoom(z => Math.max(z - 1, 11))}
            className="brutal-border p-3 bg-ink/90 text-white hover:bg-maritime hover:text-ink transition-colors shadow-xl"
            title="Zoom Out"
          >
            <ZoomOut className="h-5 w-5" />
          </button>
          <button
            onClick={() => setCurrentZoom(16)}
            className="brutal-border p-3 bg-ink/90 text-white hover:bg-maritime hover:text-ink transition-colors shadow-xl"
            title="Reset to Berth"
          >
            <RotateCcw className="h-5 w-5" />
          </button>
        </div>

        {/* Telemetry Box */}
        <div className="absolute bottom-8 left-8 z-[1000] brutal-border bg-ink/90 backdrop-blur-md p-4 max-w-sm">
          <div className="text-[10px] font-mono text-muted uppercase tracking-widest mb-1">Target Coordinates</div>
          <div className="text-sm font-mono text-white tracking-widest font-bold mb-2">
            {harbor.coordinates[0].toFixed(5)}°N, {Math.abs(harbor.coordinates[1]).toFixed(5)}°W
          </div>
          <div className="text-xs text-neutral-300 font-sans leading-relaxed">
            High-resolution dockside reconnaissance allows skippers to examine breakwater geometries, fairway channels, and public hoist wharves before arrival.
          </div>
        </div>
      </div>
    </div>
  );
}

// Zero-API, High-Resolution Aerial Satellite & NOAA Chart Viewer
function HarborSatellitePreview({ harbor }: { harbor: Harbor }) {
  const [previewLayer, setPreviewLayer] = useState<'satellite' | 'nautical'>('satellite');
  const [miniZoom, setMiniZoom] = useState(14);
  const [showReconModal, setShowReconModal] = useState(false);

  return (
    <>
      <div className="w-full h-52 brutal-border bg-surface relative overflow-hidden group">
        <MapContainer
          key={`${harbor.id}-${previewLayer}-${miniZoom}`}
          center={harbor.coordinates}
          zoom={miniZoom}
          className="h-full w-full z-0"
          scrollWheelZoom={false}
          zoomControl={false}
          attributionControl={false}
        >
          <InvalidateSizeOnMount />
          {previewLayer === 'satellite' ? (
            <TileLayer
              attribution="Tiles &copy; Esri"
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              maxZoom={18}
            />
          ) : (
            <WMSTileLayer
              attribution="NOAA Maritime Chart Service"
              url="https://gis.charttools.noaa.gov/arcgis/rest/services/MCS/NOAAChartDisplay/MapServer/exts/MaritimeChartService/WMSServer"
              layers="0"
              format="image/png"
              transparent={true}
            />
          )}
          <Marker position={harbor.coordinates} icon={harborIcon} />
        </MapContainer>

        {/* Crosshair reticle overlay */}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <div className="w-12 h-12 border border-maritime/70 rounded-full flex items-center justify-center">
            <div className="w-2 h-2 bg-maritime rounded-full animate-ping"></div>
          </div>
        </div>

        {/* Harbor Coordinates Telemetry */}
        <div className="absolute top-2 left-2 bg-ink/90 backdrop-blur-md px-2.5 py-1 text-[9px] font-mono text-white tracking-widest border border-white/10 flex items-center gap-1.5 z-[400] pointer-events-none">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
          <span>LAT {harbor.coordinates[0].toFixed(4)}°N • LON {Math.abs(harbor.coordinates[1]).toFixed(4)}°W</span>
        </div>

        {/* Fullscreen Recon Button */}
        <button
          type="button"
          onClick={() => setShowReconModal(true)}
          className="absolute top-2 right-2 bg-ink/90 hover:bg-maritime text-white hover:text-ink px-2.5 py-1 text-[9px] font-mono uppercase tracking-widest border border-white/10 transition-colors z-[400] flex items-center gap-1.5"
          title="Open Fullscreen Recon"
        >
          <Maximize2 className="h-3 w-3" /> Full Recon
        </button>

        {/* Quick Zoom In/Out Controls */}
        <div className="absolute right-2 bottom-12 flex flex-col gap-1 z-[400]">
          <button
            onClick={() => setMiniZoom(z => Math.min(z + 1, 17))}
            className="w-7 h-7 bg-ink/90 hover:bg-white text-white hover:text-ink border border-white/10 flex items-center justify-center text-xs font-mono font-bold transition-colors"
            title="Zoom closer into slips"
          >
            +
          </button>
          <button
            onClick={() => setMiniZoom(z => Math.max(z - 1, 11))}
            className="w-7 h-7 bg-ink/90 hover:bg-white text-white hover:text-ink border border-white/10 flex items-center justify-center text-xs font-mono font-bold transition-colors"
            title="Zoom out"
          >
            -
          </button>
        </div>

        {/* Layer Toggle Switch */}
        <div className="absolute bottom-2 right-2 flex items-center gap-1 z-[400]">
          <button
            type="button"
            onClick={() => setPreviewLayer('satellite')}
            className={`px-2.5 py-1 text-[9px] font-mono uppercase tracking-widest transition-colors ${
              previewLayer === 'satellite'
                ? 'bg-maritime text-ink font-bold shadow'
                : 'bg-ink/90 text-muted hover:text-white border border-white/10 backdrop-blur-md'
            }`}
          >
            Aerial Satellite
          </button>
          <button
            type="button"
            onClick={() => setPreviewLayer('nautical')}
            className={`px-2.5 py-1 text-[9px] font-mono uppercase tracking-widest transition-colors ${
              previewLayer === 'nautical'
                ? 'bg-maritime text-ink font-bold shadow'
                : 'bg-ink/90 text-muted hover:text-white border border-white/10 backdrop-blur-md'
            }`}
          >
            NOAA Chart
          </button>
        </div>

        <div className="absolute bottom-2 left-2 bg-ink/90 backdrop-blur-md px-2 py-1 text-[8px] font-mono text-neutral-400 uppercase tracking-widest border border-white/10 pointer-events-none z-[400]">
          Dockside Aerial Survey
        </div>
      </div>

      {showReconModal && (
        <HarborReconModal harbor={harbor} onClose={() => setShowReconModal(false)} />
      )}
    </>
  );
}

// Marine Weather & Conditions Card
function MarineForecast({ harbor }: { harbor: Harbor }) {
  const { data, status } = useMarineConditions(harbor);

  if (status === 'loading') {
    return <div className="brutal-border p-4 bg-surface animate-pulse h-28" aria-label="Loading conditions" />;
  }

  if (status === 'failed' || !data) {
    return (
      <div className="brutal-border p-4 bg-surface">
        <h3 className="text-sm font-mono text-maritime uppercase tracking-widest mb-3 flex items-center gap-2">
          <Radio className="h-4 w-4" /> Marine Conditions & Weather
        </h3>
        <p className="text-neutral-300 font-sans text-xs leading-relaxed">
          Live conditions are unavailable right now. Check the{' '}
          <a href="https://www.weather.gov/marine" target="_blank" rel="noopener noreferrer" className="text-maritime underline underline-offset-2 hover:text-white">NOAA marine forecast</a>{' '}
          and monitor VHF weather before leaving the dock.
        </p>
      </div>
    );
  }

  return (
    <div className="brutal-border p-4 bg-surface">
      <h3 className="text-sm font-mono text-maritime uppercase tracking-widest mb-3 flex items-center gap-2">
        <Radio className="h-4 w-4" /> Live Marine Conditions & Weather
      </h3>
      <div className="grid grid-cols-3 gap-3 mb-3">
        {[['Air Temp', `${data.tempF}°F`], ['Wind', `${data.windFrom} ${data.windKt} kt`], ['Seas', data.seasFt === null ? 'N/A' : `${data.seasFt.toFixed(1)} ft`]].map(([label, value]) => (
          <div key={label} className="brutal-border p-2 text-center bg-ink">
            <div className="text-[10px] text-muted font-mono uppercase tracking-widest mb-1">{label}</div>
            <div className="text-xl font-display text-white">{value}</div>
          </div>
        ))}
      </div>
      <p className="text-neutral-300 font-sans text-xs leading-relaxed">
        Currently {data.sky.toLowerCase()} with air temp at {data.tempF}°F. Winds from the {data.windFrom} at {data.windKt} knots.{' '}
        {data.seasFt === null ? 'No wave data is published for this location.' : `Seas running at ${data.seasFt.toFixed(1)} ft.`} Source: Open-Meteo model data, not an observation.
      </p>
    </div>
  );
}

// A short summary built only from what this harbor's own record lists. Nothing is looked up or generated, and a harbor with no
// listed services says so (62 of the 73 have none yet).
function HarborIntelligence({ harbor }: { harbor: Harbor }) {
  const history = getHarborHistory(harbor.id);
  const f = harbor.facilities;
  const listed = [
    f?.fuel?.length ? 'fuel' : '',
    f?.ice?.length ? 'ice' : '',
    f?.repair?.length ? 'repair' : '',
    f?.haulOut?.length ? 'haul-out' : '',
  ].filter(Boolean);
  return (
    <div className="brutal-border p-4 bg-maritime/10 border-maritime/30">
      <h3 className="text-sm font-mono text-maritime uppercase tracking-widest mb-3 flex items-center gap-2">
        <Sparkles className="h-4 w-4" /> Harbor Brief
      </h3>
      <div className="text-neutral-300 font-sans leading-relaxed text-sm flex flex-col gap-2">
        <p>{harbor.name}, {harbor.state}. Catch listed for this port: {harbor.primaryCatch.join(', ')}.</p>
        <p>
          {listed.length ? `Services listed: ${listed.join(', ')}.` : 'No dock services are listed for this harbor yet.'}
          {harbor.processors?.length ? ` Buyers listed: ${harbor.processors.slice(0, 3).join(', ')}.` : ''}
        </p>
        <p>{harbor.vhf ? `Listed VHF channel: ${harbor.vhf}. Confirm it with the harbormaster. ` : ''}Monitor VHF 16 on approach.</p>
        <p className="text-neutral-400 text-xs"><strong className="text-neutral-200">Local note:</strong> {history.localLore}</p>
      </div>
    </div>
  );
}

// Nautical Distance & Steaming Time Navigator
function NauticalDistanceCalculator({ targetHarbor, homeport }: { targetHarbor: Harbor, homeport: Harbor | null }) {
  const referenceOptions = [
    ...(homeport ? [{ id: 'homeport', name: `★ My Homeport (${homeport.name})`, coords: homeport.coordinates }] : []),
    { id: 'dutch-harbor-ak', name: 'Dutch Harbor, AK', coords: [53.8967, -166.5399] as [number, number] },
    { id: 'seattle-wa', name: "Seattle (Fishermen's Terminal), WA", coords: [47.6062, -122.3321] as [number, number] },
    { id: 'newport-or', name: 'Newport, OR', coords: [44.6368, -124.0535] as [number, number] },
    { id: 'san-francisco-ca', name: 'San Francisco, CA', coords: [37.7749, -122.4194] as [number, number] },
    { id: 'honolulu-hi', name: 'Honolulu, HI', coords: [21.3069, -157.8583] as [number, number] },
    { id: 'galveston-tx', name: 'Galveston, TX', coords: [29.3013, -94.7977] as [number, number] },
    { id: 'empire-venice-la', name: 'Empire-Venice, LA', coords: [29.2741, -89.3534] as [number, number] },
    { id: 'new-bedford-ma', name: 'New Bedford, MA', coords: [41.6362, -70.9342] as [number, number] },
    { id: 'gloucester-ma', name: 'Gloucester, MA', coords: [42.6159, -70.6620] as [number, number] },
    { id: 'portland-me', name: 'Portland, ME', coords: [43.6591, -70.2568] as [number, number] }
  ];

  const [originId, setOriginId] = useState(referenceOptions[0].id);
  const [speedKnots, setSpeedKnots] = useState(10);

  const selectedOrigin = referenceOptions.find(o => o.id === originId) || referenceOptions[0];
  
  const distanceNM = calculateDistanceNM(
    selectedOrigin.coords[0], selectedOrigin.coords[1],
    targetHarbor.coordinates[0], targetHarbor.coordinates[1]
  );

  const bearing = calculateBearing(
    selectedOrigin.coords[0], selectedOrigin.coords[1],
    targetHarbor.coordinates[0], targetHarbor.coordinates[1]
  );

  const totalHours = Math.round(distanceNM / speedKnots);
  const days = Math.floor(totalHours / 24);
  const remHours = totalHours % 24;

  return (
    <div className="brutal-border p-4 bg-surface/80">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-mono text-white uppercase tracking-widest flex items-center gap-2">
          <Compass className="h-4 w-4 text-maritime" /> Steaming Distance & Bearing
        </h3>
        <span className="text-[9px] font-mono text-muted uppercase">Great Circle Path</span>
      </div>

      {/* Origin Selection */}
      <div className="mb-3">
        <label htmlFor="nav-departure-port" className="text-[10px] font-mono text-muted uppercase tracking-wider block mb-1">
          Departure Port:
        </label>
        <select id="nav-departure-port"
          value={originId}
          onChange={(e) => setOriginId(e.target.value)}
          className="w-full bg-ink brutal-border text-white text-xs font-mono uppercase px-3 py-2 focus:outline-none focus:border-maritime"
        >
          {referenceOptions.map(opt => (
            <option key={opt.id} value={opt.id}>{opt.name}</option>
          ))}
        </select>
      </div>

      {/* Steaming Speed Selector */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[10px] font-mono text-muted uppercase tracking-wider">Vessel Cruise Speed:</span>
          <span className="text-xs font-mono text-maritime font-bold">{speedKnots} KNOTS</span>
        </div>
        <div className="grid grid-cols-5 gap-1">
          {[8, 10, 12, 14, 18].map(spd => (
            <button
              key={spd}
              type="button"
              onClick={() => setSpeedKnots(spd)}
              className={`py-1 text-[10px] font-mono uppercase font-bold transition-colors ${
                speedKnots === spd
                  ? 'bg-maritime text-ink'
                  : 'brutal-border text-muted hover:text-white bg-ink'
              }`}
            >
              {spd} kt
            </button>
          ))}
        </div>
      </div>

      {/* Distance & Heading Readout Cards */}
      <div className="grid grid-cols-3 gap-2 text-center bg-ink brutal-border p-3">
        <div>
          <div className="text-[9px] font-mono text-muted uppercase tracking-widest mb-0.5">Range</div>
          <div className="text-lg font-display text-white tracking-wide">{distanceNM.toLocaleString()} NM</div>
        </div>
        <div>
          <div className="text-[9px] font-mono text-muted uppercase tracking-widest mb-0.5">True Heading</div>
          <div className="text-lg font-display text-emerald-400">{bearing.degrees}° {bearing.compass}</div>
        </div>
        <div>
          <div className="text-[9px] font-mono text-muted uppercase tracking-widest mb-0.5">Transit Time</div>
          <div className="text-sm font-display text-maritime mt-1">
            {days > 0 ? `${days}d ${remHours}h` : `${totalHours} hrs`}
          </div>
        </div>
      </div>
    </div>
  );
}

// Historical Timeline of Harbor Milestones
function HarborTimeline({ harbor, history }: { harbor: Harbor, history: HarborHistoryDetail }) {
  const estYear = history.established.match(/\d{4}/)?.[0] || '1880';

  const milestones = [
    {
      era: `Pre-${estYear}`,
      title: 'Indigenous & Early Maritime Traditions',
      desc: 'Native subsistence fishing, traditional canoe sea-harvests, and early coastal salteries.'
    },
    {
      era: `${estYear}s – 1930s`,
      title: 'Cannery Expansion & Early Fleets',
      desc: 'Construction of initial salmon & sardine canneries, double-ended wooden butterfly boats, and salt-cure sheds.'
    },
    {
      era: '1940s – 1980s',
      title: 'Industrial Revolution & Steel Rigs',
      desc: 'Introduction of hydraulic power blocks, blast freezers, high-seas crabbers, and coastal trawlers.'
    },
    {
      era: 'Modern Era',
      title: 'Quota Stewardship & Fresh Cold Chain',
      desc: 'Sustainable federal IFQs, live-tank holding, high-tech sonar arrays, and premium direct offloads.'
    }
  ];

  return (
    <div className="brutal-border p-4 bg-surface/80">
      <h3 className="text-sm font-mono text-white uppercase tracking-widest mb-3 flex items-center gap-2">
        <History className="h-4 w-4 text-maritime" /> Harbor Historical Timeline
      </h3>

      <div className="space-y-3 relative before:absolute before:left-2 before:top-2 before:bottom-2 before:w-[1px] before:bg-line">
        {milestones.map((m, idx) => (
          <div key={idx} className="relative pl-6">
            <div className="absolute left-1 top-1.5 w-2.5 h-2.5 rounded-full bg-maritime -translate-x-1/2"></div>
            <div className="text-[10px] font-mono text-maritime uppercase tracking-widest font-semibold">{m.era}</div>
            <div className="text-xs font-mono text-white uppercase tracking-wide font-bold">{m.title}</div>
            <p className="text-[11px] font-sans text-neutral-400 leading-normal mt-0.5">{m.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// Real-time Tide Regime & Warning Guide
// Flies to the open harbor. On a phone the map can be hidden while the dossier is open, so it waits until the map has a size.
function MapCenterer({ selectedHarbor, pane }: { selectedHarbor: Harbor | null; pane: string }) {
  const map = useMap();
  const centeredOn = useRef<string | null>(null);
  useEffect(() => {
    if (!selectedHarbor) { centeredOn.current = null; return; }
    if (centeredOn.current === selectedHarbor.id) return;
    const id = window.setTimeout(() => {
      map.invalidateSize();
      const size = map.getSize();
      if (!size.x || !size.y) return;
      centeredOn.current = selectedHarbor.id;
      map.flyTo(selectedHarbor.coordinates, 12, { duration: 1.5 });
    }, 60);
    return () => window.clearTimeout(id);
  }, [selectedHarbor, pane, map]);
  return null;
}

// Flies to a searched position once the map is visible.
function GotoFlyer({ point }: { point: { lat: number; lon: number } | null }) {
  const map = useMap();
  useEffect(() => {
    if (!point) return;
    const size = map.getSize();
    if (size.x && size.y) map.flyTo([point.lat, point.lon], Math.max(map.getZoom(), 9), { duration: 1.2 });
  }, [point?.lat, point?.lon, map]);
  return null;
}

// When the filters change (or the map comes back on a phone), bring the whole result set into view; a full result goes back to
// the national view.
function MapFitter({ visible, total, enabled, pane }: { visible: Harbor[]; total: number; enabled: boolean; pane: string }) {
  const map = useMap();
  const ids = visible.map(h => h.id).join(',');
  const framed = useRef(ids); // the result set the map was last framed for: mounting, and React's double effect run, do nothing
  useEffect(() => {
    if (framed.current === ids || !enabled || visible.length === 0) return;
    const id = window.setTimeout(() => {
      map.invalidateSize();
      const size = map.getSize();
      if (!size.x || !size.y) return; // hidden (a phone showing the list): frame it when the map comes back
      framed.current = ids;
      if (visible.length === total) map.flyTo([39.8283, -98.5795], 4, { duration: 1 });
      else if (visible.length === 1) map.flyTo(visible[0].coordinates, 9, { duration: 1 });
      else map.flyToBounds(L.latLngBounds(visible.map(h => h.coordinates)), { padding: [70, 70], maxZoom: 9, duration: 1 });
    }, 80);
    return () => window.clearTimeout(id);
  }, [ids, pane, enabled]);
  return null;
}

// On a phone the list and the map take turns on screen, so the map must re-measure itself when it comes back.
function InvalidateOnShow({ pane }: { pane: string }) {
  const map = useMap();
  useEffect(() => {
    const id = window.setTimeout(() => map.invalidateSize(), 60);
    return () => window.clearTimeout(id);
  }, [pane, map]);
  return null;
}

type HarborTab = 'overview' | 'conditions' | 'navigate' | 'port' | 'history';
const HARBOR_TABS: { id: HarborTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'conditions', label: 'Conditions' },
  { id: 'navigate', label: 'Navigate' },
  { id: 'port', label: 'Port' },
  { id: 'history', label: 'History' },
];

export default function MapPage() {
  const [searchParams] = useSearchParams();
  const harborParam = searchParams.get('harbor');
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedHarbor, setSelectedHarbor] = useState<Harbor | null>(null);
  // Real open jobs and crew profiles per harbor (examples are not counted).
  const jobsFeed = usePolling(() => api.get<{ jobs: { harborId: string }[] }>('/api/jobs'), 120_000);
  const crewFeed = usePolling(() => api.get<{ crew: { location: string }[] }>('/api/crew'), 120_000);
  // Whether the server has a live AIS feed (it needs an AISStream key); without one this view links out to MarineTraffic instead.
  const aisFeed = usePolling(() => api.get<{ status: string }>('/api/ais/status'), null, []);
  const aisLive = !!aisFeed.data && aisFeed.data.status !== 'disabled';
  const [harborTab, setHarborTab] = useState<HarborTab>('overview');
  // Phones show the list or the map, one at a time.
  const [mobilePane, setMobilePane] = useState<'list' | 'map'>('list');
  const [viewMode, setViewMode] = useState<'harbors' | 'ais'>('harbors');
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Keyboard navigation shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement?.tagName || '').toLowerCase();
      const isInputActive = activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select';

      if (e.key === '/' && !isInputActive) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        if (selectedHarbor) {
          setSelectedHarbor(null);
        } else if (searchQuery) {
          setSearchQuery('');
          searchInputRef.current?.blur();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedHarbor, searchQuery]);
  
  // Base Map and Cartography
  // Layer choices come from the link you opened, else from what you used last time.
  const [hiringOnly, setHiringOnly] = useState(false);
  const [startPrefs] = useState(() => {
    let saved: any = {};
    try { saved = JSON.parse(localStorage.getItem('dockline_map_prefs') || '{}'); } catch { /* start fresh */ }
    const q = new URLSearchParams(window.location.search);
    const style = (q.get('style') ?? saved.style) as string | undefined;
    return {
      style: (['dark', 'light', 'nautical', 'satellite'].includes(style ?? '') ? style : 'dark') as 'dark' | 'light' | 'nautical' | 'satellite',
      radar: q.has('radar') ? q.get('radar') === '1' : !!saved.radar,
      alerts: q.has('alerts') ? q.get('alerts') === '1' : !!saved.alerts,
    };
  });
  const [mapStyle, setMapStyle] = useState(startPrefs.style);
  const [showRadar, setShowRadar] = useState(startPrefs.radar);
  const [showAlerts, setShowAlerts] = useState(startPrefs.alerts);
  useEffect(() => {
    try { localStorage.setItem('dockline_map_prefs', JSON.stringify({ style: mapStyle, radar: showRadar, alerts: showAlerts })); } catch { /* not remembered */ }
    const url = new URL(window.location.href);
    url.searchParams.set('style', mapStyle);
    for (const [k, on] of [['radar', showRadar], ['alerts', showAlerts]] as const) { if (on) url.searchParams.set(k, '1'); else url.searchParams.delete(k); }
    window.history.replaceState(window.history.state, '', url);
  }, [mapStyle, showRadar, showAlerts]);
  // Tools on the map
  const [measuring, setMeasuring] = useState(false);
  const [gotoPoint, setGotoPoint] = useState<{ lat: number; lon: number } | null>(null);
  const [nearMe, setNearMe] = useState<Fix | null>(null);
  // A shared link can carry the view (?v=lat,lon,zoom).
  const [startView] = useState(() => {
    const v = new URLSearchParams(window.location.search).get('v')?.split(',').map(Number);
    return v && v.length === 3 && v.every(Number.isFinite) && Math.abs(v[0]) <= 90 && Math.abs(v[1]) <= 180 && v[2] >= 1 && v[2] <= 19 ? { center: [v[0], v[1]] as [number, number], zoom: v[2] } : null;
  });
  const [showLayerPanel, setShowLayerPanel] = useState(false);

  // Sound Feedback Toggle
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Region and Fishery Filter States
  const [selectedRegion, setSelectedRegion] = useState<string>('ALL');
  const [selectedFishery, setSelectedFishery] = useState<string>('ALL');
  const [requiredFacility, setRequiredFacility] = useState<string>('ALL');

  // Live AIS Dispatch State
  const [selectedGround, setSelectedGround] = useState<FishingGround | null>(null);
  const [aisSidebarTab, setAisSidebarTab] = useState<'grounds' | 'vhf' | 'types'>('grounds');
  const [aisGroundSearch, setAisGroundSearch] = useState('');

  // MarineTraffic deep link: centery is latitude, centerx is longitude.
  const aisLat = selectedGround ? selectedGround.lat : selectedHarbor ? selectedHarbor.coordinates[0] : 39.8283;
  const aisLon = selectedGround ? selectedGround.lon : selectedHarbor ? selectedHarbor.coordinates[1] : -98.5795;
  const aisZoom = selectedGround ? selectedGround.zoom : selectedHarbor ? 11 : 4;
  const aisPlace = selectedGround ? selectedGround.name : selectedHarbor ? `${selectedHarbor.name}` : 'United States overview';
  const aisUrl = `https://www.marinetraffic.com/en/ais/home/centerx:${aisLon}/centery:${aisLat}/zoom:${aisZoom}`;

  // Homeport & Favorites (Stored in localStorage)
  const [homeportId, setHomeportId] = useState<string>(() => {
    return localStorage.getItem('dockline_homeport') || '';
  });
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('dockline_favorites') || '[]');
    } catch {
      return [];
    }
  });

  const toggleFavorite = (harborId: string) => {
    setFavoriteIds(prev => {
      const next = prev.includes(harborId) ? prev.filter(id => id !== harborId) : [...prev, harborId];
      localStorage.setItem('dockline_favorites', JSON.stringify(next));
      return next;
    });
  };

  const setAsHomeport = (harborId: string) => {
    const next = homeportId === harborId ? '' : harborId;
    setHomeportId(next);
    localStorage.setItem('dockline_homeport', next);
  };

  const homeportHarbor = useMemo(() => {
    return harbors.find(h => h.id === homeportId) || null;
  }, [homeportId]);

  const openHarbor = (harbor: Harbor) => {
    setSelectedHarbor(harbor);
    if (soundEnabled) playSonarPing();
    setMobilePane('list'); // the dossier is in the list pane
  };

  useEffect(() => {
    if (harborParam) {
      const harbor = harbors.find(h => h.id === harborParam);
      if (harbor) {
        setSelectedHarbor(harbor);
      }
    }
  }, [harborParam]);

  // Regional Filter Categories
  const regions: Record<string, string[]> = {
    'ALASKA': ['AK'],
    'PACIFIC NW': ['WA', 'OR'],
    'CALIFORNIA': ['CA'],
    'GULF COAST': ['LA', 'TX', 'MS', 'AL', 'FL'],
    'EAST COAST': ['ME', 'MA', 'NH', 'RI', 'CT', 'NY', 'NJ', 'MD', 'VA', 'NC', 'SC', 'GA'],
    'HAWAII & LAKES': ['HI', 'MI', 'WI']
  };

  // Filter Harbors
  const typedPosition = useMemo(() => parseCoordinates(searchQuery), [searchQuery]);
  const jobCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const j of jobsFeed.data?.jobs ?? []) counts.set(j.harborId, (counts.get(j.harborId) ?? 0) + 1);
    return counts;
  }, [jobsFeed.data]);
  // Services people have added (and an admin approved), so the service filter counts them too.
  const communityServices = usePolling(() => api.get<{ harbors: Record<string, string[]> }>('/api/facilities/summary'), 300_000).data?.harbors;
  const filteredHarbors = useMemo(() => {
    return harbors.filter(h => {
      const matchesSearch = typedPosition ||
        h.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        h.state.toLowerCase().includes(searchQuery.toLowerCase()) ||
        h.primaryCatch.some(c => c.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesRegion = 
        selectedRegion === 'ALL' || (regions[selectedRegion] && regions[selectedRegion].includes(h.state));

      const matchesFishery = 
        selectedFishery === 'ALL' || h.primaryCatch.some(c => c.toLowerCase().includes(selectedFishery.toLowerCase()));

      const matchesFacility = 
        requiredFacility === 'ALL' || 
        (requiredFacility === 'fuel' && h.facilities?.fuel && h.facilities.fuel.length > 0) ||
        (requiredFacility === 'ice' && h.facilities?.ice && h.facilities.ice.length > 0) ||
        (requiredFacility === 'repair' && h.facilities?.repair && h.facilities.repair.length > 0) ||
        (requiredFacility === 'haulOut' && h.facilities?.haulOut && h.facilities.haulOut.length > 0) ||
        !!communityServices?.[h.id]?.includes(requiredFacility);

      const matchesHiring = !hiringOnly || (jobCounts.get(h.id) ?? 0) > 0;
      return matchesSearch && matchesRegion && matchesFishery && matchesFacility && matchesHiring;
    });
  }, [searchQuery, typedPosition, selectedRegion, selectedFishery, requiredFacility, hiringOnly, jobCounts, communityServices]);

  // The pins on the map follow the list, and the open harbor always keeps its pin.
  const visibleHarbors = useMemo(
    () => (selectedHarbor && !filteredHarbors.includes(selectedHarbor) ? [...filteredHarbors, selectedHarbor] : filteredHarbors),
    [filteredHarbors, selectedHarbor]
  );

  // Filter Offshore Grounds
  const filteredGrounds = useMemo(() => {
    return OFFSHORE_FISHING_GROUNDS.filter(g => 
      g.name.toLowerCase().includes(aisGroundSearch.toLowerCase()) ||
      g.region.toLowerCase().includes(aisGroundSearch.toLowerCase()) ||
      g.targetSpecies.toLowerCase().includes(aisGroundSearch.toLowerCase())
    );
  }, [aisGroundSearch]);

  const selectedHistory: HarborHistoryDetail | null = selectedHarbor 
    ? getHarborHistory(selectedHarbor.id) 
    : null;

  // The numbers in the harbor header (the Conditions tab reads the same cached requests).
  const conditions = useMarineConditions(selectedHarbor);
  const tides = useHarborTides(selectedHarbor);
  const marine = useHarborMarine(selectedHarbor);
  const currentsFeed = useHarborCurrents(selectedHarbor);
  const alertCount = marine.data?.alerts.length ?? 0;
  const topAlert = marine.data?.alerts[0] ?? null;
  const wind = observedWind(marine.data);
  const waves = observedWaves(marine.data);
  useEffect(() => { setHarborTab('overview'); }, [selectedHarbor?.id]);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (selectedHarbor) url.searchParams.set('harbor', selectedHarbor.id); else url.searchParams.delete('harbor');
    window.history.replaceState(window.history.state, '', url);
  }, [selectedHarbor?.id]);

  return (
    <div className="flex h-[calc(100vh-58px)] w-full max-w-[1600px] mx-auto">
      
      {/* Left Sidebar - Harbor Details, Harbors List, or Live AIS Dispatch */}
      <div className={`${mobilePane === 'map' ? 'hidden md:flex' : 'flex'} w-full md:w-[440px] lg:w-[500px] flex-shrink-0 flex-col brutal-border-r bg-ink/70 h-full overflow-hidden`}>
        <div className={`${selectedHarbor && viewMode === 'harbors' ? 'hidden md:block' : ''} p-4 brutal-border-b bg-surface`}>
          <div className="flex items-center justify-between mb-3">
            <h1 className="text-2xl font-display uppercase text-white leading-none">
              {viewMode === 'harbors' ? 'DOCKS & HARBORS' : 'VESSEL TRAFFIC'}
            </h1>
            
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="text-muted hover:text-white transition-colors p-1.5 brutal-border bg-ink"
              title={soundEnabled ? "Mute Navigation Audio" : "Enable Navigation Audio"}
            >
              {soundEnabled ? <Volume2 className="h-4 w-4 text-maritime" /> : <VolumeX className="h-4 w-4" />}
            </button>
          </div>
          
          <div className="flex gap-2 mb-3">
            <button
              onClick={() => {
                setViewMode('harbors');
                if (soundEnabled) playRadioClick();
              }}
              className={`flex-1 py-1.5 font-mono text-[10px] uppercase tracking-widest font-bold transition-colors flex items-center justify-center gap-2 ${
                viewMode === 'harbors' ? 'bg-maritime text-ink' : 'brutal-border text-muted hover:text-white'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Harbors ({filteredHarbors.length})
            </button>
            <button
              onClick={() => {
                setViewMode('ais');
                if (soundEnabled) playRadioClick();
              }}
              className={`flex-1 py-1.5 font-mono text-[10px] uppercase tracking-widest font-bold transition-colors flex items-center justify-center gap-2 ${
                viewMode === 'ais' ? 'bg-maritime text-ink' : 'brutal-border text-muted hover:text-white'
              }`}
            >
              <Radio className="h-3.5 w-3.5" />
              Vessel traffic
            </button>
          </div>

          {!selectedHarbor && viewMode === 'harbors' && (
            <div className="space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="SEARCH HARBOR, CATCH, OR A POSITION"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-ink brutal-border text-white pl-10 pr-10 py-2.5 font-mono text-xs uppercase tracking-widest placeholder-muted focus:outline-none focus:border-maritime transition-colors"
                />
                {!searchQuery && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[9px] text-muted border border-line px-1.5 py-0.5 pointer-events-none">
                    /
                  </span>
                )}
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-white font-mono text-xs"
                    title="Clear search [ESC]"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Regional Chips Filter */}
              <div className="flex gap-1 overflow-x-auto pb-1 custom-scrollbar">
                {['ALL', 'ALASKA', 'PACIFIC NW', 'CALIFORNIA', 'GULF COAST', 'EAST COAST', 'HAWAII & LAKES'].map(reg => (
                  <button
                    key={reg}
                    onClick={() => setSelectedRegion(reg)}
                    className={`whitespace-nowrap px-2.5 py-1 text-[9px] font-mono uppercase tracking-widest transition-colors ${
                      selectedRegion === reg
                        ? 'bg-white text-ink font-bold'
                        : 'bg-ink border border-line text-muted hover:text-white'
                    }`}
                  >
                    {reg}
                  </button>
                ))}
              </div>

              {/* Fishery & Facility Filter Dropdowns */}
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={selectedFishery}
                  onChange={(e) => setSelectedFishery(e.target.value)}
                  className="bg-ink border border-line text-muted text-[10px] font-mono uppercase px-2 py-1.5 focus:outline-none focus:border-maritime"
                >
                  <option value="ALL">All Fisheries</option>
                  <option value="Crab">Crab (Dungeness/King)</option>
                  <option value="Salmon">Salmon (Sockeye/King)</option>
                  <option value="Halibut">Halibut & Groundfish</option>
                  <option value="Scallop">Sea Scallops</option>
                  <option value="Shrimp">Gulf & Pink Shrimp</option>
                  <option value="Lobster">Lobster (Maine/Spiny)</option>
                  <option value="Tuna">Tuna & Swordfish</option>
                  <option value="Menhaden">Menhaden / Pogy</option>
                </select>

                <select
                  value={requiredFacility}
                  onChange={(e) => setRequiredFacility(e.target.value)}
                  className="bg-ink border border-line text-muted text-[10px] font-mono uppercase px-2 py-1.5 focus:outline-none focus:border-maritime"
                >
                  <option value="ALL">All Facilities</option>
                  <option value="fuel">Fuel Docks</option>
                  <option value="ice">Ice Plants</option>
                  <option value="repair">Shipyards</option>
                  <option value="haulOut">Haul-Out Lifts</option>
                  <option value="showers">Showers</option>
                  <option value="moorage">Moorage</option>
                  <option value="water">Fresh Water</option>
                </select>
              </div>
              <label className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-neutral-300 cursor-pointer w-fit">
                <input type="checkbox" checked={hiringOnly} onChange={(e) => setHiringOnly(e.target.checked)} className="w-3.5 h-3.5 cursor-pointer" />
                Hiring now only{jobsFeed.data ? ` (${jobCounts.size} ${jobCounts.size === 1 ? 'harbor' : 'harbors'})` : ''}
              </label>
              {requiredFacility !== 'ALL' && (
                <p className="font-mono text-[9px] uppercase tracking-widest text-muted leading-relaxed">
                  Only {harbors.filter(h => h.facilities || communityServices?.[h.id]?.length).length} of {harbors.length} harbors have services listed, so other harbors may have this too.
                </p>
              )}
            </div>
          )}

          {/* AIS Sidebar Sub-Navigation */}
          {viewMode === 'ais' && (
            <div className="space-y-3">
              <div className="flex gap-1 bg-ink p-1 brutal-border">
                <button
                  onClick={() => setAisSidebarTab('grounds')}
                  className={`flex-1 py-1.5 font-mono text-[9px] uppercase tracking-wider font-bold transition-colors ${
                    aisSidebarTab === 'grounds' ? 'bg-maritime text-ink' : 'text-muted hover:text-white'
                  }`}
                >
                  Grounds (9)
                </button>
                <button
                  onClick={() => setAisSidebarTab('vhf')}
                  className={`flex-1 py-1.5 font-mono text-[9px] uppercase tracking-wider font-bold transition-colors ${
                    aisSidebarTab === 'vhf' ? 'bg-maritime text-ink' : 'text-muted hover:text-white'
                  }`}
                >
                  VHF Hail
                </button>
                <button
                  onClick={() => setAisSidebarTab('types')}
                  className={`flex-1 py-1.5 font-mono text-[9px] uppercase tracking-wider font-bold transition-colors ${
                    aisSidebarTab === 'types' ? 'bg-maritime text-ink' : 'text-muted hover:text-white'
                  }`}
                >
                  Vessel Types
                </button>
              </div>

              {aisSidebarTab === 'grounds' && (
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted" />
                  <input
                    type="text"
                    placeholder="FILTER OFFSHORE FISHING GROUNDS..."
                    value={aisGroundSearch}
                    onChange={(e) => setAisGroundSearch(e.target.value)}
                    className="w-full bg-ink brutal-border text-white pl-9 pr-3 py-2 font-mono text-[10px] uppercase tracking-widest placeholder-muted focus:outline-none focus:border-maritime transition-colors"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Drawer Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <AnimatePresence mode="wait">
            {viewMode === 'harbors' && selectedHarbor && selectedHistory ? (
              <motion.div
                key="details"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="flex flex-col"
              >
                {/* Header: where you are, and the harbor's number at a glance */}
                <div className="p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      onClick={() => setSelectedHarbor(null)}
                      className="text-muted hover:text-white font-mono text-[10px] uppercase tracking-widest transition-colors"
                    >
                      ← All harbors
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setAsHomeport(selectedHarbor.id)}
                        className={`px-2.5 py-1 text-[9px] font-mono uppercase tracking-widest border transition-colors flex items-center gap-1.5 ${
                          homeportId === selectedHarbor.id ? 'bg-amber-400 text-ink border-amber-300 font-bold' : 'bg-ink text-muted hover:text-white border-line'
                        }`}
                        title="Set as My Homeport"
                      >
                        <Anchor className="h-3 w-3" />
                        {homeportId === selectedHarbor.id ? 'Homeport' : 'Set homeport'}
                      </button>
                      <button
                        onClick={() => toggleFavorite(selectedHarbor.id)}
                        className={`p-1.5 text-xs border transition-colors ${
                          favoriteIds.includes(selectedHarbor.id) ? 'bg-maritime text-ink border-maritime' : 'bg-ink text-muted hover:text-white border-line'
                        }`}
                        title="Star this harbor"
                        aria-pressed={favoriteIds.includes(selectedHarbor.id)}
                      >
                        <Star className={`h-3.5 w-3.5 ${favoriteIds.includes(selectedHarbor.id) ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </div>

                  <div>
                    <h2 className="text-3xl font-display uppercase text-white leading-none">
                      {selectedHarbor.name}<span className="text-maritime">, {selectedHarbor.state}</span>
                    </h2>
                    <div className="mt-1.5 font-mono text-[10px] uppercase tracking-widest text-muted flex flex-col gap-0.5 min-w-0">
                      <span>{selectedHarbor.coordinates[0].toFixed(3)}°N {Math.abs(selectedHarbor.coordinates[1]).toFixed(3)}°W</span>
                      <span className="truncate max-w-full">Est. {selectedHistory.established}</span>
                    </div>
                  </div>

                  <StatGrid cols={4}>
                    <StatTile label="Wind" value={wind ? wind.text : conditions.data ? `${conditions.data.windFrom} ${conditions.data.windKt}` : '--'} sub={wind ? `kt${wind.gust ? ` g${wind.gust}` : ''} • obs` : conditions.data ? 'kt • model' : conditions.status === 'failed' ? 'unavailable' : 'loading'} />
                    <StatTile label="Seas" value={waves ? waves.ft.toFixed(1) : conditions.data?.seasFt != null ? conditions.data.seasFt.toFixed(1) : '--'} sub={waves ? 'ft • obs' : conditions.data ? (conditions.data.seasFt != null ? 'ft • model' : 'no data') : ''} />
                    <StatTile label="Air" value={conditions.data ? `${conditions.data.tempF}°` : '--'} sub={conditions.data ? conditions.data.sky : ''} />
                    <StatTile label="Next high" value={tides.summary?.next.H ? tides.summary.next.H.label.replace(/^\w+ /, '') : '--'} sub={tides.summary?.next.H ? `${tides.summary.next.H.v.toFixed(1)} ft` : tides.station ? (tides.status === 'failed' ? 'unavailable' : 'loading') : 'not tidal'} />
                    <StatTile label="Next low" value={tides.summary?.next.L ? tides.summary.next.L.label.replace(/^\w+ /, '') : '--'} sub={tides.summary?.next.L ? `${tides.summary.next.L.v.toFixed(1)} ft` : tides.station ? '' : 'not tidal'} />
                    <StatTile label="Jobs" value={jobsFeed.data ? jobsFeed.data.jobs.filter(j => j.harborId === selectedHarbor.id).length : '--'} sub="open here" to={`/jobs?harbor=${selectedHarbor.id}`} />
                    <StatTile label="Crew" value={crewFeed.data ? crewFeed.data.crew.filter(c => c.location === `${selectedHarbor.name}, ${selectedHarbor.state}`).length : '--'} sub="listed here" to={`/crew?harbor=${selectedHarbor.id}`} />
                    <StatTile label="VHF" value={selectedHarbor.vhf ?? '16'} sub={selectedHarbor.vhf ? 'listed' : 'calling'} />
                  </StatGrid>

                  {topAlert && (
                    <button
                      type="button"
                      onClick={() => setHarborTab('conditions')}
                      className={`w-full text-left border px-3 py-2 flex items-center justify-between gap-3 ${severityTone(topAlert.severity)}`}
                    >
                      <span className="font-display text-lg uppercase leading-none">⚠ {topAlert.event}{alertCount > 1 ? ` +${alertCount - 1} more` : ''}</span>
                      <span className="font-mono text-[9px] uppercase tracking-widest shrink-0">details</span>
                    </button>
                  )}

                  <p className="border-l-2 border-amber-400/60 pl-2.5 text-amber-200/90 font-mono text-[9px] uppercase tracking-widest leading-relaxed">
                    History, docks and services here are unverified summaries. Call the harbormaster before you count on fuel, ice, haul-out or a berth.
                  </p>
                </div>

                <div className="sticky top-0 z-10 bg-[#020813]">
                  <TabBar tabs={HARBOR_TABS.map((t) => (t.id === 'conditions' && alertCount > 0 ? { ...t, label: `Conditions (${alertCount})` } : t))} value={harborTab} onChange={(t) => { setHarborTab(t); if (soundEnabled) playRadioClick(); }} />
                </div>

                <div className="p-4 flex flex-col gap-4">
                  {harborTab === 'overview' && (
                    <>
                      <HarborSatellitePreview harbor={selectedHarbor} />
                      <HarborIntelligence harbor={selectedHarbor} />
                      <Card title="Fishery & fleet" icon={<Ship className="h-4 w-4" />}>
                        <div className="text-maritime font-mono text-[11px] uppercase font-bold tracking-wide mb-2">{selectedHistory.iconicFishery}</div>
                        <div className="flex flex-wrap gap-1.5 mb-3">
                          {selectedHarbor.primaryCatch.map(c => (
                            <span key={c} className="border border-line text-white bg-ink font-mono text-[10px] uppercase px-2 py-0.5 tracking-widest">{c}</span>
                          ))}
                        </div>
                        <p className="text-neutral-300 font-sans leading-relaxed text-xs">{selectedHistory.fleetProfile}</p>
                      </Card>
                    </>
                  )}

                  {harborTab === 'conditions' && (
                    <>
                      <MarineWatch harbor={selectedHarbor} data={marine.data} status={marine.status} />
                      <MarineForecast harbor={selectedHarbor} />
                      <HarborTideGuide harbor={selectedHarbor} />
                      <CurrentsCard harbor={selectedHarbor} data={currentsFeed.data} status={currentsFeed.status} timeZone={conditions.data?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone} />
                      <DaylightCard harbor={selectedHarbor} timeZone={conditions.data?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone} />
                    </>
                  )}

                  {harborTab === 'navigate' && (
                    <>
                      <NauticalDistanceCalculator targetHarbor={selectedHarbor} homeport={homeportHarbor} />
                      <Card title="VHF" icon={<Radio className="h-4 w-4" />}>
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] uppercase tracking-widest text-muted">{selectedHarbor.vhf ? 'Listed channel' : 'Calling channel'}</span>
                          <span className="font-display text-2xl text-maritime">{selectedHarbor.vhf ?? '16'}</span>
                        </div>
                        <p className="text-[10px] font-mono text-neutral-400 leading-relaxed border-t border-line/60 pt-2 mt-2">
                          {selectedHarbor.vhf ? 'Listed channel, not verified. Confirm it with the harbormaster, and ' : ''}Monitor VHF 16 for safety broadcasts.
                        </p>
                      </Card>
                    </>
                  )}

                  {harborTab === 'port' && (
                    <>
                      <Card title="Services" icon={<Wrench className="h-4 w-4" />}>
                        <HarborServices harbor={selectedHarbor} />
                      </Card>

                      <Card title="Working docks & buyers" icon={<Anchor className="h-4 w-4" />}>
                        <p className="text-neutral-300 font-sans leading-relaxed text-xs mb-2">{selectedHistory.workingDocks}</p>
                        {selectedHarbor.processors && selectedHarbor.processors.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {selectedHarbor.processors.map(processor => (
                              <a
                                key={processor}
                                href={mapsSearchUrl(processor, selectedHarbor)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="border text-maritime border-maritime/40 bg-maritime/10 hover:bg-maritime hover:text-ink transition-colors font-mono text-[10px] uppercase px-2 py-0.5 tracking-widest"
                              >
                                {processor} ↗
                              </a>
                            ))}
                          </div>
                        )}
                      </Card>

                      <a
                        href={`https://www.google.com/search?q=Harbormaster+Office+${encodeURIComponent(selectedHarbor.name)}+${encodeURIComponent(selectedHarbor.state)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="border border-line p-3 bg-surface hover:bg-white/5 transition-colors flex items-center justify-between group"
                      >
                        <span className="font-mono text-[11px] text-muted uppercase tracking-widest group-hover:text-white transition-colors">Harbormaster office info</span>
                        <ExternalLink className="h-4 w-4 text-muted group-hover:text-maritime transition-colors" />
                      </a>
                    </>
                  )}

                  {harborTab === 'history' && (
                    <>
                      <Card title="Commercial fishing heritage" icon={<History className="h-4 w-4" />}>
                        <p className="text-neutral-300 font-sans leading-relaxed text-xs">{selectedHistory.heritage}</p>
                      </Card>
                      <HarborTimeline harbor={selectedHarbor} history={selectedHistory} />
                      <Card title="Local waters note" icon={<Waves className="h-4 w-4" />} tone="amber">
                        <p className="text-amber-100/90 font-mono text-[11px] leading-relaxed">"{selectedHistory.localLore}"</p>
                      </Card>
                    </>
                  )}
                </div>
              </motion.div>
            ) : viewMode === 'harbors' ? (
              <motion.div
                key="list"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col divide-y divide-line"
              >
                {/* Homeport Pinned Section */}
                {homeportHarbor && (
                  <div className="p-4 bg-amber-500/10 border-b border-amber-500/30">
                    <div className="text-[9px] font-mono text-amber-400 uppercase tracking-widest mb-1 flex items-center gap-1.5 font-bold">
                      <Anchor className="h-3 w-3" /> DESIGNATED HOMEPORT
                    </div>
                    <button
                      onClick={() => {
                        setSelectedHarbor(homeportHarbor);
                        if (soundEnabled) playSonarPing();
                      }}
                      className="text-left w-full group"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xl font-display uppercase text-white group-hover:text-amber-300 transition-colors">
                          {homeportHarbor.name}, {homeportHarbor.state}
                        </span>
                        <span className="text-[9px] font-mono text-amber-400 bg-amber-400/20 px-2 py-0.5 border border-amber-400/40">
                          QUICK JUMP →
                        </span>
                      </div>
                    </button>
                  </div>
                )}

                {typedPosition && (
                  <div className="p-4 bg-red-500/10 border-b border-red-400/40">
                    <div className="font-mono text-[9px] uppercase tracking-widest text-red-300 mb-1">Position</div>
                    <button type="button" onClick={() => { setGotoPoint(typedPosition); setMobilePane('map'); }} className="text-left w-full group">
                      <span className="font-display text-xl uppercase text-white group-hover:text-red-200">Go to {formatPosition(typedPosition.lat, typedPosition.lon)} →</span>
                    </button>
                    <div className="font-mono text-[10px] uppercase tracking-widest text-muted mt-1.5 leading-relaxed">
                      {nearestTo(typedPosition.lat, typedPosition.lon, harbors, 3).map((n) => `${n.item.name} ${n.nm.toFixed(0)} nm ${compassPoint(n.bearing)}`).join(' • ')}
                    </div>
                  </div>
                )}

                {nearMe && (
                  <div className="p-4 bg-sky-500/10 border-b border-sky-400/40">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-[9px] uppercase tracking-widest text-sky-300">Near you ({formatPosition(nearMe.lat, nearMe.lon)})</span>
                      <button type="button" onClick={() => setNearMe(null)} aria-label="Dismiss" className="text-muted hover:text-white text-xs">✕</button>
                    </div>
                    <div className="flex flex-col">
                      {nearestTo(nearMe.lat, nearMe.lon, harbors, 3).map((n) => (
                        <button key={n.item.id} type="button" onClick={() => openHarbor(n.item)} className="flex justify-between items-baseline text-left py-1 group">
                          <span className="font-display text-lg uppercase text-white group-hover:text-maritime">{n.item.name}, {n.item.state}</span>
                          <span className="font-mono text-[10px] uppercase tracking-widest text-muted">{n.nm.toFixed(0)} nm {compassPoint(n.bearing)}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {filteredHarbors.map(harbor => {
                  const isFav = favoriteIds.includes(harbor.id);
                  const isHome = homeportId === harbor.id;
                  const openJobs = jobsFeed.data ? jobsFeed.data.jobs.filter(j => j.harborId === harbor.id).length : 0;

                  return (
                    <button
                      key={harbor.id}
                      onClick={() => openHarbor(harbor)}
                      className={`px-4 py-3 text-left hover:bg-surface transition-colors group flex flex-col gap-1.5 relative ${
                        isHome ? 'border-l-2 border-l-amber-400 bg-amber-500/5' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <h3 className="text-lg font-display uppercase text-white group-hover:text-maritime transition-colors truncate leading-none">
                            {harbor.name}, {harbor.state}
                          </h3>
                          {isFav && <Star className="h-3 w-3 text-maritime fill-current shrink-0" />}
                        </div>
                        {openJobs > 0 && (
                          <span className="shrink-0 text-[9px] font-mono font-bold uppercase tracking-widest bg-maritime text-ink px-1.5 py-0.5">
                            {openJobs} {openJobs === 1 ? 'job' : 'jobs'}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {harbor.primaryCatch.slice(0, 4).map(c => (
                          <span key={c} className="text-[9px] font-mono text-neutral-300 bg-ink px-1.5 py-0.5 border border-line/60 uppercase">
                            {c}
                          </span>
                        ))}
                      </div>
                    </button>
                  );
                })}
                {filteredHarbors.length === 0 && (
                  <div className="p-12 text-center text-muted font-mono text-xs uppercase tracking-widest">
                    NO HARBORS MATCH CURRENT FILTERS
                  </div>
                )}
              </motion.div>
            ) : viewMode === 'ais' ? (
              <motion.div
                key="ais-view"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="p-5 flex flex-col gap-5"
              >
                {/* 1. Offshore Fishing Grounds Tab */}
                {aisSidebarTab === 'grounds' && (
                  <div className="space-y-4">
                    <div className="text-xs font-mono text-muted uppercase tracking-widest flex items-center justify-between border-b border-line pb-2">
                      <span>WELL-KNOWN FISHING AREAS</span>
                      <span className="text-maritime font-bold">{filteredGrounds.length} AREAS</span>
                    </div>

                    <p className="font-mono text-[10px] uppercase tracking-widest text-muted leading-relaxed">
                      Approximate centers, not fishing advice. Checked seasons and rules are on the <Link to="/regulations" className="text-maritime underline underline-offset-2">Regulations</Link> page.
                    </p>

                    <div className="space-y-3">
                      {filteredGrounds.map(ground => {
                        const isSelected = selectedGround?.id === ground.id;
                        return (
                          <div 
                            key={ground.id}
                            className={`brutal-border p-4 transition-all ${
                              isSelected ? 'bg-maritime/10 border-maritime' : 'bg-surface hover:border-white/40'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 border border-emerald-500/30 uppercase tracking-widest">
                                {ground.region}
                              </span>
                              <span className="text-[9px] font-mono text-muted uppercase">
                                {ground.lat.toFixed(2)}°N {Math.abs(ground.lon).toFixed(2)}°{ground.lon < 0 ? 'W' : 'E'}
                              </span>
                            </div>

                            <h4 className="text-lg font-display uppercase text-white tracking-wide mb-1">
                              {ground.name}
                            </h4>

                            <div className="text-[10px] font-mono text-maritime uppercase tracking-wider mb-3 font-bold">
                              {ground.targetSpecies}
                            </div>

                            <button
                              onClick={() => {
                                setSelectedGround(ground);
                                if (soundEnabled) playSonarPing();
                              }}
                              className={`w-full py-2 px-3 text-[10px] font-mono uppercase tracking-widest font-bold transition-colors flex items-center justify-center gap-1.5 ${
                                isSelected ? 'bg-maritime text-ink' : 'bg-ink border border-line text-white hover:bg-white hover:text-ink'
                              }`}
                            >
                              <Crosshair className="h-3.5 w-3.5" />
                              {isSelected ? 'VESSEL TRAFFIC SET TO THIS AREA' : 'SHOW VESSEL TRAFFIC HERE →'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 2. VHF Calling & Emergency Distress Tab */}
                {aisSidebarTab === 'vhf' && (
                  <div className="space-y-5 font-mono text-xs">
                    <div className="border-b border-line pb-2 text-[10px] text-muted uppercase tracking-widest font-bold">
                      COASTAL WHEELHOUSE VHF CALLING CHANNELS
                    </div>

                    <div className="space-y-2">
                      <div className="brutal-border p-3 bg-red-950/20 border-red-500/40">
                        <div className="flex items-center justify-between text-red-400 font-bold mb-1">
                          <span>VHF CH 16 (156.800 MHz)</span>
                          <span className="text-[9px] uppercase tracking-wider">INTERNATIONAL DISTRESS</span>
                        </div>
                        <p className="text-neutral-300 text-xs font-sans leading-relaxed">
                          Distress, urgency and safety calling. A vessel that has a VHF radio should keep a watch on channel 16 when underway. Move to a working channel once contact is made.
                        </p>
                      </div>

                      <div className="brutal-border p-3 bg-surface">
                        <div className="flex items-center justify-between text-white font-bold mb-1">
                          <span>VHF CH 13 (156.650 MHz)</span>
                          <span className="text-[9px] text-muted uppercase tracking-wider">BRIDGE-TO-BRIDGE</span>
                        </div>
                        <p className="text-neutral-300 text-xs font-sans leading-relaxed">
                          Bridge-to-bridge navigation safety: meeting, passing and crossing arrangements. Low power (1 watt) is the rule on this channel.
                        </p>
                      </div>

                      <div className="brutal-border p-3 bg-surface">
                        <div className="flex items-center justify-between text-maritime font-bold mb-1">
                          <span>VHF CH 09 (156.450 MHz)</span>
                          <span className="text-[9px] text-muted uppercase tracking-wider">HARBOR CALLING</span>
                        </div>
                        <p className="text-neutral-300 text-xs font-sans leading-relaxed">
                          An additional calling channel in the U.S. that takes traffic off channel 16.
                        </p>
                      </div>

                      <div className="brutal-border p-3 bg-surface">
                        <div className="flex items-center justify-between text-white font-bold mb-1">
                          <span>VHF CH 22A (157.100 MHz)</span>
                          <span className="text-[9px] text-muted uppercase tracking-wider">USCG LIAISON</span>
                        </div>
                        <p className="text-neutral-300 text-xs font-sans leading-relaxed">
                          Coast Guard liaison channel. The Coast Guard announces its safety broadcasts here after calling on channel 16.
                        </p>
                      </div>

                      <div className="brutal-border p-3 bg-surface">
                        <div className="flex items-center justify-between text-neutral-300 font-bold mb-1">
                          <span>CH 06, 08, 72, 77</span>
                          <span className="text-[9px] text-muted uppercase tracking-wider">INTER-SHIP</span>
                        </div>
                        <p className="text-neutral-400 text-xs font-sans leading-relaxed">
                          Ship-to-ship channels in the U.S.: 06 is for safety, 08 and 77 for commercial vessels, 72 for non-commercial use. There is no channel set aside for fishing. Agree a working channel with your fleet.
                        </p>
                      </div>
                    </div>

                    <div className="brutal-border p-4 bg-ink border-amber-500/30">
                      <div className="text-[10px] text-amber-400 uppercase tracking-widest font-bold mb-2">
                        STANDARD EMERGENCY HAIL PROTOCOL
                      </div>
                      <div className="text-xs text-neutral-200 font-mono space-y-2">
                        <div>
                          <strong className="text-red-400">"MAYDAY, MAYDAY, MAYDAY"</strong>
                          <span className="text-muted block text-[10px]">Grave and imminent danger to life or vessel.</span>
                        </div>
                        <div>
                          <strong className="text-amber-300">"PAN-PAN, PAN-PAN, PAN-PAN"</strong>
                          <span className="text-muted block text-[10px]">Urgent safety message (breakdown, disabled steering, medical).</span>
                        </div>
                        <div>
                          <strong className="text-cyan-300">"SECURITE, SECURITE, SECURITE"</strong>
                          <span className="text-muted block text-[10px]">Navigation or severe weather hazard broadcast.</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. AIS Vessel Types Tab */}
                {aisSidebarTab === 'types' && (
                  <div className="space-y-4">
                    <div className="border-b border-line pb-2 text-[10px] text-muted uppercase tracking-widest font-bold">
                      AIS SHIP-TYPE CODES (HOW MARINETRAFFIC COLORS BOATS)
                    </div>

                    <div className="space-y-3 font-sans text-xs">
                      <div className="brutal-border p-3 bg-surface">
                        <div className="flex items-center justify-between font-mono font-bold text-white mb-1">
                          <span className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400"></span>
                            TYPE 30: FISHING VESSELS
                          </span>
                          <span className="text-maritime text-[10px]">CLASS A / B</span>
                        </div>
                        <p className="text-neutral-300 leading-relaxed text-[11px]">
                          Vessels that report themselves as fishing boats. Boats set the type on their own transponder, so some report something else.
                        </p>
                      </div>

                      <div className="brutal-border p-3 bg-surface">
                        <div className="flex items-center justify-between font-mono font-bold text-white mb-1">
                          <span className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                            TYPE 52: TUGS
                          </span>
                          <span className="text-maritime text-[10px]">CLASS A</span>
                        </div>
                        <p className="text-neutral-300 leading-relaxed text-[11px]">
                          Tugboats, including harbor assist tugs and barge pushers.
                        </p>
                      </div>

                      <div className="brutal-border p-3 bg-surface">
                        <div className="flex items-center justify-between font-mono font-bold text-white mb-1">
                          <span className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-blue-400"></span>
                            TYPE 70: CARGO & REEFER SHIPS
                          </span>
                          <span className="text-maritime text-[10px]">CLASS A</span>
                        </div>
                        <p className="text-neutral-300 leading-relaxed text-[11px]">
                          Cargo ships, including refrigerated cargo carriers (types 70 to 79).
                        </p>
                      </div>

                      <div className="brutal-border p-3 bg-surface">
                        <div className="flex items-center justify-between font-mono font-bold text-white mb-1">
                          <span className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                            TYPE 51: SEARCH & RESCUE
                          </span>
                          <span className="text-maritime text-[10px]">USCG / SAR</span>
                        </div>
                        <p className="text-neutral-300 leading-relaxed text-[11px]">
                          Search and rescue vessels. Military vessels usually use their own type (35), so many Coast Guard cutters will not show as 51.
                        </p>
                      </div>

                      <div className="brutal-border p-3 bg-surface">
                        <div className="flex items-center justify-between font-mono font-bold text-white mb-1">
                          <span className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-purple-400"></span>
                            TYPE 80: TANKERS & BUNKERING
                          </span>
                          <span className="text-maritime text-[10px]">CLASS A</span>
                        </div>
                        <p className="text-neutral-300 leading-relaxed text-[11px]">
                          Tankers (types 80 to 89), including fuel delivery vessels.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>

      {/* Phone only: switch between the list and the map */}
      <button
        onClick={() => setMobilePane(mobilePane === 'list' ? 'map' : 'list')}
        className="md:hidden fixed bottom-5 left-1/2 -translate-x-1/2 z-[1100] bg-maritime text-ink px-6 py-3 font-mono text-[11px] uppercase tracking-[0.2em] font-bold shadow-2xl"
      >
        {mobilePane === 'list' ? 'Show map' : 'Show list'}
      </button>

      {/* Main Map Canvas Area */}
      <div className={`${mobilePane === 'list' ? 'hidden md:flex' : 'flex'} flex-1 relative bg-transparent flex-col`}>
        {/* Floating Brutalist Layer Control */}
        {viewMode === 'harbors' && (
          <div className="absolute bottom-6 right-6 z-[1000] flex flex-col items-end gap-2">
            <AnimatePresence>
              {showLayerPanel && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="brutal-border bg-ink p-4 flex flex-col gap-4 w-64 shadow-2xl"
                >
                  <div>
                    <h3 className="text-white font-mono text-[10px] uppercase tracking-widest border-b border-line pb-2 mb-2">Base Cartography</h3>
                    <div className="flex flex-col gap-1">
                      <button onClick={() => setMapStyle('dark')} className={`text-left font-mono text-xs uppercase px-2 py-2 transition-colors ${mapStyle === 'dark' ? 'bg-white text-ink font-bold' : 'text-muted hover:bg-white/5 hover:text-white'}`}>Dark Ocean</button>
                      <button onClick={() => setMapStyle('satellite')} className={`text-left font-mono text-xs uppercase px-2 py-2 transition-colors ${mapStyle === 'satellite' ? 'bg-white text-ink font-bold' : 'text-muted hover:bg-white/5 hover:text-white'}`}>Aerial Satellite (ESRI)</button>
                      <button onClick={() => setMapStyle('nautical')} className={`text-left font-mono text-xs uppercase px-2 py-2 transition-colors ${mapStyle === 'nautical' ? 'bg-white text-ink font-bold' : 'text-muted hover:bg-white/5 hover:text-white'}`}>NOAA Nautical Chart</button>
                      {mapStyle === 'nautical' && <p className="px-2 pb-1 font-mono text-[9px] uppercase tracking-widest text-muted leading-relaxed">Charts draw once you zoom to harbor level. Not for navigation.</p>}
                      <button onClick={() => setMapStyle('light')} className={`text-left font-mono text-xs uppercase px-2 py-2 transition-colors ${mapStyle === 'light' ? 'bg-white text-ink font-bold' : 'text-muted hover:bg-white/5 hover:text-white'}`}>Light Chart</button>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-white font-mono text-[10px] uppercase tracking-widest border-b border-line pb-2 mb-2">NOAA Overlays</h3>
                    <div className="flex flex-col gap-1">
                      <button onClick={() => setShowRadar(!showRadar)} className={`text-left font-mono text-xs uppercase px-2 py-2 flex justify-between transition-colors ${showRadar ? 'bg-maritime text-ink font-bold' : 'text-muted hover:bg-white/5 hover:text-white'}`}>
                        <span>Weather Radar</span>
                        {showRadar && <span>ON</span>}
                      </button>
                      <button onClick={() => setShowAlerts(!showAlerts)} className={`text-left font-mono text-xs uppercase px-2 py-2 flex justify-between transition-colors ${showAlerts ? 'bg-maritime text-ink font-bold' : 'text-muted hover:bg-white/5 hover:text-white'}`}>
                        <span>Active Alerts</span>
                        {showAlerts && <span>ON</span>}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <button 
              onClick={() => setShowLayerPanel(!showLayerPanel)}
              className={`brutal-border p-3 shadow-xl transition-colors flex items-center justify-center ${showLayerPanel ? 'bg-white text-ink' : 'bg-ink text-white hover:bg-white/10'}`}
              title="Toggle Cartography Layers"
            >
              <Layers className="h-5 w-5" />
            </button>
          </div>
        )}

        <div className="flex-1 relative flex flex-col">
          {viewMode === 'harbors' ? (
            <MapContainer 
              center={selectedHarbor ? selectedHarbor.coordinates : startView?.center ?? [39.8283, -98.5795]} 
              zoom={selectedHarbor ? 10 : startView?.zoom ?? 4} 
              className="h-full w-full z-0 absolute inset-0"
              scrollWheelZoom={true}
              zoomControl={false}
            >
              <InvalidateSizeOnMount />
              {mapStyle === 'dark' && <Basemap variant="dark" />}
              {mapStyle === 'light' && <Basemap variant="light" />}
              {mapStyle === 'satellite' && (
                <TileLayer
                  attribution='Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
                  url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                  maxZoom={18}
                />
              )}
              {mapStyle === 'nautical' && <Basemap variant="light" />}
              {mapStyle === 'nautical' && (
                <WMSTileLayer
                  minZoom={8}
                  attribution='&copy; <a href="https://nauticalcharts.noaa.gov/">NOAA</a>'
                  url="https://gis.charttools.noaa.gov/arcgis/rest/services/MCS/NOAAChartDisplay/MapServer/exts/MaritimeChartService/WMSServer"
                  layers="0"
                  format="image/png"
                  transparent={true}
                />
              )}
              
              {showAlerts && (
                <WMSTileLayer
                  url="https://nowcoast.noaa.gov/geoserver/ows"
                  layers="alerts:watches_warnings_advisories"
                  format="image/png"
                  transparent={true}
                  opacity={0.65}
                />
              )}
              {showRadar && (
                <WMSTileLayer
                  url="https://nowcoast.noaa.gov/geoserver/observations/weather_radar/ows"
                  layers="conus_base_reflectivity_mosaic,alaska_base_reflectivity_mosaic,hawaii_base_reflectivity_mosaic"
                  format="image/png"
                  transparent={true}
                  opacity={0.65}
                />
              )}
              <MapCenterer selectedHarbor={selectedHarbor} pane={mobilePane} />
              <MapFitter visible={visibleHarbors} total={harbors.length} enabled={!selectedHarbor} pane={mobilePane} />
              <InvalidateOnShow pane={mobilePane} />
              <ViewSync />
              <GotoFlyer point={gotoPoint} />
              <MapToolbox measuring={measuring} onToggleMeasure={() => setMeasuring((m) => !m)} onFix={(fix) => { setNearMe(fix); setGotoPoint(null); }} />
              <MeasureTool active={measuring} onClose={() => setMeasuring(false)} />
              <ReadoutStack />
              <PointMarker point={gotoPoint} popup={gotoPoint && (
                <div className="font-mono text-gray-900 min-w-[200px]">
                  <div className="font-bold text-xs uppercase">Searched position</div>
                  <div className="text-[11px] mt-1">{formatPosition(gotoPoint.lat, gotoPoint.lon)}</div>
                  <div className="text-[10px] text-gray-600 mt-2 leading-relaxed">
                    {nearestTo(gotoPoint.lat, gotoPoint.lon, harbors, 3).map((n) => <div key={n.item.id}>{n.item.name}, {n.item.state}: {n.nm.toFixed(0)} nm {compassPoint(n.bearing)}</div>)}
                  </div>
                </div>
              )} />
              
              {visibleHarbors.map((harbor) => {
                const history = getHarborHistory(harbor.id);
                const isHome = homeportId === harbor.id;

                return (
                  <Marker 
                    key={harbor.id} 
                    position={harbor.coordinates}
                    icon={(() => {
                      const state = selectedHarbor?.id === harbor.id ? 'selected' : isHome ? 'home' : 'normal';
                      const open = jobCounts.get(harbor.id) ?? 0;
                      if (open > 0) return harborIconWithJobs(open, state);
                      return state === 'selected' ? harborIconSelected : state === 'home' ? harborIconHome : harborIcon;
                    })()}
                    eventHandlers={{
                      click: () => {
                        setSelectedHarbor(harbor);
                        if (soundEnabled) playSonarPing();
                      },
                    }}
                  >
                    <Popup>
                      <div className="min-w-[230px] max-w-[280px] p-1 font-mono text-gray-900">
                        <div className="flex items-center justify-between border-b border-gray-200 pb-1 mb-2">
                          <span className="text-[9px] font-bold text-emerald-700 uppercase tracking-widest flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                            {isHome ? '★ HOMEPORT' : 'COMMERCIAL PORT'}
                          </span>
                          <span className="text-[9px] text-gray-500 uppercase">{harbor.state}</span>
                        </div>
                        <h3 className="font-display font-bold text-xl uppercase leading-tight mb-1 text-black">
                          {harbor.name}
                        </h3>
                        <p className="text-[10px] text-gray-600 line-clamp-2 leading-relaxed mb-2 font-sans">
                          {history.heritage}
                        </p>
                        <div className="mb-2">
                          <div className="text-[8px] font-mono text-gray-500 uppercase tracking-wider mb-0.5">Signature Fishery</div>
                          <div className="text-[10px] font-bold text-blue-900 leading-tight">
                            {history.iconicFishery}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1 mb-3">
                          {harbor.primaryCatch.slice(0, 3).map(c => (
                            <span key={c} className="bg-gray-100 px-1.5 py-0.5 text-[8px] font-mono text-gray-800 border border-gray-300 uppercase tracking-wider font-semibold">
                              {c}
                            </span>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => openHarbor(harbor)}
                          className="w-full bg-black hover:bg-emerald-900 text-white font-mono text-[9px] uppercase tracking-widest py-1.5 px-2 text-center transition-colors font-bold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          Open Full Harbor Dossier →
                        </button>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          ) : (
            <div className="flex-1 relative flex flex-col h-full bg-ink">
              {/* AIS Top Telemetry Dispatch Banner */}
              <div className="h-12 bg-surface brutal-border-b px-4 flex items-center justify-between z-10">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                  <span className="font-mono text-xs text-white uppercase tracking-widest font-bold">
                    {selectedGround 
                      ? `TRACKING: ${selectedGround.name.toUpperCase()} (${selectedGround.lat.toFixed(2)}°N, ${Math.abs(selectedGround.lon).toFixed(2)}°W)`
                      : selectedHarbor
                      ? `TRACKING: ${selectedHarbor.name.toUpperCase()} HARBOR AIS (${selectedHarbor.state})`
                      : "NATIONAL COMMERCIAL FLEET AIS • CONTIGUOUS US & ALASKA"
                    }
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {(selectedGround || selectedHarbor) && (
                    <button
                      onClick={() => {
                        setSelectedGround(null);
                        setSelectedHarbor(null);
                      }}
                      className="px-2.5 py-1 bg-ink hover:bg-white text-muted hover:text-ink font-mono text-[9px] uppercase tracking-widest transition-colors border border-line"
                    >
                      Reset to US Overview
                    </button>
                  )}
                  <a
                    href={aisUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 bg-maritime text-ink font-mono text-[9px] uppercase tracking-widest font-bold hover:bg-white transition-colors flex items-center gap-1"
                  >
                    MarineTraffic ↗
                  </a>
                </div>
              </div>

              {aisLive ? (
                <VesselMap center={[aisLat, aisLon]} zoom={aisZoom} placeName={aisPlace} />
              ) : (
                <>
              {/* MarineTraffic cannot be embedded (it sends X-Frame-Options: SAMEORIGIN), so this panel opens it at the chosen coordinates. */}
                <div className="flex-1 flex items-center justify-center p-8">
                  <div className="max-w-xl w-full brutal-border bg-surface p-8 flex flex-col gap-5">
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-maritime">Live vessel traffic</span>
                    <h3 className="text-4xl font-display uppercase text-white leading-none">{aisPlace}</h3>
                    <p className="text-sm text-muted leading-relaxed">
                      Opens MarineTraffic in a new tab, centered on {aisLat.toFixed(2)}°N, {Math.abs(aisLon).toFixed(2)}°{aisLon < 0 ? 'W' : 'E'}.
                      Once it loads, use its Filters menu and choose the Fishing vessel type to hide everything else.
                      Dockline does not receive or store any vessel data.
                    </p>
                    <a
                      href={aisUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-maritime text-ink font-mono text-xs uppercase tracking-widest font-bold py-4 text-center hover:bg-white transition-colors"
                    >
                      Open MarineTraffic here ↗
                    </a>
                    <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
                      AIS shows only vessels that transmit. Positions can be delayed, and some boats switch off or are out of receiver range.
                    </p>
                  </div>
                </div>
                  </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
