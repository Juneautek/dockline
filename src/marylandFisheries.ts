import type { Fishery } from './data';

// Maryland commercial fisheries, written from Subtitle 02 (Fisheries Service) of Title 08 of the Code of Maryland
// Regulations (COMAR), Department of Natural Resources: chapters 08.02.02 (soft-shell clams), 08.02.03 (blue crabs),
// 08.02.04 (oysters), 08.02.05 (fish), 08.02.07 (hard-shell clams), 08.02.10 (horseshoe crabs) and 08.02.15 (striped bass).
//
// Every number and date below was read in the regulation named on the entry, on the date in `checkedOn`. Anything the
// regulations did not say is left out (no peak months, no fees, no year-stamped dates, no unstated quotas). Maryland sets
// the oyster season, catch limits and several fish seasons by public notice each year, so those entries say so. The text was
// read in the Legal Information Institute's copy of COMAR.
//
// The earlier blue catfish, white perch and skipjack-fleet entries were dropped because the regulations read here do not
// state their seasons or limits, and the "April 1 to November 30" crab season was replaced by what the regulation says.

const CHECKED = '2026-10-29';
const LII = 'https://www.law.cornell.edu/regulations/maryland/COMAR-';

const rule = (section: string, title: string) => ({ label: `COMAR ${section} (${title})`, url: `${LII}${section.replace(/\./g, '-')}` });

