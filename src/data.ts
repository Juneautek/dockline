import { LatLngTuple } from 'leaflet';
import { verifiedCrewLicensing } from './crewLicensing';
import { alaskaFisheries } from './alaskaFisheries';
import { washingtonFisheries } from './washingtonFisheries';
import { oregonFisheries } from './oregonFisheries';
import { californiaFisheries } from './californiaFisheries';
import { hawaiiFisheries } from './hawaiiFisheries';
import { texasFisheries } from './texasFisheries';
import { louisianaFisheries } from './louisianaFisheries';
import { mississippiFisheries } from './mississippiFisheries';
import { alabamaFisheries } from './alabamaFisheries';
import { floridaFisheries } from './floridaFisheries';
import { georgiaFisheries } from './georgiaFisheries';
import { southCarolinaFisheries } from './southCarolinaFisheries';
import { northCarolinaFisheries } from './northCarolinaFisheries';
import { virginiaFisheries } from './virginiaFisheries';
import { marylandFisheries } from './marylandFisheries';
import { delawareFisheries } from './delawareFisheries';
import { newJerseyFisheries } from './newJerseyFisheries';
import { newYorkFisheries } from './newYorkFisheries';
import { connecticutFisheries } from './connecticutFisheries';
import { rhodeIslandFisheries } from './rhodeIslandFisheries';
import { massachusettsFisheries } from './massachusettsFisheries';
import { newHampshireFisheries } from './newHampshireFisheries';
import { maineFisheries } from './maineFisheries';
import type { CrewLicensingInfo } from './crewLicensing';

export type { CrewLicensingInfo, CrewLicenseKind } from './crewLicensing';

export interface HarborFacilities {
  fuel?: string[];
  ice?: string[];
  repair?: string[];
  haulOut?: string[];
  other?: string[];
}

export interface Harbor {
  id: string;
  name: string;
  state: string;
  coordinates: LatLngTuple;
  description: string;
  primaryCatch: string[];
  images?: string[];
  facilities?: HarborFacilities;
  vhf?: string;
  processors?: string[];
}

