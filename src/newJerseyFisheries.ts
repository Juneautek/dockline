import type { Fishery } from './data';

// New Jersey commercial fisheries, written from Title 7 of the New Jersey Administrative Code (Department of Environmental
// Protection, Division of Fish and Wildlife): N.J.A.C. 7:25 subchapters 9 (hard clam size), 12 (surf clams), 14 (crab and
// lobster management), 18 (marine fisheries) and 22 (menhaden), and N.J.A.C. 7:25A subchapter 2 (oyster direct market harvest).
//
// Every number and date below was read in the rule named on the entry, on the date in `checkedOn`. Anything the rules did
// not say is left out (no peak months, no fees, no year-stamped dates, no unstated quotas). Subchapter 18 is very long and
// holds seasons, quotas and trip limits for many species, which change by notice, so the finfish entry gives the structure and
// one example, not every limit. The text was read in the Legal Information Institute's copy of the code.
//
// The earlier sea scallop, monkfish, tilefish, surf clam "year-round" and black sea bass entries were dropped or reworded,
// because the subchapters read here do not state them. The crab pot closing date was Dec 15 before and is Dec 4 in the rule.

const CHECKED = '2026-10-29';
const LII = 'https://www.law.cornell.edu/regulations/new-jersey/N-J-A-C-';

const cite = (id: string) => {
  const p = id.split('-');
  return `${p[0]}:${p[1]}-${p[2]}.${p[3]}`;
};
const rule = (id: string, title: string) => ({ label: `N.J.A.C. ${cite(id)} (${title})`, url: `${LII}${id}` });