export const marylandFisheries: Fishery[] = [
  {
    species: 'Blue Crab (Chesapeake Bay)',
    season: 'Crabs may not be caught in the Chesapeake Bay and its tidal tributaries from December 16 through March 31, inclusive. Crab scrapes may not be used from October 31 to April 14 (COMAR 08.02.03.11).',
    gearType: 'Crab Pots, Trotlines, Crab Scrapes, Bank Traps, Collapsible Traps, Pound Nets',
    regulatoryBody: 'Maryland DNR Fisheries Service',
    description: 'Commercial blue crab fishery in the Chesapeake Bay and its tidal tributaries, managed by license type, daily time windows and a day off each week.',
    status: 'Seasonal',
    limitations: 'A person licensed to catch crabs for sale may not set or retrieve gear or catch crabs on Sundays and Mondays unless they declare intent, are granted an alternate day off, or work as an authorized user or unlicensed crew member, with holiday exceptions (COMAR 08.02.03.14). Gear may be worked only in daily windows: crab pots, bank traps, channel pounds, collapsible traps, net rings, handlines, dip nets and pound nets from 1/2 hour before sunrise to 7-1/2 hours after sunrise; trotlines and scrapes from 1 hour before sunrise to 9 hours after sunrise from May through September, with other times in April and from October to December (08.02.03.11). A commercial crab pot cube may not exceed 24 inches a side, mesh is at least 1-1/2 inches for hard crabs and 1 inch for peelers, and Bay pots need two cull rings (08.02.03.07). Mature female hard crabs must be kept in separate containers, and no more than six per smaller container or 13 per barrel of male crabs may be possessed (08.02.03.14). Female crabs with an egg pouch removed, or sponge crabs, may not be possessed or transported (08.02.03.08).',
    source: rule('08.02.03.11', 'Season and time for catching crabs'),
    checkedOn: CHECKED,
  },
  {
    species: 'Oysters (Public Fishery)',
    season: 'The oyster season, the days of the week and the daily catch limits are set for each gear type by a public notice the Department issues not later than July 1 each year (COMAR 08.02.04.03).',
    gearType: 'Shaft Tong, Patent Tong, Diving, Dredge Boat, Power Dredge',
    regulatoryBody: 'Maryland DNR Fisheries Service',
    description: 'Commercial oyster harvest from the public fishery, where oysters may be taken only by shaft tong, patent tong, diving apparatus, dredge boat, dredge boat with an auxiliary yawl boat, or power dredge.',
    status: 'Seasonal',
    limitations: 'In November and December, hours are sunrise to sunset for tong, diving and dredge boats, and sunrise to 3 p.m. for a power dredge (COMAR 08.02.04.03). A marketable oyster is at least 3 inches from hinge to bill. Oysters are culled on the bar where caught and shells and undersize oysters returned to it (08.02.04.11). Containers must be tagged (08.02.04.04). Oyster sanctuaries, dredge boat areas and patent tong areas are set by the regulation (08.02.04.01, .08, .15).',
    source: rule('08.02.04.03', 'Catching oysters for commercial purposes'),
    checkedOn: CHECKED,
  },
  {
    species: 'Soft-Shell Clams',
    season: 'No harvest on Sundays. Daily catch limit: 15 containers from May 15 through October 31, and 8 containers from November 1 through May 14 (COMAR 08.02.02.03).',
    regulatoryBody: 'Maryland DNR Fisheries Service',
    description: 'Commercial soft-shell clam (Mya arenaria) harvest, with razor clams (Tagelus) covered by restricted-area rules (COMAR 08.02.02.06).',
    status: 'Seasonal',
    limitations: 'No more than 40 soft-shell clams per container that measure under 2 inches. From May 1 through September 30, harvest only between 1/2 hour before sunrise and 1 p.m., land by 3 p.m. and deliver to a certified dealer by 4 p.m. the same day. From October 1 through April 30, harvest sunrise to sunset, land within an hour after sunset (08.02.02.03). Containers must be tagged (08.02.02.04).',
    source: rule('08.02.02.03', 'Soft-shell clams commercial fishery'),
    checkedOn: CHECKED,
  },
  {
    species: 'Hard-Shell Clams',
    season: 'No harvest on Sundays. The rules read set no closed season (COMAR 08.02.07.03).',
    regulatoryBody: 'Maryland DNR Fisheries Service',
    description: 'Commercial hard-shell clam harvest, with extra rules on dredge use in Tangier Sound and the Pocomoke Sound (COMAR 08.02.07.02).',
    status: 'Seasonal',
    limitations: 'No more than 10 percent of the clams in a container may have a transverse dimension under 1 inch. From May 1 through September 30, clams must be landed by 3 p.m. and delivered to a certified dealer by 4 p.m. the same day; from October 1 through April 30, landed within an hour after sunset (08.02.07.03). Containers must be tagged (08.02.07.04).',
    source: rule('08.02.07.03', 'Hard-shell clams commercial fishery'),
    checkedOn: CHECKED,
  },
  {
    species: 'Striped Bass (Rockfish)',
    season: 'Chesapeake Bay individual transferable quota fishery: haul seine June 1 through the last day of February; hook and line June 1 through December 31; pound net June 1 through December 31; drift gill net December 1 through the last day of February (COMAR 08.02.15.07).',
    regulatoryBody: 'Maryland DNR Fisheries Service / ASMFC',
    description: 'Commercial striped bass fishing for permittees registered in the Chesapeake Bay individual transferable quota fishery, with a separate Atlantic Ocean and coastal bays fishery.',
    status: 'Seasonal',
    limitations: 'Minimum legal size is 18 inches total length and maximum is 36 inches total length in the Chesapeake Bay fishery. Tidal fish licensees must declare intent to fish, and catch is monitored and tagged under chapter 08.02.15 (08.02.15.04 to 08.02.15.07).',
    source: rule('08.02.15.07', 'Striped bass commercial fishery'),
    checkedOn: CHECKED,
  },
  {
    species: 'Atlantic Menhaden',
    season: 'The commercial season is published by public notice when the Atlantic States Marine Fisheries Commission approves the quota and season (COMAR 08.02.05.07).',
    regulatoryBody: 'Maryland DNR Fisheries Service / ASMFC',
    description: 'Commercial menhaden fishery under an annual quota set by the Atlantic States Marine Fisheries Commission. Before the state quota is met there is no commercial catch limit; after that a catch limit and a bycatch allowance landing permit rule apply.',
    status: 'Seasonal',
    limitations: 'A bycatch allowance landing permit is open to individuals who had a pound net site registered with the Department as of the date the regulation names; an individual may hold only one, and the operator must be the designated authorized user of the licensee (08.02.05.07).',
    source: rule('08.02.05.07', 'Atlantic menhaden'),
    checkedOn: CHECKED,
  },
  {
    species: 'Summer Flounder and Black Sea Bass (Commercial)',
    season: 'No calendar season in the regulations. Both are governed by annual quotas set by NMFS and ASMFC and allocated to permit holders (COMAR 08.02.05.12, 08.02.05.21).',
    regulatoryBody: 'Maryland DNR Fisheries Service / NMFS / ASMFC',
    description: 'Commercial summer flounder landings under a Maryland summer flounder landing permit, and black sea bass landings under a black sea bass landing permit, each with permit allocations and quota transfers.',
    status: 'Seasonal',
    limitations: 'Black sea bass: minimum size 11 inches total length, excluding the tail filament (08.02.05.21). Summer flounder: the annual quota is divided among the Atlantic Ocean and coastal bays, the Chesapeake Bay and its tributaries, and the Potomac River, with equal individual allocations by permit; an overage is deducted from the permit holder\'s allocation the next year (08.02.05.12).',
    source: rule('08.02.05.12', 'Summer flounder'),
    checkedOn: CHECKED,
  },
  {
    species: 'Horseshoe Crab',
    season: 'The season is set by public notice (COMAR 08.02.10.01). No catching or landing on Saturday.',
    regulatoryBody: 'Maryland DNR Fisheries Service / ASMFC',
    description: 'Commercial horseshoe crab harvest with an annual quota set by public notice, and a limited number of horseshoe crab landing permits.',
    status: 'Seasonal',
    limitations: 'A person without a Maryland horseshoe crab landing permit may not catch, possess or land more than 25 per day. Female horseshoe crabs may not be caught or possessed. The Department may issue no more than ten landing permits (08.02.10.01).',
    source: rule('08.02.10.01', 'Horseshoe crabs'),
    checkedOn: CHECKED,
  },
];