export const harbors: Harbor[] = [
  // ALASKA
  { 
    id: 'dutch-harbor-ak', 
    name: 'Dutch Harbor', 
    state: 'AK', 
    coordinates: [53.8967, -166.5399], 
    description: 'The top fishing port in the US by volume. Known for its massive pollock and crab fisheries. Dutch Harbor is the primary operational base for the Bering Sea crab fleet and features extensive processing facilities.', 
    primaryCatch: ['Walleye Pollock', 'Snow Crab', 'King Crab', 'Pacific Cod'],
    images: [
      'https://images.unsplash.com/photo-1599839619722-39751411ea63?q=80&w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1544551763-46a013bb70d5?q=80&w=800&auto=format&fit=crop'
    ],
    facilities: {
      fuel: ['Diesel (High Volume)', 'Gasoline', 'Marine Fuel', 'Lube Oils'],
      ice: ['Block Ice', 'Flake Ice', 'Slush'],
      repair: ['Hull Welding (Alum/Steel)', 'Engine Rebuilds (CAT/Cummins)', 'Marine Electronics & Radar', 'Hydraulic Systems', 'Prop Shop'],
      haulOut: ['Travelift', 'Syncrolift', 'Drydock', 'Deep Water Docks'],
      other: ['Cold Storage', 'Processing Plant', 'Chandlery', 'Provisioning']
    },
    vhf: '16 / 09',
  },
  { 
    id: 'kodiak-ak', 
    name: 'Kodiak', 
    state: 'AK', 
    coordinates: [57.7900, -152.4072], 
    description: 'A major hub for Gulf of Alaska fisheries, including salmon, halibut, and groundfish. Kodiak boasts one of the largest and most diverse commercial fishing fleets in Alaska.', 
    primaryCatch: ['Salmon', 'Pacific Halibut', 'Pollock', 'Pacific Cod'],
    images: [
      'https://images.unsplash.com/photo-1580828369019-1813202851f1?q=80&w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1505672678657-cc7037095e60?q=80&w=800&auto=format&fit=crop'
    ],
    facilities: {
      fuel: ['Diesel', 'Gasoline'],
      ice: ['Flake Ice'],
      repair: ['Engine Repair', 'Marine Electronics Services', 'Net Mending Yards', 'Marine Hardware'],
      haulOut: ['Travelift', 'Drydocks'],
      other: ['Multiple Processing Plants', 'Provisioning']
    },
    vhf: '16 / 12',
  },
  { id: 'naknek-ak', name: 'Naknek', state: 'AK', coordinates: [58.7283, -157.0175], description: 'The heart of the Bristol Bay sockeye salmon fishery, the largest in the world.', primaryCatch: ['Sockeye Salmon'], facilities: {
      fuel: ['Diesel', 'Gasoline', 'Propane'],
      ice: ['Slush Ice', 'Block Ice'],
      repair: ['Outboard Mechanics', 'Fiberglass Repair', 'Marine Electronics & Avionics'],
      haulOut: ['Tractor-Trailer Launch', 'Gravel Ramps'],
      other: ['Cannery Services', 'Net Storage']
  } },
  { id: 'sitka-ak', name: 'Sitka', state: 'AK', coordinates: [57.0531, -135.3300], description: 'A premier port for troll-caught salmon, particularly Chinook and Coho.', primaryCatch: ['Chinook Salmon', 'Coho Salmon', 'Sablefish', 'Halibut'], facilities: {
      fuel: ['Diesel', 'Gasoline', 'Aviation Fuel'],
      ice: ['Flake', 'Crushed'],
      repair: ['Marine Diesel Repair', 'Aluminum Hull Repair', 'Basic Electronics Diagnostics'],
      haulOut: ['Travelift', 'Gridiron'],
      other: ['Troll Gear Suppliers', 'Processing Plants']
  } },
  { id: 'homer-ak', name: 'Homer', state: 'AK', coordinates: [59.6425, -151.5483], description: 'The "Halibut Fishing Capital of the World" and a major port for Cook Inlet salmon.', primaryCatch: ['Pacific Halibut', 'Salmon', 'Pacific Cod'], facilities: {
      fuel: ['Diesel (High Speed)', 'Gasoline'],
      ice: ['Block', 'Flake'],
      repair: ['Full Service Shipyard', 'Engine Re-powers', 'Advanced Sonar/Radar Repair'],
      haulOut: ['Marine Railway', 'Travelift'],
      other: ['Bait Shops', 'Cold Storage']
  } },
  { id: 'valdez-ak', name: 'Valdez', state: 'AK', coordinates: [61.1308, -146.3483], description: 'A key port in Prince William Sound, famous for massive pink salmon runs.', primaryCatch: ['Pink Salmon', 'Chum Salmon', 'Halibut'] },
  { id: 'cordova-ak', name: 'Cordova', state: 'AK', coordinates: [60.5428, -145.7575], description: 'The home of the famous Copper River salmon fishery.', primaryCatch: ['Sockeye Salmon', 'Chinook Salmon', 'Coho Salmon'] },
  { id: 'petersburg-ak', name: 'Petersburg', state: 'AK', coordinates: [56.8125, -132.9556], description: 'Known as "Little Norway," a major Southeast Alaska port for salmon, halibut, and crab.', primaryCatch: ['Salmon', 'Halibut', 'Dungeness Crab'] },
  { id: 'ketchikan-ak', name: 'Ketchikan', state: 'AK', coordinates: [55.3422, -131.6461], description: 'The "Salmon Capital of the World," serving the southern end of the Inside Passage.', primaryCatch: ['Salmon', 'Halibut', 'Geoduck'] },
  { id: 'seward-ak', name: 'Seward', state: 'AK', coordinates: [60.1042, -149.4422], description: 'A major ice-free port for Gulf of Alaska longliners and seiners.', primaryCatch: ['Halibut', 'Sablefish', 'Salmon'] },
  { id: 'juneau-ak', name: 'Juneau', state: 'AK', coordinates: [58.3019, -134.4197], description: 'The state capital and a significant hub for gillnetters and trollers.', primaryCatch: ['Salmon', 'Halibut', 'Crab'] },
  { id: 'dillingham-ak', name: 'Dillingham', state: 'AK', coordinates: [59.0397, -158.4675], description: 'A critical port on the western side of Bristol Bay for the summer sockeye run.', primaryCatch: ['Sockeye Salmon'] },
  { id: 'craig-ak', name: 'Craig', state: 'AK', coordinates: [55.4769, -133.1483], description: 'The largest town on Prince of Wales Island, heavily reliant on commercial fishing.', primaryCatch: ['Salmon', 'Halibut', 'Sea Cucumber'] },
  { id: 'yakutat-ak', name: 'Yakutat', state: 'AK', coordinates: [59.5469, -139.7272], description: 'An isolated but highly productive port for set net salmon and longline fisheries.', primaryCatch: ['Salmon', 'Halibut', 'Sablefish'] },

  // WASHINGTON
  { 
    id: 'seattle-wa', 
    name: 'Seattle', 
    state: 'WA', 
    coordinates: [47.6062, -122.3321], 
    description: 'Home port to the North Pacific distant-water fleet, including massive factory trawlers. Fishermen\'s Terminal in Seattle is a historic and vital hub for the Pacific Northwest commercial fishing industry.', 
    primaryCatch: ['Pollock', 'Pacific Whiting', 'Salmon', 'Crab'],
    images: [
      'https://images.unsplash.com/photo-1502175353174-a7a70e73b362?q=80&w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1542272201-b1ca555f8505?q=80&w=800&auto=format&fit=crop'
    ],
    facilities: {
      fuel: ['Diesel', 'Gasoline', 'Bunker Fuel'],
      ice: ['Block', 'Crushed', 'Flake'],
      repair: ['Drydocks', 'Marine Electronics Services', 'Engine', 'Hull Repair'],
      haulOut: ['Heavy Lift Cranes'],
      other: ["Fishermen's Terminal", 'Provisioning', 'Cold Storage']
    },
    vhf: '16 / 14',
  },
  { 
    id: 'bellingham-wa', 
    name: 'Bellingham', 
    state: 'WA', 
    coordinates: [48.7519, -122.4787], 
    description: 'A massive staging port for vessels heading north to fish in Alaskan waters.', 
    primaryCatch: ['Salmon', 'Crab', 'Halibut'],
    images: [
      'https://images.unsplash.com/photo-1544551763-46a013bb70d5?q=80&w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1590165482156-f56f1dc77c90?q=80&w=800&auto=format&fit=crop'
    ],
    facilities: {
      fuel: ['Diesel', 'Gasoline', 'Marine Fuel'],
      ice: ['Flake', 'Crushed Ice'],
      repair: ['Marine Services', 'Engine Repair', 'Marine Electronics'],
      haulOut: ['Travelift', 'Dry Storage'],
      other: ['Net Making', 'Cold Storage', 'Moorage']
    },
  },
  { 
    id: 'westport-wa', 
    name: 'Westport', 
    state: 'WA', 
    coordinates: [46.8901, -124.1034], 
    description: 'The largest coastal fishing port in Washington, known for crab, salmon, and albacore.', 
    primaryCatch: ['Dungeness Crab', 'Salmon', 'Albacore Tuna'],
    images: [
      'https://images.unsplash.com/photo-1599839619722-39751411ea63?q=80&w=800&auto=format&fit=crop'
    ],
    facilities: {
      fuel: ['Marine Fuel', 'Diesel'],
      ice: ['Block Ice', 'Flake Ice'],
      repair: ['Shipyard', 'Fiberglass Repair', 'Welding'],
      haulOut: ['Marina Crane', 'Travelift'],
      other: ['Bait Shop', 'Fishermen\'s Boardwalk']
    },
  },
  { 
    id: 'ilwaco-wa', 
    name: 'Ilwaco', 
    state: 'WA', 
    coordinates: [46.3076, -124.0418], 
    description: 'Located at the mouth of the Columbia River, a major hub for the coastal fleet.', 
    primaryCatch: ['Dungeness Crab', 'Salmon', 'Albacore Tuna'],
    images: [
      'https://images.unsplash.com/photo-1510427357492-4f3cb0750c18?q=80&w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1544526226-d4568090fea4?q=80&w=800&auto=format&fit=crop'
    ],
    facilities: {
      fuel: ['Diesel', 'Gasoline'],
      ice: ['Flake', 'Crushed'],
      repair: ['Marine Diesel Repair', 'Fiberglass', 'Hull Repair'],
      haulOut: ['Travelift', 'Crane Service'],
      other: ['Bait', 'Gear Storage', 'Provisioning']
    },
    vhf: '16 / 09',
  },
  { id: 'neah-bay-wa', name: 'Neah Bay', state: 'WA', coordinates: [48.3681, -124.6250], description: 'A vital port on the Makah Reservation at the northwestern tip of the contiguous US.', primaryCatch: ['Salmon', 'Halibut', 'Groundfish'] },

  // OREGON
  { 
    id: 'newport-or', 
    name: 'Newport', 
    state: 'OR', 
    coordinates: [44.6368, -124.0535], 
    description: 'A major hub for the Dungeness crab and Pacific whiting fleets.', 
    primaryCatch: ['Dungeness Crab', 'Pacific Whiting', 'Pink Shrimp'],
    images: [
      'https://images.unsplash.com/photo-1589988225091-88fc7c0ddc29?q=80&w=800&auto=format&fit=crop'
    ],
    facilities: {
      fuel: ['Marine Fuel', 'High Speed Diesel Pump'],
      ice: ['Commercial Ice Plant', 'Flake Ice'],
      repair: ['Port of Newport Shipyard', 'Marine Electronics'],
      haulOut: ['Travelift'],
      other: ['Commercial Moorage', 'Gear Storage']
    },
  },
  { 
    id: 'astoria-or', 
    name: 'Astoria', 
    state: 'OR', 
    coordinates: [46.1879, -123.8313], 
    description: 'Located at the mouth of the Columbia River, a major port for salmon, crab, and groundfish.', 
    primaryCatch: ['Salmon', 'Dungeness Crab', 'Albacore Tuna'],
    images: [
      'https://images.unsplash.com/photo-1502175353174-a7a70e73b362?q=80&w=800&auto=format&fit=crop'
    ],
    facilities: {
      fuel: ['Diesel', 'Gasoline'],
      ice: ['Block Ice'],
      repair: ['Marine Diesel Services', 'Net Mending'],
      haulOut: ['Travelift', 'Boatyard'],
      other: ['Bait', 'Cold Storage']
    },
  },
  { id: 'coos-bay-or', name: 'Coos Bay', state: 'OR', coordinates: [43.3665, -124.2179], description: 'The largest deep-draft coastal harbor between San Francisco and Puget Sound.', primaryCatch: ['Dungeness Crab', 'Pink Shrimp', 'Groundfish'] },
  { id: 'brookings-or', name: 'Brookings', state: 'OR', coordinates: [42.0526, -124.2839], description: 'A highly productive port near the California border, heavily reliant on crab and salmon.', primaryCatch: ['Dungeness Crab', 'Salmon', 'Pink Shrimp'] },
  { id: 'winchester-bay-or', name: 'Winchester Bay', state: 'OR', coordinates: [43.6776, -124.1751], description: 'A smaller but active port known for its access to the Umpqua River and ocean fisheries.', primaryCatch: ['Salmon', 'Crab', 'Albacore Tuna'] },

  // CALIFORNIA
  { id: 'san-diego-ca', name: 'San Diego', state: 'CA', coordinates: [32.7157, -117.1611], description: 'Once the tuna capital of the world, still a major port for urchin, lobster, and pelagic species.', primaryCatch: ['Sea Urchin', 'Spiny Lobster', 'Swordfish', 'Tuna'] },
  { id: 'san-francisco-ca', name: 'San Francisco', state: 'CA', coordinates: [37.7749, -122.4194], description: 'A historic port with a diverse fleet targeting crab, salmon, and coastal pelagics.', primaryCatch: ['Dungeness Crab', 'Salmon', 'Herring'] },
  { id: 'monterey-ca', name: 'Monterey', state: 'CA', coordinates: [36.6002, -121.8947], description: 'Famous for its historic Cannery Row, still an active port for squid and coastal species.', primaryCatch: ['Market Squid', 'Sardines', 'Dungeness Crab'] },
  { id: 'eureka-ca', name: 'Eureka', state: 'CA', coordinates: [40.8021, -124.1637], description: 'The largest deep-water port between SF and Coos Bay, a major hub for the North Coast fleet.', primaryCatch: ['Dungeness Crab', 'Pink Shrimp', 'Groundfish'] },
  { id: 'san-pedro-ca', name: 'San Pedro', state: 'CA', coordinates: [33.7358, -118.2923], description: 'Part of the Port of Los Angeles, a massive hub for the coastal pelagic fleet.', primaryCatch: ['Market Squid', 'Pacific Sardine', 'Tuna'] },
  { id: 'morro-bay-ca', name: 'Morro Bay', state: 'CA', coordinates: [35.3658, -120.8499], description: 'A picturesque Central Coast port with a resilient groundfish and crab fleet.', primaryCatch: ['Groundfish', 'Dungeness Crab', 'Spot Prawn'] },
  { id: 'crescent-city-ca', name: 'Crescent City', state: 'CA', coordinates: [41.7558, -124.2026], description: 'The northernmost port in California, highly dependent on the Dungeness crab fishery.', primaryCatch: ['Dungeness Crab', 'Pink Shrimp', 'Groundfish'] },

  // HAWAII
  { id: 'honolulu-hi', name: 'Honolulu', state: 'HI', coordinates: [21.3069, -157.8583], description: 'The center of the US Pacific pelagic longline fishery.', primaryCatch: ['Bigeye Tuna', 'Yellowfin Tuna', 'Swordfish', 'Mahi Mahi'] },
  { id: 'hilo-hi', name: 'Hilo', state: 'HI', coordinates: [19.7241, -155.0868], description: 'A major port on the Big Island for local and pelagic fisheries.', primaryCatch: ['Tuna', 'Swordfish', 'Mahi Mahi', 'Ono'] },

  // GULF COAST (TX, LA, MS, AL, FL West)
  { id: 'empire-venice-la', name: 'Empire-Venice', state: 'LA', coordinates: [29.2741, -89.3534], description: 'A critical port for the Gulf of Mexico menhaden and shrimp fisheries.', primaryCatch: ['Menhaden', 'Shrimp', 'Oysters'] },
  { id: 'cameron-la', name: 'Cameron', state: 'LA', coordinates: [29.7977, -93.3250], description: 'A massive volume port, primarily driven by the Gulf menhaden reduction fishery.', primaryCatch: ['Menhaden', 'Shrimp'] },
  { id: 'dulac-la', name: 'Dulac', state: 'LA', coordinates: [29.3855, -90.7156], description: 'A major hub for the Louisiana shrimp fleet.', primaryCatch: ['Shrimp', 'Oysters', 'Blue Crab'] },
  { id: 'port-fourchon-la', name: 'Port Fourchon', state: 'LA', coordinates: [29.1055, -90.1945], description: 'Known for oil and gas, but also a significant commercial fishing and charter hub.', primaryCatch: ['Shrimp', 'Snapper', 'Grouper'] },
  { id: 'galveston-tx', name: 'Galveston', state: 'TX', coordinates: [29.3013, -94.7977], description: 'A major Texas port for the Gulf shrimp fleet and reef fish.', primaryCatch: ['Brown Shrimp', 'White Shrimp', 'Red Snapper'] },
  { id: 'port-arthur-tx', name: 'Port Arthur', state: 'TX', coordinates: [29.8850, -93.9399], description: 'A high-volume port heavily reliant on the menhaden fishery.', primaryCatch: ['Menhaden', 'Shrimp'] },
  { id: 'brownsville-tx', name: 'Brownsville', state: 'TX', coordinates: [25.9017, -97.4975], description: 'The southernmost port in Texas, home to a large offshore shrimp fleet.', primaryCatch: ['Brown Shrimp', 'Pink Shrimp'] },
  { id: 'pascagoula-ms', name: 'Pascagoula', state: 'MS', coordinates: [30.3658, -88.5561], description: 'A major industrial and commercial fishing port in Mississippi.', primaryCatch: ['Menhaden', 'Shrimp', 'Oysters'] },
  { id: 'bayou-la-batre-al', name: 'Bayou La Batre', state: 'AL', coordinates: [30.4035, -88.2485], description: 'The "Seafood Capital of Alabama," famous for its shipbuilding and shrimp fleet.', primaryCatch: ['Shrimp', 'Oysters', 'Blue Crab'] },
  { id: 'apalachicola-fl', name: 'Apalachicola', state: 'FL', coordinates: [29.7258, -84.9833], description: 'Historically famous for oysters, now a major port for Gulf shrimp and finfish.', primaryCatch: ['Shrimp', 'Oysters', 'Mullet'] },
  { id: 'madeira-beach-fl', name: 'Madeira Beach', state: 'FL', coordinates: [27.7975, -82.7954], description: 'The "Grouper Capital of the World," a major hub for the Gulf reef fish fishery.', primaryCatch: ['Red Grouper', 'Gag Grouper', 'Red Snapper'] },
  { id: 'key-west-fl', name: 'Key West', state: 'FL', coordinates: [24.5551, -81.7800], description: 'The southernmost city, a massive hub for highly lucrative trap fisheries.', primaryCatch: ['Spiny Lobster', 'Stone Crab', 'Pink Shrimp'] },

  // SOUTH ATLANTIC (FL East, GA, SC, NC)
  { id: 'darien-ga', name: 'Darien', state: 'GA', coordinates: [31.3702, -81.4339], description: 'A historic coastal Georgia town reliant on the Atlantic shrimp and crab fisheries.', primaryCatch: ['White Shrimp', 'Blue Crab'] },
  { id: 'charleston-sc', name: 'Charleston', state: 'SC', coordinates: [32.7765, -79.9311], description: 'A major South Carolina port for shrimp, crab, and offshore reef fish.', primaryCatch: ['Shrimp', 'Blue Crab', 'Snapper', 'Grouper'] },
  { id: 'beaufort-sc', name: 'Beaufort', state: 'SC', coordinates: [32.4316, -80.6698], description: 'A key Lowcountry port for the local shrimp and oyster fleets.', primaryCatch: ['Shrimp', 'Oysters', 'Blue Crab'] },
  { id: 'wanchese-nc', name: 'Wanchese', state: 'NC', coordinates: [35.8427, -75.6371], description: 'A massive seafood hub on Roanoke Island serving the Outer Banks fleet.', primaryCatch: ['Summer Flounder', 'Blue Crab', 'Shrimp', 'Tuna'] },
  { id: 'beaufort-nc', name: 'Beaufort', state: 'NC', coordinates: [34.7182, -76.6638], description: 'A historic port with a diverse fleet targeting both inshore and offshore species.', primaryCatch: ['Menhaden', 'Snapper', 'Grouper', 'Shrimp'] },

  // MID-ATLANTIC (VA, MD, DE, NJ, NY)
  { id: 'reedville-va', name: 'Reedville', state: 'VA', coordinates: [37.8407, -76.2754], description: 'A major port for the Atlantic menhaden reduction fishery.', primaryCatch: ['Menhaden'] },
  { id: 'hampton-roads-va', name: 'Hampton Roads', state: 'VA', coordinates: [36.9508, -76.4114], description: 'A massive maritime hub with significant commercial fishing operations.', primaryCatch: ['Blue Crab', 'Oysters', 'Summer Flounder', 'Croaker'] },
  { id: 'ocean-city-md', name: 'Ocean City', state: 'MD', coordinates: [38.3365, -75.0849], description: 'Maryland\'s primary ocean port, known for surf clams and offshore finfish.', primaryCatch: ['Surf Clams', 'Ocean Quahogs', 'Black Sea Bass'] },
  { id: 'crisfield-md', name: 'Crisfield', state: 'MD', coordinates: [37.9804, -75.8504], description: 'The "Seafood Capital of the World," historically the center of the Chesapeake Bay crab industry.', primaryCatch: ['Blue Crab', 'Oysters', 'Striped Bass'] },
  { id: 'cape-may-nj', name: 'Cape May-Wildwood', state: 'NJ', coordinates: [38.9351, -74.9060], description: 'A major East Coast port known for squid, mackerel, and butterfish.', primaryCatch: ['Squid', 'Sea Scallops', 'Summer Flounder', 'Black Sea Bass'] },
  { id: 'barnegat-light-nj', name: 'Barnegat Light', state: 'NJ', coordinates: [39.7610, -74.1065], description: 'Home to a massive fleet of scallop dredgers and pelagic longliners.', primaryCatch: ['Sea Scallops', 'Swordfish', 'Tuna', 'Monkfish'] },
  { id: 'montauk-ny', name: 'Montauk', state: 'NY', coordinates: [41.0359, -71.9545], description: 'The largest commercial fishing port in New York, located at the tip of Long Island.', primaryCatch: ['Squid', 'Tilefish', 'Summer Flounder', 'Scup'] },
  { id: 'hampton-bays-ny', name: 'Hampton Bays', state: 'NY', coordinates: [40.8687, -72.5198], description: 'A major Long Island port for both inshore and offshore commercial fleets.', primaryCatch: ['Squid', 'Scup', 'Black Sea Bass', 'Fluke'] },

  // NEW ENGLAND (CT, RI, MA, NH, ME)
  { id: 'stonington-ct', name: 'Stonington', state: 'CT', coordinates: [41.3362, -71.9051], description: 'Connecticut\'s only remaining dedicated commercial fishing fleet.', primaryCatch: ['Sea Scallops', 'Winter Flounder', 'Squid', 'Monkfish'] },
  { id: 'point-judith-ri', name: 'Point Judith', state: 'RI', coordinates: [41.3622, -71.4820], description: 'A major New England port known for its squid and groundfish fleets.', primaryCatch: ['Longfin Squid', 'Summer Flounder', 'Scup', 'Monkfish'] },
  { id: 'new-bedford-ma', name: 'New Bedford', state: 'MA', coordinates: [41.6362, -70.9342], description: 'The highest-value fishing port in the US, primarily driven by the sea scallop industry.', primaryCatch: ['Sea Scallops', 'Atlantic Cod', 'Haddock', 'Flounder'] },
  { id: 'gloucester-ma', name: 'Gloucester', state: 'MA', coordinates: [42.6159, -70.6620], description: 'America\'s oldest seaport, still a vital hub for groundfish and lobster.', primaryCatch: ['American Lobster', 'Atlantic Cod', 'Haddock'] },
  { id: 'chatham-ma', name: 'Chatham', state: 'MA', coordinates: [41.6820, -69.9598], description: 'A major Cape Cod port known for its day-boat fleet targeting groundfish and dogfish.', primaryCatch: ['Spiny Dogfish', 'Skates', 'Atlantic Cod', 'Lobster'] },
  { id: 'provincetown-ma', name: 'Provincetown', state: 'MA', coordinates: [42.0584, -70.1786], description: 'Located at the tip of Cape Cod, a historic port for lobster and sea scallops.', primaryCatch: ['American Lobster', 'Sea Scallops', 'Bluefin Tuna'] },
  { id: 'portsmouth-nh', name: 'Portsmouth', state: 'NH', coordinates: [43.0718, -70.7626], description: 'New Hampshire\'s primary commercial fishing port.', primaryCatch: ['American Lobster', 'Groundfish', 'Northern Shrimp'] },
  { id: 'portland-me', name: 'Portland', state: 'ME', coordinates: [43.6591, -70.2568], description: 'A historic port heavily reliant on the American lobster fishery and groundfish.', primaryCatch: ['American Lobster', 'Atlantic Herring', 'Monkfish'] },
  { id: 'stonington-me', name: 'Stonington', state: 'ME', coordinates: [44.1562, -68.6667], description: 'The highest-value lobster port in the United States.', primaryCatch: ['American Lobster', 'Crab', 'Scallops'] },
  { id: 'rockland-me', name: 'Rockland', state: 'ME', coordinates: [44.1037, -69.1089], description: 'A major mid-coast Maine port for lobster and herring.', primaryCatch: ['American Lobster', 'Atlantic Herring'] },
  { id: 'vinalhaven-me', name: 'Vinalhaven', state: 'ME', coordinates: [44.0495, -68.8329], description: 'An island community entirely dependent on the American lobster fishery.', primaryCatch: ['American Lobster'] },
  { id: 'bar-harbor-me', name: 'Bar Harbor', state: 'ME', coordinates: [44.3876, -68.2039], description: 'A major Downeast port balancing heavy tourism with a massive lobster fleet.', primaryCatch: ['American Lobster', 'Scallops'] },
  { id: 'jonesport-me', name: 'Jonesport', state: 'ME', coordinates: [44.5334, -67.5961], description: 'A traditional Downeast Maine fishing village.', primaryCatch: ['American Lobster', 'Urchins', 'Scallops'] },

  // GREAT LAKES
  { id: 'traverse-city-mi', name: 'Traverse City', state: 'MI', coordinates: [44.7631, -85.6206], description: 'A hub for the Great Lakes commercial whitefish fishery.', primaryCatch: ['Lake Whitefish', 'Lake Trout', 'Chubs'] },
  { id: 'green-bay-wi', name: 'Green Bay', state: 'WI', coordinates: [44.5192, -88.0198], description: 'A major port for the Lake Michigan commercial fishery.', primaryCatch: ['Lake Whitefish', 'Yellow Perch', 'Walleye'] }
];