export const newJerseyFisheries: Fishery[] = [
  {
    species: 'Blue Crab (Pots, Trot Lines and Dredge)',
    season: 'Crab pots may be set April 6 to December 4 in Delaware Bay, and March 15 to November 30 in all other waters. All crab pot gear must be out of the water within three days of the end of the season (N.J.A.C. 7:25-14.2).',
    activeMonths: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    gearType: 'Crab Pots, Trot Lines, Crab Dredge',
    regulatoryBody: 'NJDEP Division of Fish and Wildlife',
    description: 'Commercial blue crab fishing under a commercial crab pot/trot line license or a crab dredge license (N.J.A.C. 7:25-14.4).',
    status: 'Seasonal',
    limitations: 'Crab pots and trot lines may be tended only from 4 a.m. to 9 p.m. in Delaware Bay, and any hour elsewhere (7:25-14.3). No crabs may be taken in the Newark Bay Complex (7:25-14.11). Hard blue crabs must be at least 4-1/2 inches across the back tip to tip, peeler or shedder crabs at least 3 inches, and soft crabs at least 3-1/2 inches (7:25-14.10). No female crab with eggs or spawn attached, or with the egg pouch removed (7:25-14.9). A boat may work no more than four dredges, and only two in Delaware Bay; tooth bar length limits depend on the area (7:25-14.7).',
    reportingRequirements: 'Commercial crab licensees file reports under N.J.A.C. 7:25-14.12.',
    source: rule('7-25-14-2', 'Use of crab pots and trot lines'),
    checkedOn: CHECKED,
  },
  {
    species: 'American Lobster',
    season: 'The rules read set no calendar season. Lobster pot fishing needs a lobster pot permit with a pot allocation and tags (N.J.A.C. 7:25-14.16, 7:25-14.17).',
    gearType: 'Lobster Pots, Otter Trawl',
    regulatoryBody: 'NJDEP Division of Fish and Wildlife / ASMFC',
    description: 'Commercial lobster fishing in New Jersey marine waters.',
    status: 'Seasonal',
    limitations: 'Lobsters caught by otter trawl or fish pot are limited to 100 per day per vessel, up to 500 per trip for trips of five days or longer. Lobsters taken by hand or other methods are limited to six per person per calendar day (7:25-14.14). A minimum carapace length applies, measured from the rear of the eye socket to the rear of the body shell, with larger sizes in some lobster management areas (7:25-14.13).',
    source: rule('7-25-14-16', 'Eligibility for lobster pot permit and pot allocation'),
    checkedOn: CHECKED,
  },
  {
    species: 'Atlantic Menhaden',
    season: 'The annual quota and the season are set under the Atlantic States Marine Fisheries Commission plan, and the Commissioner can modify the quota, seasons, allocations, trip limits and gear marking requirements by notice (N.J.A.C. 7:25-22.3).',
    gearType: 'Purse Seine',
    regulatoryBody: 'NJDEP Division of Fish and Wildlife / ASMFC',
    description: 'Commercial menhaden fishing. Purse seining needs a Menhaden Purse Seine Fishing Vessel License or Vessel Operator\'s License, for bait or whole frozen fish for human consumption only (7:25-22.4).',
    status: 'Seasonal',
    limitations: 'A purse seine vessel license may be issued only to an owner and vessel that held one the previous year, may not be used with other gear, and must be renewed each year or it is forfeited. Menhaden landing and personal use and limited sale licenses, and dealer licenses, are separate (7:25-22.5, 7:25-22.8).',
    source: rule('7-25-22-3', 'Atlantic menhaden annual quota and season'),
    checkedOn: CHECKED,
  },
  {
    species: 'Surf Clams',
    season: 'The annual season for taking surf clams in State waters begins October 1 and extends through May 31, apart from bait purposes (N.J.A.C. 7:25-12.8).',
    activeMonths: [10, 11, 12, 1, 2, 3, 4, 5],
    regulatoryBody: 'NJDEP Division of Fish and Wildlife',
    description: 'Commercial surf clam harvest in State waters under a surf clam license, with a bait clam vessel license for bait clams (7:25-12.14, 7:25-12.15).',
    status: 'Seasonal',
    limitations: 'The Commissioner sets a season quota each year, with the rule giving the range and a default if no notice is given (7:25-12.10). Some areas are closed to surf clam harvest (7:25-12.9). Weekly reports are required (7:25-12.13).',
    source: rule('7-25-12-8', 'Surf clam season'),
    checkedOn: CHECKED,
  },
  {
    species: 'Hard Clams',
    season: 'The rules read set no hard clam season.',
    regulatoryBody: 'NJDEP Division of Fish and Wildlife',
    description: 'Hard clam harvest under a clam license (N.J.A.C. 7:25-8).',
    status: 'Seasonal',
    limitations: 'No one may take, possess, sell or buy hard clams (Mercenaria mercenaria) with a shell length under 1-1/2 inches, with no more than three percent of the clams in a container allowed below that. Clams are culled where taken and undersize clams go back on the bottom they came from (7:25-9.5).',
    source: rule('7-25-9-5', 'Taking of hard clams'),
    checkedOn: CHECKED,
  },
  {
    species: 'Oysters (Delaware Bay Direct Market)',
    season: 'The season for direct market harvest of oysters from the State\'s natural seed beds in Delaware Bay opens no earlier than April 1 and closes no later than November 30. The Division sets the dates each year (N.J.A.C. 7:25A-2.4).',
    gearType: 'Oyster Dredge',
    regulatoryBody: 'NJDEP Division of Fish and Wildlife',
    description: 'Direct market harvest of oysters from natural seed beds, by oyster dredge vessel license holders, under an annual season quota divided among participants (7:25A-2.5).',
    status: 'Seasonal',
    limitations: 'The Division can open or close beds as conservation requires, and harvest from a closed bed is illegal. The rule sets fees, tags and record-keeping (7:25A-2.4 to 7:25A-2.7).',
    source: rule('7-25A-2-4', 'Direct market harvest season'),
    checkedOn: CHECKED,
  },
  {
    species: 'Horseshoe Crab',
    season: 'Set by permit and quota under N.J.A.C. 7:25-18.16.',
    regulatoryBody: 'NJDEP Division of Fish and Wildlife / ASMFC',
    description: 'No one may catch, take, land or possess horseshoe crabs from any beach or shoreline or from marine waters without a permit from the Commissioner, subject to the limits and quotas in the rule.',
    status: 'Seasonal',
    limitations: 'Property owners may remove dead horseshoe crabs from their own property for disposal, with no sale. Scientific collecting needs its own permit. Holders of certain fyke net, lobster pot or fish pot licenses with bona fide written permission are treated separately (7:25-18.16).',
    source: rule('7-25-18-16', 'Horseshoe crab'),
    checkedOn: CHECKED,
  },
  {
    species: 'Commercial Finfish Seasons, Quotas and Trip Limits',
    season: 'Seasons, quotas and trip limits are in N.J.A.C. 7:25-18.12 by species and gear. For example, commercial weakfish by gear: otter trawl January 1 through July 31 and October 13 through December 31; pound net January 1 through June 6 and July 1 through December 31; gill net January 1 through May 20, September 3 through October 19 and October 27 through December 31.',
    regulatoryBody: 'NJDEP Division of Fish and Wildlife / ASMFC / NMFS',
    description: 'The marine fisheries rule sets seasons, quotas and trip limits for commercial summer flounder, scup, black sea bass, bluefish, weakfish and other species. Many are changed by notice during the year.',
    status: 'Seasonal',
    limitations: 'Weakfish: outside the open season for a gear, no more than 100 pounds a day per vessel and no more than 50 percent by weight of the landing; none under 13 inches. A vessel selling bluefish needs a valid federal commercial permit for bluefish, and New Jersey\'s allocation is divided by gear type (7:25-18.12). Pound nets, general net rules and otter and beam trawl rules are in 7:25-18.2, 7:25-18.5 and 7:25-18.14.',
    source: rule('7-25-18-12', 'Commercial fishing seasons, quotas and trip limits'),
    checkedOn: CHECKED,
  },
];
