export interface FishingGround {
  id: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
  zoom: number;
  targetSpecies: string;
}

// Well-known fishing areas: an approximate center and what the area is known for, nothing more. Seasons, fleets and hazards are
// left out because they change and Dockline does not keep a source for them; the Regulations page has the checked seasons.
export const OFFSHORE_FISHING_GROUNDS: FishingGround[] = [
  { id: 'bering-sea-pollock', name: 'Bering Sea Outer Shelf', region: 'ALASKA', lat: 56.5, lon: -168.0, zoom: 8, targetSpecies: 'Pollock and Pacific cod' },
  { id: 'bristol-bay-flats', name: 'Bristol Bay (Kvichak & Nushagak)', region: 'ALASKA', lat: 58.65, lon: -158.45, zoom: 9, targetSpecies: 'Sockeye salmon' },
  { id: 'fairweather-grounds', name: 'Fairweather Grounds (Gulf of Alaska)', region: 'ALASKA', lat: 58.2, lon: -137.9, zoom: 9, targetSpecies: 'Halibut and sablefish' },
  { id: 'columbia-river-plume', name: 'Columbia River Mouth & Peacock Spit', region: 'PACIFIC NW', lat: 46.22, lon: -124.25, zoom: 11, targetSpecies: 'Dungeness crab, albacore and salmon' },
  { id: 'channel-islands-squid', name: 'Channel Islands', region: 'CALIFORNIA', lat: 34.02, lon: -119.85, zoom: 10, targetSpecies: 'Market squid, sardine and mackerel' },
  { id: 'georges-bank-scallop', name: 'Georges Bank & Cultivator Shoal', region: 'NEW ENGLAND', lat: 41.5, lon: -67.85, zoom: 9, targetSpecies: 'Sea scallops and groundfish' },
  { id: 'gulf-of-maine-wilkinson', name: 'Wilkinson Basin & Jeffreys Ledge', region: 'NEW ENGLAND', lat: 42.85, lon: -69.8, zoom: 10, targetSpecies: 'Lobster and groundfish' },
  { id: 'mississippi-canyon', name: 'Mississippi Canyon & Green Canyon', region: 'GULF OF MEXICO', lat: 28.5, lon: -89.8, zoom: 9, targetSpecies: 'Northern Gulf shrimp and reef fish' },
  { id: 'tortugas-pink-grounds', name: 'Dry Tortugas', region: 'FLORIDA', lat: 24.6, lon: -82.8, zoom: 10, targetSpecies: 'Pink shrimp and spiny lobster' },
];