export interface Job {
  isSample?: boolean; // built-in example content, not a real person or listing
  id: string;
  authorId?: string;
  captainName: string;
  boatName: string;
  harborId: string;
  title: string;
  description: string;
  pay: string;
  postedAt: string;
  captainRating: number;
  captainReviews: number;
  captainPhone?: string;
  hideCaptainPhone?: boolean;
  imageUrl?: string;
  position?: string;
  fishery?: string;
  gear?: string;
  seasonStart?: string;
  tripLength?: string;
  openings?: number;
  status?: 'open' | 'filled' | 'closed' | 'expired';
}

export const jobs: Job[] = [
  {
    id: 'sample-job-1',
    isSample: true,
    captainName: 'Ahab',
    boatName: 'Pequod',
    harborId: 'new-bedford-ma',
    title: 'Experienced Scallop Deckhand',
    description: 'Looking for a solid decky for the upcoming Atlantic sea scallop season. Must have offshore experience, able to run watches and work fast on the shucking line. Excellent boat share and top-tier gear.',
    pay: '8% Share',
    postedAt: new Date(Date.now() - 86400000).toISOString(),
    captainRating: 4.8,
    captainReviews: 12
  },
  {
    id: 'sample-job-2',
    isSample: true,
    captainName: 'Dale Marston',
    boatName: 'Arctic Dawn',
    harborId: 'dutch-harbor-ak',
    title: 'Crab Baiter / Deckhand',
    description: 'Bering Sea crab. Long hours, freezing spray, high physical demand. Looking for team-first deckhands who can handle pots and bait stations safely. Must hold valid ADF&G crew license.',
    pay: '2.5% Share',
    postedAt: new Date(Date.now() - 172800000).toISOString(),
    captainRating: 4.9,
    captainReviews: 84
  },
  {
    id: 'sample-job-3',
    isSample: true,
    captainName: 'David Campbell',
    boatName: 'Sea Rover',
    harborId: 'naknek-ak',
    title: 'Bristol Bay Drift Gillnet Deckhand',
    description: 'Seeking hungry deckhand for June/July Bristol Bay sockeye run. Fast-paced picking, RSW maintenance, and net repair experience preferred. Competitive crew percentage.',
    pay: '10-12% Share',
    postedAt: new Date(Date.now() - 259200000).toISOString(),
    captainRating: 5.0,
    captainReviews: 19
  },
  {
    id: 'sample-job-4',
    isSample: true,
    captainName: 'Mike Sullivan',
    boatName: 'Pacific Pride',
    harborId: 'newport-or',
    title: 'Dungeness Crab & Tuna Lead Deckhand',
    description: 'Winter Dungeness crab followed by summer Albacore tuna troll. 58ft steel combo boat. Looking for an experienced block puller and bleed/ice handler. Drug-free vessel.',
    pay: '8.5% Share',
    postedAt: new Date(Date.now() - 345600000).toISOString(),
    captainRating: 4.9,
    captainReviews: 31
  },
  {
    id: 'sample-job-5',
    isSample: true,
    captainName: 'Bobby Chen',
    boatName: 'Gulf Star',
    harborId: 'galveston-tx',
    title: 'Offshore Shrimp Trawler Striker',
    description: '21-day Gulf brown shrimp trips. Looking for experienced striker/rigger to operate doors, sorting tables, and freezer hold brine tanks. Steady trip guarantee + box bonus.',
    pay: '$4,200/Trip + Bonus',
    postedAt: new Date(Date.now() - 432000000).toISOString(),
    captainRating: 4.7,
    captainReviews: 24
  },
  {
    id: 'sample-job-6',
    isSample: true,
    captainName: 'Karl Johansen',
    boatName: 'Kodiak Queen',
    harborId: 'kodiak-ak',
    title: 'Halibut & Blackcod Longline Roller Hand',
    description: 'Gulf of Alaska IFQ halibut and sablefish longliner. Must know snap-gear/autoline setups, hook straightening, and bleeding. Strict safety drill compliance on board.',
    pay: '7.0% Share',
    postedAt: new Date(Date.now() - 518400000).toISOString(),
    captainRating: 4.9,
    captainReviews: 42
  }
];

