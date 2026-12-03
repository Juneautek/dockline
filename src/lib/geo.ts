// Small navigation helpers: distances in nautical miles, bearings, and the degrees-and-decimal-minutes form boats use.

const rad = (x: number) => (x * Math.PI) / 180;
const deg = (x: number) => (x * 180) / Math.PI;
export const EARTH_NM = 3440.065;

export function distanceNm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return EARTH_NM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Initial great-circle bearing, degrees true, 0 to 359.99.
export function bearingDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const y = Math.sin(rad(lon2 - lon1)) * Math.cos(rad(lat2));
  const x = Math.cos(rad(lat1)) * Math.sin(rad(lat2)) - Math.sin(rad(lat1)) * Math.cos(rad(lat2)) * Math.cos(rad(lon2 - lon1));
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

const POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
export const compassPoint = (degrees: number) => POINTS[Math.round(degrees / 22.5) % 16];

// 57.79 -> 57°47.40'N. Minutes are rounded to two decimals; a rounding up to 60.00 carries into the degrees.
export function formatDM(value: number, axis: 'lat' | 'lon'): string {
  const hemi = axis === 'lat' ? (value >= 0 ? 'N' : 'S') : (value >= 0 ? 'E' : 'W');
  const abs = Math.abs(value);
  let d = Math.floor(abs);
  let m = Math.round((abs - d) * 60 * 100) / 100;
  if (m >= 60) { d += 1; m = 0; }
  return `${d}°${m.toFixed(2).padStart(5, '0')}'${hemi}`;
}
export const formatPosition = (lat: number, lon: number) => `${formatDM(lat, 'lat')} ${formatDM(lon, 'lon')}`;

// Reads a position typed or pasted in the ways people write it. Returns null if it is not clearly a position.
//   57.79 -152.40      57.79, -152.4      57.79N 152.40W      57°47.4'N 152°24.4'W      57 47.4 N 152 24.4 W      57°47'24"N 152°24'W
export function parseCoordinates(input: string): { lat: number; lon: number } | null {
  const s = input.trim().replace(/[,;]/g, ' ').replace(/[°º˚]/g, ' ').replace(/[′’']/g, ' ').replace(/[″”"]/g, ' ').replace(/\s+/g, ' ');
  if (!s || !/\d/.test(s)) return null;
  if (/[a-df-mo-rt-vx-z]/i.test(s.replace(/\b[NSEW]\b/gi, ''))) return null; // other words: it is a place name, not a position
  const tokens = s.match(/[NSEW]|-?\d+(?:\.\d+)?/gi);
  if (!tokens) return null;

  // Split into two parts: each has numbers (degrees, optional minutes, optional seconds) and optionally a hemisphere letter.
  const parts: { nums: number[]; hemi: string | null }[] = [];
  let current: { nums: number[]; hemi: string | null } = { nums: [], hemi: null };
  let pending: string | null = null; // a letter that came first, as in "S 33.9 E 151.2"
  for (const t of tokens) {
    if (/^[NSEW]$/i.test(t)) {
      const letter = t.toUpperCase();
      if (current.nums.length && current.hemi === null) { current.hemi = letter; parts.push(current); current = { nums: [], hemi: null }; }
      else { if (current.nums.length) { parts.push(current); current = { nums: [], hemi: null }; } pending = letter; }
    } else {
      if (!current.nums.length && pending) { current.hemi = pending; pending = null; }
      current.nums.push(parseFloat(t));
    }
  }
  if (current.nums.length) parts.push(current);
  if (parts.length === 1 && parts[0].nums.length === 2 && parts[0].hemi === null) parts[0] = { nums: [parts[0].nums[0]], hemi: null }, parts.push({ nums: [tokens.map(Number).filter(Number.isFinite)[1]], hemi: null });
  if (parts.length !== 2) {
    // "57 47.4 152 24.4" with no letters: split the numbers in half.
    const all = tokens.filter((t) => !/^[NSEW]$/i.test(t)).map(Number);
    if (parts.length === 1 && !parts[0].hemi && [4, 6].includes(all.length)) {
      const h = all.length / 2;
      parts.splice(0, 1, { nums: all.slice(0, h), hemi: null }, { nums: all.slice(h), hemi: null });
    } else return null;
  }

  const value = (p: { nums: number[]; hemi: string | null }, hemiOk: string) => {
    const [d, m = 0, sec = 0] = p.nums;
    if (p.nums.length > 3 || m < 0 || m >= 60 || sec < 0 || sec >= 60) return null;
    let v = Math.abs(d) + m / 60 + sec / 3600;
    const negative = d < 0 || p.hemi === (hemiOk === 'lat' ? 'S' : 'W');
    if (negative) v = -v;
    return v;
  };
  // A letter says which is which. Without letters the first number is latitude.
  const isLat = (p: { hemi: string | null }) => p.hemi === 'N' || p.hemi === 'S';
  const isLon = (p: { hemi: string | null }) => p.hemi === 'E' || p.hemi === 'W';
  let [a, b] = parts;
  if (isLon(a) || isLat(b)) [a, b] = [b, a];
  if (isLat(a) && isLat(b)) return null;
  if (isLon(a) && isLon(b)) return null;
  const lat = value(a, 'lat'), lon = value(b, 'lon');
  if (lat === null || lon === null || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { lat, lon };
}

// "Nearest" list for a position: closest first, with distance and the compass bearing from the position.
export function nearestTo<T extends { coordinates: [number, number] | number[] }>(lat: number, lon: number, items: T[], limit = 3) {
  return items
    .map((item) => ({ item, nm: distanceNm(lat, lon, item.coordinates[0], item.coordinates[1]), bearing: bearingDeg(lat, lon, item.coordinates[0], item.coordinates[1]) }))
    .sort((a, b) => a.nm - b.nm)
    .slice(0, limit);
}

// Length for a map scale bar: the biggest "round" number of nautical miles that fits in maxMeters.
export function niceScaleNm(maxMeters: number): number {
  const maxNm = maxMeters / 1852;
  const steps = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
  let best = steps[0];
  for (const s of steps) if (s <= maxNm) best = s;
  return best;
}

export const formatHours = (hours: number) => {
  if (!Number.isFinite(hours) || hours <= 0) return '0 min';
  const total = Math.round(hours * 60);
  const h = Math.floor(total / 60), m = total % 60;
  return h ? `${h} h ${m} min` : `${m} min`;
};
