import { TileLayer } from './leaflet';

// Esri's gray canvas basemaps need no API key. (Carto's free basemaps now answer
// every tile with an "API KEY REQUIRED" watermark.) Tiles are published up to
// zoom 16; maxNativeZoom lets Leaflet upscale beyond that.
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas';
const ATTRIBUTION = 'Tiles &copy; Esri &mdash; Esri, HERE, Garmin, FAO, NOAA, USGS';

export default function Basemap({ variant }: { variant: 'dark' | 'light' }) {
  const name = variant === 'dark' ? 'World_Dark_Gray' : 'World_Light_Gray';
  return (
    <>
      <TileLayer
        attribution={ATTRIBUTION}
        url={`${ESRI}/${name}_Base/MapServer/tile/{z}/{y}/{x}`}
        maxNativeZoom={16}
        maxZoom={18}
      />
      <TileLayer
        url={`${ESRI}/${name}_Reference/MapServer/tile/{z}/{y}/{x}`}
        maxNativeZoom={16}
        maxZoom={18}
      />
    </>
  );
}