export interface CrewProfile {
  isSample?: boolean; // built-in example content, not a real person or listing
  id: string;
  authorId?: string;
  name: string;
  experience: string;
  location: string;
  willingToTravel: boolean;
  availableFrom?: string;
  availableDate?: string;
  personalGear?: string;
  roles?: string[];
  bio: string;
  avatar?: string;
  hasResume?: boolean;
  // Legacy: older profiles may still carry the resume here until their owner opens the Hub (migrated to a private doc).
  resumeUrl?: string;
  resumeFileName?: string | null;
  skills: string[];
  certifications?: string[];
  references?: string;
  preferredFishingMethods?: string[];
  rating: number;
  reviews: number;
  postedAt?: string;
  updatedAt?: string;
  isActive?: boolean;
}

export const crewProfiles: CrewProfile[] = [
  {
    id: 'sample-crew-1',
    isSample: true,
    name: 'Jack Thompson',
    experience: '5+ YEARS',
    location: 'Dutch Harbor, AK',
    willingToTravel: true,
    bio: 'Spent the last 5 years longlining and pot fishing in the Bering Sea and Gulf of Alaska. Hard worker, know how to fix hydraulic lines and diesel blocks. Looking for a high-production boat.',
    skills: ['LONGLINING', 'NET MENDING', 'DIESEL MECHANIC'],
    certifications: ['CPR', 'STCW-95', 'AMSEA Drill Conductor'],
    roles: ['DECKHAND', 'DIESEL MECHANIC'],
    preferredFishingMethods: ['Longline', 'Pot Fishing'],
    rating: 4.9,
    reviews: 14,
    availableFrom: new Date().toISOString()
  },
  {
    id: 'sample-crew-2',
    isSample: true,
    name: 'Elena Rostova',
    experience: '3-5 YEARS',
    location: 'Kodiak, AK',
    willingToTravel: true,
    bio: 'Experienced salmon seiner skiff driver and crane operator. Fast on deck, safety-oriented, and experienced with fish pumps and deck machinery. Hold USCG Master 100-Ton license.',
    skills: ['SEINE SKIFF DRIVER', 'CRANE OPERATOR', 'DECKBOSS', 'HYDRAULICS'],
    certifications: ['USCG 100-Ton Master', 'AMSEA Drill Conductor', 'CPR'],
    roles: ['RELIEF SKIPPER', 'DECKBOSS'],
    preferredFishingMethods: ['Purse Seine', 'Gillnet'],
    rating: 5.0,
    reviews: 22,
    availableFrom: new Date().toISOString()
  },
  {
    id: 'sample-crew-3',
    isSample: true,
    name: 'Mateo Silva',
    experience: '5+ YEARS',
    location: 'New Bedford, MA',
    willingToTravel: false,
    bio: 'Fastest shucker in Fairhaven. 7 years on offshore scallop dredgers. Experienced watchstander, winch maintenance, and catch sorting in heavy weather.',
    skills: ['SCALLOP SHUCKING', 'WATCHSTANDER', 'WINCH MAINTENANCE', 'DECKHAND'],
    certifications: ['STCW-95', 'Medic First Aid'],
    roles: ['DECKHAND', 'SPECIALIST'],
    preferredFishingMethods: ['Dredge', 'Trawl'],
    rating: 4.8,
    reviews: 19,
    availableFrom: new Date().toISOString()
  },
  {
    id: 'sample-crew-4',
    isSample: true,
    name: 'Travis "Bull" Guidry',
    experience: '5+ YEARS',
    location: 'Galveston, TX',
    willingToTravel: true,
    bio: 'Gulf shrimper born and raised. Trawl doors, net sewing, brine freezer management, and Caterpillar 3408 upkeep. Ready to work immediately on any serious boat.',
    skills: ['TRAWL RIGGING', 'CAT DIESEL UPKEEP', 'NET SEWING', 'FREEZER BRINE'],
    certifications: ['TWIC', 'OSHA Marine Safety', 'CPR'],
    roles: ['ENGINEER', 'DECKHAND'],
    preferredFishingMethods: ['Otter Trawl', 'Skimmer Trawl'],
    rating: 4.9,
    reviews: 16,
    availableFrom: new Date().toISOString()
  },
  {
    id: 'sample-crew-5',
    isSample: true,
    name: 'Cody MacIntyre',
    experience: '1-3 YEARS',
    location: 'Newport, OR',
    willingToTravel: true,
    bio: 'Young, energetic, and drug-free deckhand with 2 seasons on West Coast Dungeness crab pots and summer albacore troll. Quick learner on the crab block.',
    skills: ['CRAB BLOCK PULLER', 'COILER', 'ALBACORE BLEED & SLUSH'],
    certifications: ['ODFW Deckhand Permit', 'First Aid / CPR'],
    roles: ['DECKHAND'],
    preferredFishingMethods: ['Pot Fishing', 'Troll'],
    rating: 4.7,
    reviews: 9,
    availableFrom: new Date().toISOString()
  },
  {
    id: 'sample-crew-6',
    isSample: true,
    name: 'Hannah Sterling',
    experience: '3-5 YEARS',
    location: 'Gloucester, MA',
    willingToTravel: true,
    bio: 'Commercial gillnetter and hook-and-line harvester. Experienced with groundfish gutting, icing to market standard, and net hauling. Responsible and detail oriented.',
    skills: ['GILLNETTING', 'HOOK & LINE', 'ONBOARD PROCESSING', 'ICING'],
    certifications: ['NEFMC Certified', 'STCW-95', 'CPR'],
    roles: ['DECKHAND'],
    preferredFishingMethods: ['Gillnet', 'Hook & Line'],
    rating: 4.9,
    reviews: 18,
    availableFrom: new Date().toISOString()
  }
];

