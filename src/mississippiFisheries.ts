import type { Fishery } from './data';

// Mississippi commercial fisheries, written from Title 22 of the Mississippi Administrative Code (Department of Marine
// Resources): part 1 (molluscan shellfish), part 2 (shrimping), part 4 (saltwater crabs), part 5 (nets, traps and
// mullet) and part 7 (size limits, commercial catch limits and shark rules).
//
// Every number and date below was read in the rule named on the entry, on the date in `checkedOn`. Anything the rules did
// not say is left out (no peak months, no fees, no year-stamped dates, no catch totals). The text was read in the Legal
// Information Institute's copy of the code, because the state's own site is awkward to read by machine.
//
// What the code does not contain: the shrimp trawling areas and seasons are in the Mississippi Code (§ 49-15-64.1) and the
// oyster season dates are set by MDMR announcement. The state statutes could not be read, so those entries say so.
// The earlier Gulf menhaden, stone crab and flounder gigging entries were dropped because no rule in these parts supports them.

const CHECKED = '2026-10-29';
const LII = 'https://www.law.cornell.edu/regulations/mississippi/22-Miss-Code-R-SS-';

const rule = (id: string, title: string) => ({ label: `Mississippi Admin. Code Rule ${id} (${title})`, url: `${LII}${id.replace(/^22-/, '').replace(/\./g, '-')}` });

