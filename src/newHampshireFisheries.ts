import type { Fishery } from './data';

// New Hampshire commercial fisheries, written from Chapter Fis 600 (Marine Fishing Rules) of the New Hampshire Code of
// Administrative Rules (Fish and Game Department), as published by the Legal Information Institute.
//
// Every number and date below was read in the rule named on the entry, on the date in `checkedOn`. Anything the rules did
// not say is left out (no peak months, no fees, no year-stamped dates, no unstated quotas). New Hampshire's commercial licenses are
// set in RSA 211, which was not read, so the entries name the license types the rules mention and nothing more.
//
// The earlier groundfish, bluefin tuna and "menhaden and river herring open June 1" entries were dropped or reworded because
// the rules read here do not state them as written. Striped bass cannot be sold in New Hampshire, so it has no commercial entry.

const CHECKED = '2026-10-29';
const LII = 'https://www.law.cornell.edu/regulations/new-hampshire/N-H-Admin-Code-SS-Fis-';

const rule = (section: string, title: string) => ({ label: `N.H. Code Admin. R. Fis ${section} (${title})`, url: `${LII}${section}` });

export const newHampshireFisheries: Fishery[] = [
  {
    species: 'American Lobster',
    season: 'The rules read set no closed season for lobster (N.H. Code Admin. R. Fis 602).',
    gearType: 'Lobster Traps',
    regulatoryBody: 'NH Fish and Game Department / ASMFC',
    description: 'Commercial lobster and crab fishing under a commercial, limited commercial or part-time commercial lobster and crab license, with trap tags, helper rules and transfer rules (Fis 602.14 to 602.17).',
    status: 'Seasonal',
    limitations: 'Trap limits: a commercial license holder may use no more than 1,200 traps, a limited commercial license holder 600 and a part-time commercial license holder 100. No trap may be larger than 22,950 cubic inches (Fis 602.13). Minimum length is 3-1/4 inches, but 3-17/32 inches for vessels federally permitted in Lobster Management Area 3 and 3-3/8 inches for those permitted in Areas 2, 4, 5, 6 and the Outer Cape; maximum length is 5 inches (5-1/4 in some areas, 6-3/4 in Area 3) (Fis 602.12). V-notched females may not be possessed, and commercial licensees must v-notch and return egg-bearing females (Fis 602.11). Lobsters taken by non-trap methods: 100 per day, or 500 for a trip of five days or longer (Fis 602.08). Every trap carries a trap tag (Fis 602.16).',
    source: rule('602.13', 'Lobster trap limits'),
    checkedOn: CHECKED,
  },
  {
    species: 'Sea Scallops',
    season: 'Taking sea scallops from state waters is prohibited from April 15 to October 31 by hand and from April 15 to November 30 by dredge (Fis 607.02).',
    gearType: 'Scallop Dredge, Hand',
    regulatoryBody: 'NH Fish and Game Department',
    description: 'Sea scallop (Placopecten magellanicus) harvest in state waters, by hand or dredge only.',
    status: 'Seasonal',
    limitations: 'A scallop dredge may be no more than 4 feet wide, with a dredge ring size of 4 inches inside diameter, a minimum mesh of 10 inches, no liners or obstructions, and no chafing gear on top. Chafing gear on the bottom must be halfway between the sweep chain and club stick and no more than two rows of non-overlapping steel rings. No other marine species may be possessed while scalloping (Fis 607.02).',
    source: rule('607.02', 'Sea scallops'),
    checkedOn: CHECKED,
  },
  {
    species: 'Green Sea Urchin',
    season: 'By hand or by pot from October 1 through March 15. By a single sled from December 15 through March 15 (Fis 603.17).',
    activeMonths: [10, 11, 12, 1, 2, 3],
    gearType: 'Hand, Pot, Sled',
    regulatoryBody: 'NH Fish and Game Department',
    description: 'Commercial sea urchin (Strongylocentrotus droebachiensis) harvest.',
    status: 'Seasonal',
    limitations: 'No more than 5 percent of any bulk pile may be urchins under 2 inches in the longest diameter without spines, checked by count of one to three pecks. Undersize urchins are culled at once and returned. A sled has an effective fishing width of 48 inches or less, a metal frame 4 feet wide or less, a checkerboard sweep of twine or 1/4 inch chain no more than 36 inches long with a maximum mesh of 7 inches, and a twine bag, and may not be used in the waters the rule lists (Fis 603.17).',
    source: rule('603.17', 'Sea urchins'),
    checkedOn: CHECKED,
  },
  {
    species: 'Jonah Crab and Rock Crab',
    season: 'The rules read set no closed season for Jonah or rock crab (Fis 607.06).',
    gearType: 'Crab Traps',
    regulatoryBody: 'NH Fish and Game Department / ASMFC',
    description: 'Commercial Jonah and rock crab harvest under a commercial lobster and crab license, a commercial saltwater license or a lobster and crab landing license.',
    status: 'Seasonal',
    limitations: 'Minimum carapace width for Jonah crab is 4-3/4 inches (120.6 mm), measured in a straight line across the widest part of the shell. Only whole crabs may be retained and sold; claws may not be removed before landing. No spawn may be removed from, and no female carrying spawn may be taken, possessed or sold. A licensed seller may use only traps built to Fis 602.10 (Fis 607.06).',
    source: rule('607.06', 'Jonah crab and rock crab'),
    checkedOn: CHECKED,
  },
  {
    species: 'Whelk',
    season: 'The rules read set no whelk season.',
    gearType: 'Whelk Pots and Traps',
    regulatoryBody: 'NH Fish and Game Department',
    description: 'Waved whelk and Stimpson\'s whelk taken for sale.',
    status: 'Seasonal',
    limitations: 'Each pot or trap fishes on a single line and buoy, or on a trawl with a marked buoy at each end. Each buoy and trap is permanently marked with the letter "W" and the licensee\'s first initial and complete last name, though this does not apply to whelks taken as bycatch in lobster traps. Whelk traps may not be raised, hauled or transferred in coastal waters from sunset to one hour before sunrise. No whelk with an overall shell length under 2.5 inches may be possessed (Fis 607.04).',
    source: rule('607.04', 'Whelk'),
    checkedOn: CHECKED,
  },
  {
    species: 'Oysters and Clams',
    season: 'Oysters may not be taken in July and August. Soft-shell clams (Mya arenaria) may be taken only from one-half hour before sunrise to sunset on Saturdays, from the day after Labor Day through May 31 (Fis 605.01, 606.02).',
    gearType: 'Hand Tongs, Hand Rakes, Hand-held Clam Tools',
    regulatoryBody: 'NH Fish and Game Department / NH Department of Environmental Services',
    description: 'Shellfish harvest in New Hampshire waters. These rules are written for licensed individuals and set small limits; commercial harvesting from restricted areas is allowed only under conditions in He-P 2150 of the Department of Health and Human Services.',
    status: 'Seasonal',
    limitations: 'Oysters: a licensed resident may take no more than one-half bushel of unshucked oysters per day, between sunrise and sunset, by hand tongs, hand rakes or by hand; none through the ice or in areas posted closed (Fis 605.01). Mollusks may not be taken from unclassified, prohibited, posted or red-staked areas (Fis 606.02).',
    source: rule('605.01', 'Taking of oysters'),
    checkedOn: CHECKED,
  },
  {
    species: 'Atlantic Menhaden',
    season: 'The rules read give licensing and permit requirements for menhaden, not season dates (Fis 603.21).',
    regulatoryBody: 'NH Fish and Game Department / ASMFC',
    description: 'No one may take, land, possess or transfer Atlantic menhaden on or leaving state waters except under the license and permit requirements of Fis 603.21, which separate "non-directed gear" (pound nets, anchored or stake gillnets, drift gill nets, weirs, fyke nets, trammel nets and floating fish traps) from "small-scale gear" (cast nets, traps, pots, haul seines, hook and line).',
    status: 'Seasonal',
    limitations: 'A New Hampshire licensed wholesale marine species dealer can act as a menhaden dealer under the section; the rest of the section covers reporting and landing conditions (Fis 603.21).',
    source: rule('603.21', 'Atlantic menhaden'),
    checkedOn: CHECKED,
  },
];