export interface DepartmentInfo {
  name: string;
  websiteUrl: string;
  licensingUrl: string;
  contactInfo: string;
  importantNotices: string[];
}

export interface Fishery {
  species: string;
  season: string;
  activeMonths?: number[]; // Months 1-12
  peakMonths?: number[];   // Months 1-12
  gearType?: string;
  regulatoryBody: string;
  description: string;
  status: string;
  limitations?: string;
  reportingRequirements?: string;
  // Set only when the entry was checked against the managing agency's own rules.
  source?: { label: string; url: string };
  checkedOn?: string; // YYYY-MM-DD
}

export interface RegulationData {
  department: DepartmentInfo;
  crewLicensing?: CrewLicensingInfo;
  fisheries: Fishery[];
  lastUpdated?: number;
}

export const preloadedRegulations: Record<string, RegulationData> = {
  Alaska: {



    department: {
      name: "Alaska Department of Fish and Game (ADF&G) - Division of Commercial Fisheries",
      websiteUrl: "https://www.adfg.alaska.gov/index.cfm?adfg=fishingcommercial.main",
      licensingUrl: "https://www.adfg.alaska.gov/index.cfm?adfg=license.main",
      contactInfo: "(907) 465-2376 (licensing)",
      importantNotices: [
        "Seasons, quotas and gear rules change every year, often by emergency order or in-season notice. Check the agency's current notices before you fish.",
        "Federal permits and reporting (NOAA Fisheries) apply on top of state rules in many fisheries, especially offshore.",
        "Each fishery below was checked against ADF&G's regulation booklets or the federal groundfish rules, and names its source."
]
    },
    
    fisheries: alaskaFisheries
  },
  Washington: {



    department: {
      name: "Washington Department of Fish and Wildlife (WDFW) - Commercial Fisheries",
      websiteUrl: "https://wdfw.wa.gov/fishing/commercial",
      licensingUrl: "https://wdfw.wa.gov/licenses/commercial",
      contactInfo: "See the agency website",
      importantNotices: [
        "Seasons, quotas and gear rules change every year, often by emergency order or in-season notice. Check the agency's current notices before you fish.",
        "Federal permits and reporting (NOAA Fisheries) apply on top of state rules in many fisheries, especially offshore.",
        "Each fishery below was checked against the Washington Administrative Code (Title 220) or the federal rules, and names its source. Most seasons open by emergency rule, so check WDFW's current notices."
]
    },
    
    fisheries: washingtonFisheries
  },
  Oregon: {



    department: {
      name: "Oregon Department of Fish and Wildlife (ODFW) - Marine Resources Program",
      websiteUrl: "https://www.dfw.state.or.us/fish/commercial/",
      licensingUrl: "https://www.dfw.state.or.us/fish/commercial/licenses_limited_entry.asp",
      contactInfo: "See the agency website",
      importantNotices: [
        "Seasons, quotas and gear rules change every year, often by emergency order or in-season notice. Check the agency's current notices before you fish.",
        "Federal permits and reporting (NOAA Fisheries) apply on top of state rules in many fisheries, especially offshore.",
        "Each fishery below was checked against the Oregon Administrative Rules (chapter 635) or the federal rules, and names its source. Several limits are set by temporary rule each year, so check ODFW's current notices."
]
    },
    
    fisheries: oregonFisheries
  },
  California: {



    department: {
      name: "California Department of Fish and Wildlife (CDFW) - Marine Region",
      websiteUrl: "https://wildlife.ca.gov/Fishing/Commercial",
      licensingUrl: "https://wildlife.ca.gov/Licensing/Commercial-Fishing",
      contactInfo: "(916) 928-5822 (licensing)",
      importantNotices: [
        "Seasons, quotas and gear rules change every year, often by emergency order or in-season notice. Check the agency's current notices before you fish.",
        "Federal permits and reporting (NOAA Fisheries) apply on top of state rules in many fisheries, especially offshore.",
        "Each fishery below was checked against Title 14 of the California Code of Regulations or CDFW's own season calendar, and names its source. Dungeness crab seasons can be delayed or changed by the Director, so check CDFW's current notices."
]
    },
    
    fisheries: californiaFisheries
  },
  Hawaii: {



    department: {
      name: "Hawaii Department of Land and Natural Resources (DLNR) - Division of Aquatic Resources (DAR)",
      websiteUrl: "https://dlnr.hawaii.gov/dar/fishing/commercial-fishing/",
      licensingUrl: "https://dlnr.hawaii.gov/dar/licenses-and-permits/commercial-marine-license/",
      contactInfo: "See the agency website",
      importantNotices: [
        "Seasons, quotas and gear rules change every year, often by emergency order or in-season notice. Check the agency's current notices before you fish.",
        "Federal permits and reporting (NOAA Fisheries) apply on top of state rules in many fisheries, especially offshore.",
        "Each fishery below was checked against the Hawaii Administrative Rules, Title 13, or the federal rules, and names its source. DAR's copies of the rules are marked unofficial, so confirm with DAR before you rely on a number."
]
    },
    
    fisheries: hawaiiFisheries
  },
  Texas: {



    department: {
      name: "Texas Parks and Wildlife Department (TPWD) - Coastal Fisheries Division",
      websiteUrl: "https://tpwd.texas.gov/fishboat/fish/commercial/",
      licensingUrl: "https://tpwd.texas.gov/business/licenses/public/commercial/",
      contactInfo: "See the agency website",
      importantNotices: [
        "Seasons, quotas and gear rules change every year, often by emergency order or in-season notice. Check the agency's current notices before you fish.",
        "Federal permits and reporting (NOAA Fisheries) apply on top of state rules in many fisheries, especially offshore.",
        "Each fishery below was checked against Title 31 of the Texas Administrative Code (chapters 57 and 58) or the federal rules, and names its source. Shrimp closures can be changed on short notice, so check TPWD's current announcements."
]
    },
    
    fisheries: texasFisheries
  },
  Louisiana: {



    department: {
      name: "Louisiana Department of Wildlife and Fisheries (LDWF) - Marine Fisheries",
      websiteUrl: "https://www.wlf.louisiana.gov/page/commercial-fishing-reptile-and-amphibian-collecting-licenses-and-permits",
      licensingUrl: "https://www.wlf.louisiana.gov/page/commercial-licenses-and-permits",
      contactInfo: "See the agency website",
      importantNotices: [
        "Seasons, quotas and gear rules change every year, often by emergency order or in-season notice. Check the agency's current notices before you fish.",
        "Federal permits and reporting (NOAA Fisheries) apply on top of state rules in many fisheries, especially offshore.",
        "Each fishery below was checked against Title 76, Part VII of the Louisiana Administrative Code, and names its source. Shrimp and oyster season dates are set by announcement, not in the code, so check LDWF's current notices."
]
    },
    
    fisheries: louisianaFisheries
  },
  Mississippi: {



    department: {
      name: "Mississippi Department of Marine Resources (MDMR)",
      websiteUrl: "https://dmr.ms.gov/",
      licensingUrl: "https://dmr.ms.gov/licensing/",
      contactInfo: "See the agency website",
      importantNotices: [
        "Seasons, quotas and gear rules change every year, often by emergency order or in-season notice. Check the agency's current notices before you fish.",
        "Federal permits and reporting (NOAA Fisheries) apply on top of state rules in many fisheries, especially offshore.",
        "Each fishery below was checked against Title 22 of the Mississippi Administrative Code or the federal rules, and names its source. Shrimp and oyster seasons are set by statute and announcement, so check MDMR's current notices."
]
    },
    
    fisheries: mississippiFisheries
  },
  Alabama: {



    department: {
      name: "Alabama Department of Conservation and Natural Resources (ADCNR) - Marine Resources Division (MRD)",
      websiteUrl: "https://www.outdooralabama.com/saltwater-regulations-and-enforcement/commercial-shrimping-regulations",
      licensingUrl: "https://www.outdooralabama.com/saltwater-regulations-and-enforcement/commercial-shrimping-regulations",
      contactInfo: "See the agency website",
      importantNotices: [
        "Seasons, quotas and gear rules change every year, often by emergency order or in-season notice. Check the agency's current notices before you fish.",
        "Federal permits and reporting (NOAA Fisheries) apply on top of state rules in many fisheries, especially offshore.",
        "Each fishery below was checked against Chapter 220-3 of the Alabama Administrative Code or the federal rules, and names its source. Shrimp seasons are declared by the Commissioner, so check the Marine Resources Division's current announcements."
]
    },
    
    fisheries: alabamaFisheries
  },
  Florida: {



    department: {
      name: "Florida Fish and Wildlife Conservation Commission (FWC) - Division of Marine Fisheries Management",
      websiteUrl: "https://myfwc.com/fishing/saltwater/commercial/",
      licensingUrl: "https://myfwc.com/license/commercial/saltwater/",
      contactInfo: "See the agency website",
      importantNotices: [
        "Seasons, quotas and gear rules change every year, often by emergency order or in-season notice. Check the agency's current notices before you fish.",
        "Federal permits and reporting (NOAA Fisheries) apply on top of state rules in many fisheries, especially offshore.",
        "Each fishery below was checked against Division 68B of the Florida Administrative Code or the federal rules, and names its source. Many closures are regional, so read the rule for your area on FWC's site before you fish."
]
    },
    
    fisheries: floridaFisheries
  },
  Georgia: {



    department: {
      name: "Georgia Department of Natural Resources (GADNR) - Coastal Resources Division",
      websiteUrl: "https://coastalgadnr.org/CommercialFishing",
      licensingUrl: "https://coastalgadnr.org/CommercialFishing",
      contactInfo: "(912) 264-7237 (Coastal Resources Division)",
      importantNotices: [
        "Seasons, quotas and gear rules change every year, often by emergency order or in-season notice. Check the agency's current notices before you fish.",
        "Federal permits and reporting (NOAA Fisheries) apply on top of state rules in many fisheries, especially offshore.",
        "Each fishery below was checked against Subject 391-2-4 of the Georgia DNR rules or the federal rules, and names its source. Shrimp seasons are set under the state code, so check the Coastal Resources Division's current announcements."
]
    },
    
    fisheries: georgiaFisheries
  },
  "South Carolina": {



    department: {
      name: "South Carolina Department of Natural Resources (SCDNR) - Marine Resources Division",
      websiteUrl: "https://www.dnr.sc.gov/marine.html",
      licensingUrl: "https://www.dnr.sc.gov/licenses/pricing.html",
      contactInfo: "(843) 953-9301 (license office)",
      importantNotices: [
        "Seasons, quotas and gear rules change every year, often by emergency order or in-season notice. Check the agency's current notices before you fish.",
        "Federal permits and reporting (NOAA Fisheries) apply on top of state rules in many fisheries, especially offshore.",
        "Each fishery below was checked against Chapter 5 of Title 50 of the South Carolina Code of Laws, which holds most of the state's saltwater rules, and names its section. Many seasons are set each year by DNR inside a window the law gives, so check its current notices."
]
    },
    
    fisheries: southCarolinaFisheries
  },
  "North Carolina": {



    department: {
      name: "North Carolina Department of Environmental Quality - Division of Marine Fisheries (NCDMF)",
      websiteUrl: "https://www.deq.nc.gov/about/divisions/marine-fisheries",
      licensingUrl: "https://www.deq.nc.gov/about/divisions/marine-fisheries/licenses-permits-and-leases/commercial-fishing-licenses/commercial-license-faqs",
      contactInfo: "See the agency website",
      importantNotices: [
        "Seasons, quotas and gear rules change every year, often by emergency order or in-season notice. Check the agency's current notices before you fish.",
        "Federal permits and reporting (NOAA Fisheries) apply on top of state rules in many fisheries, especially offshore.",
        "Each fishery below was checked against Title 15A, Chapter 03 of the North Carolina Administrative Code (subchapters K, L and M) or the federal rules, and names its rule. North Carolina sets most seasons by proclamation, so check the Division of Marine Fisheries' current proclamations."
]
    },
    
    fisheries: northCarolinaFisheries
  },
  Virginia: {



    department: {
      name: "Virginia Marine Resources Commission (VMRC)",
      websiteUrl: "https://mrc.virginia.gov/commercial.shtm",
      licensingUrl: "https://www.mrc.virginia.gov/commercial/entering-exiting-fisheries.shtm",
      contactInfo: "See the agency website",
      importantNotices: [
        "Seasons, quotas and gear rules change every year, often by emergency order or in-season notice. Check the agency's current notices before you fish.",
        "Federal permits and reporting (NOAA Fisheries) apply on top of state rules in many fisheries, especially offshore.",
        "Each fishery below was checked against Agency 20 (Marine Resources Commission) of Title 4 of the Virginia Administrative Code, and names its section. Crab and oyster dates are updated in the rules each year, so read the current rule or VMRC's notices."
]
    },
    
    fisheries: virginiaFisheries
  },
  Maryland: {



    department: {
      name: "Maryland Department of Natural Resources (DNR) - Fishing and Boating Services",
      websiteUrl: "https://dnr.maryland.gov/fisheries/Pages/regulations/bay_regs.aspx",
      licensingUrl: "https://dnr.maryland.gov/fisheries/Pages/regulations/bay_regs.aspx",
      contactInfo: "See the agency website",
      importantNotices: [
        "Seasons, quotas and gear rules change every year, often by emergency order or in-season notice. Check the agency's current notices before you fish.",
        "Federal permits and reporting (NOAA Fisheries) apply on top of state rules in many fisheries, especially offshore.",
        "Each fishery below was checked against Subtitle 02 (Fisheries Service) of Title 08 of the Code of Maryland Regulations, and names its section. Oyster seasons and several fish seasons are set by public notice each year, so check Maryland DNR's current notices."
]
    },
    
    fisheries: marylandFisheries
  },
  Delaware: {



    department: {
      name: "Delaware Department of Natural Resources and Environmental Control (DNREC) - Division of Fish and Wildlife",
      websiteUrl: "https://dnrec.delaware.gov/fish-wildlife/fishing/commercial/",
      licensingUrl: "https://dnrec.delaware.gov/fish-wildlife/fishing/commercial/",
      contactInfo: "302-739-9916 (Boat Registration Office)",
      importantNotices: [
        "Seasons, quotas and gear rules change every year, often by emergency order or in-season notice. Check the agency's current notices before you fish.",
        "Federal permits and reporting (NOAA Fisheries) apply on top of state rules in many fisheries, especially offshore.",
        "Each fishery below was checked against Title 7 of the Delaware Administrative Code (Division of Fish and Wildlife), and names its regulation. Crab pot seasons are set in the Delaware Code, so check DNREC's current notices."
]
    },
    
    fisheries: delawareFisheries
  },
  "New Jersey": {



    department: {
      name: "New Jersey Department of Environmental Protection (NJDEP) - Division of Fish & Wildlife, Marine Fisheries Administration",
      websiteUrl: "https://dep.nj.gov/njfw/",
      licensingUrl: "https://dep.nj.gov/wp-content/uploads/njfw/2026-commercial-regulations-summary.pdf",
      contactInfo: "See the agency website",
      importantNotices: [
        "Seasons, quotas and gear rules change every year, often by emergency order or in-season notice. Check the agency's current notices before you fish.",
        "Federal permits and reporting (NOAA Fisheries) apply on top of state rules in many fisheries, especially offshore.",
        "Each fishery below was checked against Title 7 of the New Jersey Administrative Code (N.J.A.C. 7:25 and 7:25A), and names its section. Finfish quotas and trip limits change by notice during the year, so check the Division of Fish and Wildlife's current notices."
]
    },
    
    fisheries: newJerseyFisheries
  },
  "New York": {



    department: {
      name: "New York State Department of Environmental Conservation (NYSDEC) - Division of Marine Resources",
      websiteUrl: "https://dec.ny.gov/things-to-do/saltwater-fishing/commercial",
      licensingUrl: "https://dec.ny.gov/regulatory/permits-licenses/commercial-fishing-and-aquaculture-permits",
      contactInfo: "631-444-0470 (marine permits)",
      importantNotices: [
        "Seasons, quotas and gear rules change every year, often by emergency order or in-season notice. Check the agency's current notices before you fish.",
        "Federal permits and reporting (NOAA Fisheries) apply on top of state rules in many fisheries, especially offshore.",
        "Each fishery below was checked against Title 6 of the New York Codes, Rules and Regulations (marine fisheries, Parts 40 to 50), and names its section. Commercial limits for many fish are set by the department by notice, so check DEC's current announcements."
]
    },
    
    fisheries: newYorkFisheries
  },
  Connecticut: {



    department: {
      name: "Connecticut Department of Energy and Environmental Protection (CT DEEP) - Marine Fisheries Program",
      websiteUrl: "https://portal.ct.gov/deep/fishing/commercial/commercial-marine-fisheries",
      licensingUrl: "https://portal.ct.gov/deep/fishing/general-information/fisheries-licenses-and-permits",
      contactInfo: "860-434-6043 (Marine Fisheries)",
      importantNotices: [
        "Seasons, quotas and gear rules change every year, often by emergency order or in-season notice. Check the agency's current notices before you fish.",
        "Federal permits and reporting (NOAA Fisheries) apply on top of state rules in many fisheries, especially offshore.",
        "Each fishery below was checked against the Regulations of Connecticut State Agencies (Title 26) and chapter 491 of the Connecticut General Statutes, and names its source. Connecticut keeps many limits in statute and by notice, so check DEEP's and the Department of Agriculture's current notices."
]
    },
    
    fisheries: connecticutFisheries
  },
  "Rhode Island": {



    department: {
      name: "Rhode Island Department of Environmental Management (RIDEM) - Division of Marine Fisheries",
      websiteUrl: "https://dem.ri.gov/natural-resources-bureau/marine-fisheries",
      licensingUrl: "https://rules.sos.ri.gov/Regulations/part/250-90-00-2",
      contactInfo: "See the agency website",
      importantNotices: [
        "Seasons, quotas and gear rules change every year, often by emergency order or in-season notice. Check the agency's current notices before you fish.",
        "Federal permits and reporting (NOAA Fisheries) apply on top of state rules in many fisheries, especially offshore.",
        "Each fishery below was checked against Chapter 90 (Marine Fisheries) of Title 250 of the Rhode Island Code of Regulations, and names its section. Shellfish area seasons and quota periods change often, so check DEM's current notices."
]
    },
    
    fisheries: rhodeIslandFisheries
  },
  Massachusetts: {



    department: {
      name: "Massachusetts Division of Marine Fisheries (DMF)",
      websiteUrl: "https://www.mass.gov/orgs/division-of-marine-fisheries",
      licensingUrl: "https://www.mass.gov/info-details/commercial-fishing-permits",
      contactInfo: "(617) 626-1520 (DMF)",
      importantNotices: [
        "Seasons, quotas and gear rules change every year, often by emergency order or in-season notice. Check the agency's current notices before you fish.",
        "Federal permits and reporting (NOAA Fisheries) apply on top of state rules in many fisheries, especially offshore.",
        "Each fishery below was checked against 322 CMR (Division of Marine Fisheries), mostly 322 CMR 6.00, and names its section. Many limits are declared by notice during the year, so check the Division's current announcements."
]
    },
    
    fisheries: massachusettsFisheries
  },
  "New Hampshire": {



    department: {
      name: "New Hampshire Fish and Game Department - Marine Fisheries Division",
      websiteUrl: "https://www.wildlife.nh.gov/saltwater-fisheries-new-hampshire/marine-licenses-and-permits",
      licensingUrl: "https://www.wildlife.nh.gov/saltwater-fisheries-new-hampshire/marine-licenses-and-permits",
      contactInfo: "(603) 271-3421 (Fish and Game)",
      importantNotices: [
        "Seasons, quotas and gear rules change every year, often by emergency order or in-season notice. Check the agency's current notices before you fish.",
        "Federal permits and reporting (NOAA Fisheries) apply on top of state rules in many fisheries, especially offshore.",
        "Each fishery below was checked against Chapter Fis 600 (Marine Fishing Rules) of the New Hampshire Code of Administrative Rules, and names its rule. Check the Fish and Game Department's current notices before you fish."
]
    },
    
    fisheries: newHampshireFisheries
  },
  Maine: {



    department: {
      name: "Maine Department of Marine Resources (DMR)",
      websiteUrl: "https://www.maine.gov/dmr",
      licensingUrl: "https://www.maine.gov/dmr",
      contactInfo: "See the agency website",
      importantNotices: [
        "Seasons, quotas and gear rules change every year, often by emergency order or in-season notice. Check the agency's current notices before you fish.",
        "Federal permits and reporting (NOAA Fisheries) apply on top of state rules in many fisheries, especially offshore.",
        "Each fishery below was checked against Division 188 (Marine Resources) of the Maine Department of Marine Resources rules, and names its chapter. Open days, quotas and closures are updated each season, so check the Department's current notices."
]
    },
    
    fisheries: maineFisheries
  }
};