export const mississippiFisheries: Fishery[] = [
  {
    species: 'Shrimp (Trawl, Skimmer and Cast Net)',
    season: 'Trawling in Mississippi waters is limited to the areas and seasons set in Miss. Code Ann. § 49-15-64.1, which the Administrative Code points to but does not repeat. Check MDMR\'s current shrimp season announcements (Rule 22-2-03-3.2).',
    gearType: 'Shrimp Trawl, Skimmer Trawl, Butterfly Net, Cast Net',
    regulatoryBody: 'MDMR',
    description: 'Commercial shrimping in the waters under Mississippi\'s territorial jurisdiction.',
    status: 'Seasonal',
    limitations: 'North of the line the rule describes, a boat may use no more than two trawls, each no more than 25 feet on the headrope and 32 feet on the footrope with doors no more than 8 feet by 43 inches; a single trawl may be no more than 50 feet on the headrope and 60 feet on the footrope. Skimmer trawls, butterfly nets and Siamese trawls may not exceed 25 feet on the headrope and 32 feet on the footrope each, and a test or try trawl may not exceed 12 feet on the headrope and 15 feet on the footrope (Rules 22-2-04-4.1 to 4.4). No trawl within one mile of Petit Bois, Horn or Ship islands (Rule 22-2-03-3.3). Cast nets and brille nets up to 12 feet may take no more than 50 pounds heads-on per person per day in Bay St. Louis, Biloxi and Pascagoula bays (Rule 22-2-03-3.1). The legal size test counts 3 pounds of heads-on shrimp; if the count passes 68 per pound, the whole catch is forfeited (Rule 22-2-05-5.1).',
    source: rule('22-2-04-4.1', 'Gear regulations for shrimping'),
    checkedOn: CHECKED,
  },
  {
    species: 'Blue Crab (Commercial)',
    season: 'MDMR publishes any season closure dates and areas in a closing order (Rule 22-4-09-9.1). The rules read set no fixed closed season.',
    gearType: 'Crab Traps and Pots',
    regulatoryBody: 'MDMR',
    description: 'Commercial saltwater crab fishing. A commercial crab license is needed to keep crabs for commercial purposes, including by anyone aboard a boat with a commercial shrimping license, fish net license or oyster license (Rule 22-4-06-6.1).',
    status: 'Seasonal',
    limitations: 'It is unlawful to commercially take crabs north of the CSX Bridge in the three coastal counties, or to place crab traps or pots north of Interstate 10 there (Rules 22-4-05-5.1, 5.2). Each trap carries a corrosion-resistant metal or plastic tag stamped with the license holder\'s full name in letters at least 3/16 inch high, supplied by the fisherman. Each trap is marked with a highly visible float at least 6 inches high, long and wide, showing the license number, or a registered color code from MDMR (Rules 22-4-07-7.1 to 7.3). Undersized hard crabs and female sponge crabs may not be possessed; under-5-inch peeler or buster crabs go in a separate container, one cull box at most 32 by 19 by 12 inches (Rules 22-4-04-4.1, 4.2).',
    source: rule('22-4-07-7.1', 'Crab trap marking'),
    checkedOn: CHECKED,
  },
  {
    species: 'Oysters (Reefs and Leases)',
    season: 'Harvest is allowed only from areas MDMR has declared open. The Administrative Code sets no oyster season dates in the sections read. Check MDMR\'s current oyster announcements (Rule 22-1-04-4.1).',
    gearType: 'Oyster Dredge, Hand Dredge',
    regulatoryBody: 'MDMR',
    description: 'Commercial oyster harvest from state-owned reefs (Henderson Point, Pass Christian, Pass Marianne and others the rule names) and from leased on-bottom and off-bottom beds (Rules 22-1-04-4.2 to 4.4).',
    status: 'Seasonal',
    limitations: 'A license from MDMR is required to take molluscan shellfish. All shellfish must be tagged and taken from an area declared open, with a trip ticket that records the check-out time and stays with the catch until final delivery. A dredge may weigh no more than 115 pounds with a tooth bar of 16 teeth or fewer, teeth 5 inches or less; a hand dredge no more than 40 pounds, 10 teeth or fewer, teeth 5-1/4 inches or less (Rule 22-1-04-4.1). Lease harvesters must submit a trip ticket to MDMR within 24 hours of harvest (Rules 22-1-04-4.3, 4.4).',
    source: rule('22-1-04-4.1', 'Harvesting, landing and transfer of molluscan shellfish'),
    checkedOn: CHECKED,
  },
  {
    species: 'Flounder (Commercial)',
    season: 'The commercial landing season runs January 1 through December 31 of each year, under an annual total allowable catch the rule sets (Rule 22-7-09-106).',
    regulatoryBody: 'MDMR',
    description: 'Commercial flounder landings, limited by an annual total allowable catch.',
    status: 'Seasonal',
    limitations: 'Flounder under 12 inches total length may not be sold, offered for sale, transported for sale or possessed for sale (Rule 22-7-09-100). Licensed commercial shrimp fishermen may keep flounder caught in their nets, with some other bycatch fish, for personal consumption only, up to 25 pounds in total (Rule 22-7-06-100).',
    source: rule('22-7-09-106', 'Commercial flounder total allowable catch'),
    checkedOn: CHECKED,
  },
  {
    species: 'Red Drum (Commercial)',
    season: 'The total allowable catch period runs January 1 through December 31, divided into three four-month periods: January through April, May through August, and September through December. A shortfall or overage carries into the next period (Rule 22-7-09-107).',
    regulatoryBody: 'MDMR',
    description: 'Commercial red drum landings, limited by an annual total allowable catch the rule sets.',
    status: 'Seasonal',
    limitations: 'Red drum under 18 inches total length may not be sold, offered for sale, transported for sale or possessed for sale (Rule 22-7-09-100).',
    source: rule('22-7-09-107', 'Commercial red drum total allowable catch'),
    checkedOn: CHECKED,
  },
  {
    species: 'Spotted Seatrout (Commercial)',
    season: 'February 1 through October 31 each year, in two periods: February through May and June through October. A shortfall or overage carries into the second period (Rule 22-7-09-108).',
    activeMonths: [2, 3, 4, 5, 6, 7, 8, 9, 10],
    regulatoryBody: 'MDMR',
    description: 'Commercial spotted seatrout landings under an annual total allowable catch the rule sets, and a spotted seatrout endorsement on the harvester\'s license (Rule 22-7-09-109).',
    status: 'Seasonal',
    limitations: 'Spotted seatrout under 14 inches total length may not be sold or possessed for sale (Rule 22-7-09-100). The endorsement has an income-from-fishing eligibility test in the rule. For commercial hook-and-line vessels with only two fishermen aboard, one need not hold the endorsement but must hold a commercial harvester\'s license (Rule 22-7-09-110).',
    source: rule('22-7-09-108', 'Commercial spotted seatrout total allowable catch'),
    checkedOn: CHECKED,
  },
  {
    species: 'Sharks (Commercial)',
    season: 'The open season in Mississippi territorial waters runs at the same time as the federal shark seasons for the Western Gulf of Mexico Sub-Region (Rule 22-7-09-113).',
    regulatoryBody: 'MDMR / NMFS',
    description: 'Commercial harvest of small coastal and large coastal sharks in Mississippi territorial waters, under an MDMR shark endorsement.',
    status: 'Seasonal',
    limitations: 'The endorsement is limited to Mississippi residents who show proof of passing an MDMR-approved shark identification exam and a protected species safe handling workshop. Finning is unlawful, and sharks must be landed whole. Possession of a list of species, including sand tiger, white, dusky, sandbar and others the rule names, is unlawful (Rules 22-7-09-101, 22-7-09-113).',
    source: rule('22-7-09-113', 'Commercial shark endorsement'),
    checkedOn: CHECKED,
  },
  {
    species: 'Reef Fish (Snapper, Grouper, Tilefish)',
    season: 'Set by the federal reef fish rules; the Mississippi rules read set no separate season.',
    regulatoryBody: 'MDMR / NMFS',
    description: 'Commercial sale of reef fish landed in Mississippi follows the federal Gulf reef fish management plan.',
    status: 'Seasonal',
    limitations: 'No one may sell, barter or trade reef fish without the federal permits and licenses the NOAA Gulf of Mexico Reef Fish plan requires (Rule 22-7-09-103). Minimum lengths for sale include red snapper 13 inches, vermilion snapper 10, lane snapper 8, mutton snapper 18, red grouper 18, with no minimum for tilefish (Rule 22-7-09-100).',
    source: rule('22-7-09-103', 'Reef fish federal permits'),
    checkedOn: CHECKED,
  },
  {
    species: 'Mullet and Other Net-Caught Finfish',
    season: 'The rules read set no mullet season dates.',
    gearType: 'Cast Net, Gill Net, Seine',
    regulatoryBody: 'MDMR',
    description: 'A mullet fishing "set" is one whose sole purpose is catching mullet (Rule 22-5-03-100).',
    status: 'Seasonal',
    limitations: 'During a mullet set, no more than 10 percent by weight may be species other than mullet. Mullet under 10 inches may not be sold or possessed for sale (Rule 22-7-09-100). Gill nets, trammel nets, purse seines, seines, haul seines and fish traps may not be used within 1,200 feet of a public pier, hotel or motel fishing pier, a harbor, or the shoreline of Deer Island, nor in the rivers, bayous and other waters the rule lists (Rules 22-5-04-100, 22-5-04-101). Commercial finfish may not be taken north of the CSX bridges in the three coastal counties, except minnows in the Pascagoula River system (Rule 22-7-04-100). The Commission can set total allowable catch rates and close a fishery (Rule 22-5-07-100).',
    source: rule('22-5-03-100', 'Mullet fishing defined'),
    checkedOn: CHECKED,
  },
];
