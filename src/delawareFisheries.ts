import type { Fishery } from './data';

// Delaware commercial fisheries, written from Title 7 (Natural Resources and Environmental Control), Division of Fish and
// Wildlife, of the Delaware Administrative Code: regulations 3200 (horseshoe crabs), 3500 (tidal finfish), 3588 (Atlantic
// menhaden), 3700 (shellfish: conch, crabs, hard clams, lobsters, oysters) and the related penalty provisions.
//
// Every number and date below was read in the regulation named on the entry, on the date in `checkedOn`. Anything the
// regulations did not say is left out (no peak months, no fees, no year-stamped dates, no unstated quotas). The crab pot
// seasons are set in the Delaware Code (Title 7), which was not read. The text was read in the Legal Information Institute's
// copy of the code.
//
// The earlier "blue crab March 1 to November 30" and "inland bays hard clamming year-round" claims were dropped or reworded,
// because the regulations read do not state them. The commercial American eel entry was dropped for the same reason.

const CHECKED = '2026-10-29';
const LII = 'https://www.law.cornell.edu/regulations/delaware/7-Del-Admin-Code-SS-';

const rule = (section: string, title: string) => ({ label: `7 Del. Admin. Code ${section} (${title})`, url: `${LII}${section}` });

export const delawareFisheries: Fishery[] = [
  {
    species: 'Blue Crab (Pots and Dredge)',
    season: 'Crab pot and crab dredge seasons are set in Title 7 of the Delaware Code, which the regulations refer to but do not repeat. Crabs and conchs may be taken on any Sunday (7 Del. Admin. Code 3701-3704).',
    gearType: 'Crab Pots, Crab Dredge',
    regulatoryBody: 'DNREC Division of Fish and Wildlife',
    description: 'Commercial blue crab fishing under a commercial crab pot license or a commercial crab dredge license. Crab dredge licenses are issued by an annual lottery on the first working day in January while licenses remain (3701-3708).',
    status: 'Seasonal',
    limitations: 'A commercial crab pot licensee may not fish more pots than the license stipulates (3715-3719). Each crab pot carries a buoy in the licensee\'s assigned color code, and the vessel displays a panel with the color code and number (3715-3716). Failing to tend crab pots is an offense (3715-3717). Fish pots may not be used to harvest crabs illegally (3715-3718).',
    source: rule('3715-3719', 'Maximum number of crab pots authorized to be fished'),
    checkedOn: CHECKED,
  },
  {
    species: 'Horseshoe Crab',
    season: 'Dredging horseshoe crabs is unlawful from January 1 through June 30, and after June 30 female horseshoe crabs may not be dredged. Collecting from state land to the east of Port Mahon Road is allowed for adult males, Monday through Friday, from June 8 through July 31, under a collecting permit. Collecting at night is prohibited (7 Del. Admin. Code 3200-3.0, 3200-13.0).',
    gearType: 'Dredge, Hand Collection',
    regulatoryBody: 'DNREC Division of Fish and Wildlife / ASMFC',
    description: 'Commercial horseshoe crab collecting and dredging, under a horseshoe crab commercial collecting or dredge permit. Dredge permits are issued by lottery (3200-8.0).',
    status: 'Seasonal',
    limitations: 'The annual harvest limits follow the sex-specific allocations the Atlantic States Marine Fisheries Commission sets. When the Department finds 95 percent of a sex-specific allocation landed, it sets a date and time to close that part of the fishery for the rest of the year, and an overage is subtracted from the next year\'s allocation (3200-14.0). No one may possess a horseshoe crab without a receipt from a permit holder, except commercial eel licensees (3200-6.0). Dredging is restricted on leased shellfish grounds (3200-7.0). There are horseshoe crab sanctuaries (3200-9.0).',
    reportingRequirements: 'Permit holders must submit reports under 7 Del. Admin. Code 3200-10.0.',
    source: rule('3200-3.0', 'Horseshoe crab seasons and closed harvest areas'),
    checkedOn: CHECKED,
  },
  {
    species: 'Striped Bass (Commercial)',
    season: 'Gill net: February 15 through May 31, with a second period from November 15 through December 31 if more than 2 percent of the first allocation was not landed. Hook and line: April 1 through December 31. A fisherman must register in writing with the Department, by February 1 for the first gill net period and by November 1 for the second (3501-3505).',
    gearType: 'Gill Net, Hook and Line',
    regulatoryBody: 'DNREC Division of Fish and Wildlife / ASMFC',
    description: 'Commercial striped bass fisheries, which the regulation treats as three separate fisheries, each with an equal share per registered participant.',
    status: 'Seasonal',
    limitations: 'Gill nets with stretched mesh over 4 inches may be used February 15 through 19 and May 2 through 31 only if the net is drifted. Every landed striped bass must have a harvest tag issued by the Department locked through the mouth and gill opening, and a fisherman may not land more than the pounds assigned. Tags may be transferred only before they are issued (3501-3505).',
    source: rule('3501-3505', 'Striped bass commercial fishing seasons'),
    checkedOn: CHECKED,
  },
  {
    species: 'Summer Flounder and Black Sea Bass',
    season: 'No calendar season for commercial landings. A commercial fisherman may land, sell or trade black sea bass only with a black sea bass landing permit from the Department (3501-3507).',
    regulatoryBody: 'DNREC Division of Fish and Wildlife / ASMFC',
    description: 'Commercial black sea bass is split by the Department into a pot fishery and a hook and line fishery, with 96 percent of the state quota to the pot fishery and 4 percent to hook and line.',
    status: 'Seasonal',
    limitations: 'Commercial black sea bass under 11 inches total length (excluding the caudal filament) may not be possessed (3501-3507). The pot fishery permit goes only to an owner of a vessel permitted by NMFS for black sea bass who meets the history rule in the regulation. Summer flounder: 16 inches January 1 through May 31 and 17-1/2 inches June 1 through December 31, with a 14-inch exception for persons holding a valid bill of sale or similar proof (3503-3511).',
    source: rule('3501-3507', 'Black sea bass size limit, trip limits, seasons, quotas'),
    checkedOn: CHECKED,
  },
  {
    species: 'Oysters (Natural Beds)',
    season: 'Oysters may be harvested from the State\'s natural beds only during a season the Department establishes (3765-3772). The direct market quota from state natural beds is also set annually (3765-3768).',
    regulatoryBody: 'DNREC Division of Fish and Wildlife',
    description: 'Commercial oyster harvest from natural oyster beds, with harvesting control dates, licensee requirements and set landing areas (3765-3769 to 3765-3773).',
    status: 'Seasonal',
    limitations: 'Oysters harvested for direct sale from the natural beds must measure at least 2-3/4 inches between the two most distant points of the shell edge; oysters under that size may not make up more than 5 percent by number of any landed bushel (3765-3774). Commercial shellfishing is prohibited on Sunday (3701-3704).',
    source: rule('3765-3772', 'Oyster harvesting seasons'),
    checkedOn: CHECKED,
  },
  {
    species: 'Hard Clams',
    season: 'Tong and rake license holders may harvest on any date except Sunday. Dredge license holders likewise, at permitted times. Clams may not be taken on Sundays between and including Memorial Day and Labor Day (3725-3726, 3725-3727).',
    gearType: 'Clam Tong, Clam Rake, Clam Dredge',
    regulatoryBody: 'DNREC Division of Fish and Wildlife',
    description: 'Commercial hard clam harvest under a Commercial Clam Tong/Rake License or a Commercial Dredge Clam License.',
    status: 'Seasonal',
    limitations: 'A tong or rake licensee may not harvest on any day or possess at any time more than 2,500 hard clams without a valid receipt for the excess. A dredge licensee may harvest any number of hard clams (3725-3726, 3725-3727). Dredges are restricted in taking shellfish (3701-3705), and some growing areas are closed to clam harvest (3701-3706).',
    source: rule('3725-3726', 'Hard clams, commercial tong/rake license'),
    checkedOn: CHECKED,
  },
  {
    species: 'Lobster and Conch',
    season: 'Lobster pots: no setting, tending or taking lobsters February 1 through March 31. Gear may be removed February 1 through 14, and set (untended) March 25 through 31. No harvest on Sundays (3755-2.0).',
    gearType: 'Lobster Pots, Conch Pots, Conch Dredge',
    regulatoryBody: 'DNREC Division of Fish and Wildlife',
    description: 'Commercial lobster pot fishing under a Commercial Lobster Pot License, and commercial conch harvest under conch pot or dredge licenses, which are allotted by the same annual lottery as crab dredge licenses (3701-3708, 3710-3712).',
    status: 'Seasonal',
    limitations: 'No more than 50 lobster pots (3755-2.0). Channeled conch must be at least 6 inches long or 3-1/8 inches across the whorl, and knobbed conch at least 5 inches long or 3 inches across the whorl, with a tolerance of five undersize conchs per 60 pounds (3710-3711). Lobster pots have design rules and an electronic tracking device rule (3755-1.0, 3755-4.0).',
    source: rule('3755-2.0', 'Lobster pot season and limits'),
    checkedOn: CHECKED,
  },
  {
    species: 'Atlantic Menhaden',
    season: 'Open from 12:01 a.m. January 1 until the Department finds the annual quota landed, then orders the directed fishery closed (3588-1.0).',
    regulatoryBody: 'DNREC Division of Fish and Wildlife / ASMFC',
    description: 'Commercial menhaden fishery under a commercial food fishing license, with an annual quota set under the Atlantic States Marine Fisheries Commission plan and a bycatch allowance, reporting rules and landing restrictions (3588-2.0 to 3588-4.0).',
    status: 'Seasonal',
    source: rule('3588-1.0', 'Atlantic menhaden quota'),
    checkedOn: CHECKED,
  },
];