// What a deckhand needs to work legally: checked against each agency's own pages. See src/crewLicensing.ts.
for (const [state, info] of Object.entries(verifiedCrewLicensing)) preloadedRegulations[state].crewLicensing = info;

// Every fishery listed in the app, counted from the data so the home and regulations pages never claim a number the data does not hold.
export const totalFisheries = Object.values(preloadedRegulations).reduce((n, r) => n + r.fisheries.length, 0);

export interface LoopPost {
  isSample?: boolean; // built-in example content, not a real person or listing
  id: string;
  authorName: string;
  authorHandle: string;
  authorRole: 'Captain' | 'Crew' | 'Vendor';
  avatarColor: string;
  content: string;
  imageUrl?: string;
  linkUrl?: string;
  timestamp: string;
  likes: number;
  comments: number;
  harborId?: string;
  tags: string[];
  vhfChannel?: string; // e.g. '16', '09', '13', '72', '06'
  isPriceReport?: boolean;
  priceData?: {
    species: string;
    price: string;
    market: string;
    location: string;
  };
  replies?: any[];
  postedAt?: string;
}

export const loopPosts: LoopPost[] = [
  {
    id: 'post-1',
    isSample: true,
    authorName: 'Capt. Bob',
    authorHandle: '@bobseawolf',
    authorRole: 'Captain',
    avatarColor: 'bg-blue-500',
    content: 'Just dropped 200 pots off Akutan. Weather is getting nasty. Stay safe out there 🌊🦀',
    timestamp: '2h ago',
    likes: 45,
    comments: 12,
    harborId: 'dutch-harbor-ak',
    tags: ['BERINGSEA', 'CRABBING', 'WEATHER'],
    vhfChannel: '16'
  },
  {
    id: 'post-2',
    isSample: true,
    authorName: 'Sarah Jenkins',
    authorHandle: '@sjenx_deck Boss',
    authorRole: 'Crew',
    avatarColor: 'bg-green-500',
    content: 'Looking for a spot on a seiner out of Kodiak for the upcoming salmon season. Got 3 years experience and all my gear. Can mend nets like a pro.',
    timestamp: '5h ago',
    likes: 18,
    comments: 3,
    harborId: 'kodiak-ak',
    tags: ['SEINER', 'LOOKINGFORWORK', 'SALMON'],
    vhfChannel: '09'
  },
  {
    id: 'post-3',
    isSample: true,
    authorName: 'Dockside Vendor',
    authorHandle: '@dockside_vendor',
    authorRole: 'Vendor',
    avatarColor: 'bg-purple-500',
    content: 'Example vendor post: fuel dock hours, ice availability and haul-out schedules show up here when vendors post to The Loop.',
    timestamp: '1d ago',
    likes: 89,
    comments: 5,
    harborId: 'new-bedford-ma',
    tags: ['FUEL', 'PORTNEWS', 'SCALLOPERS'],
    vhfChannel: '13'
  }
];

// Built-in example listings keep a brand-new app from looking empty, but they are only shown
// while there are fewer than `min` real ones, and the UI labels them as examples.
export function withSamples<T extends { id: string }>(real: T[], samples: T[], min = 3): T[] {
  if (real.length >= min) return real;
  const realIds = new Set(real.map((r) => r.id));
  return [...real, ...samples.filter((x) => !realIds.has(x.id))];
}
