import type { Harbor } from '../data';

// A Google Maps search that opens on the harbor, so the results are the places around it and not a town with the same
// name somewhere else. (The plain ?api=1&query= form cannot be told where to look; the /search/<query>/@lat,lng,zoom form can.)
export function mapsSearchUrl(query: string, harbor: Pick<Harbor, 'name' | 'state' | 'coordinates'>, zoom = 15): string {
  const [lat, lng] = harbor.coordinates;
  // A place name often already says the town ("Petro Marine Kodiak"); don't say it twice.
  const named = query.toLowerCase().includes(harbor.name.toLowerCase());
  const q = `${query} ${named ? '' : harbor.name + ' '}${harbor.state}`.replace(/\s+/g, ' ').trim();
  return `https://www.google.com/maps/search/${encodeURIComponent(q)}/@${lat},${lng},${zoom}z`;
}

// What to look for on the map for a listed service. The built-in lists name what a harbor offers ("Diesel", "Travelift"),
// not who offers it, so the search asks Maps for the kind of business that does. Every fuel line points at the fuel dock.
const KIND_QUERY: Record<string, string> = {
  fuel: 'marine fuel dock',
  ice: 'ice plant',
  repair: 'boat repair',
  haulOut: 'boat haul out boatyard',
  showers: 'public showers harbor',
  moorage: 'boat harbor moorage',
  water: 'harbor fresh water',
};

const ALIASES: [RegExp, string][] = [
  [/aviation|avgas|jet/i, 'aviation fuel'],
  [/propane/i, 'propane'],
  [/ramp|launch/i, 'boat launch ramp'],
  [/deep.?water dock/i, 'deep water dock'],
  [/chandler|hardware|supplier|supplies/i, 'marine supply store'],
  [/provision/i, 'grocery store'],
  [/processing plant|cannery/i, 'seafood processing plant'],
  [/cold storage/i, 'cold storage'],
  [/bait/i, 'bait shop'],
];

const clean = (t: string) => t.replace(/\([^)]*\)/g, ' ').replace(/&/g, ' and ').replace(/\s+/g, ' ').trim();

// A named place (a dock, a business) wins. Otherwise the kind of service. The built-in items are short trade names, so they
// can narrow it (a Travelift, a Prop Shop, Hull Welding); a community note is a sentence, so it only picks the kind.
export function facilityQuery(kind: string, text: string, opts: { place?: string | null; builtIn?: boolean } = {}): string {
  if (opts.place && opts.place.trim()) return opts.place.trim();
  const base = KIND_QUERY[kind];
  if (opts.builtIn) {
    const alias = ALIASES.find(([re]) => re.test(text));
    if (alias) return alias[1];
    if (kind === 'repair' || kind === 'haulOut') return `${clean(text)} ${base}`.trim();
    return base ?? clean(text);
  }
  return base ?? clean(text).slice(0, 80);
}

export function facilityMapsUrl(harbor: Pick<Harbor, 'name' | 'state' | 'coordinates'>, kind: string, text: string, opts: { place?: string | null; builtIn?: boolean } = {}): string {
  return mapsSearchUrl(facilityQuery(kind, text, opts), harbor);
}
