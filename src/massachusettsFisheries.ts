import type { Fishery } from './data';

// Massachusetts commercial fisheries, written from 322 CMR (Division of Marine Fisheries), mainly 322 CMR 6.00 (Regulation
// of Catches), as published by the Legal Information Institute.
//
// Every number and date below was read in the section named on the entry, on the date in `checkedOn`. Anything the
// regulations did not say is left out (no peak months, no fees, no unstated quotas, no year-stamped dates). Several
// Massachusetts regulations carry dated steps for future years (the whelk gauge width) or declared limits, so those
// entries describe the pattern and say that the regulation must be read for the current figure. Federally managed fisheries
// such as sea scallops and groundfish are mostly set by federal rules and are covered only where 322 CMR sets a state rule.
//
// The earlier Cape Cod spiny dogfish, northeast groundfish, bluefin tuna and offshore sea scallop fleet entries were dropped
// or reworded because the sections read here do not state them as written.

const CHECKED = '2026-10-29';
const LII = 'https://www.law.cornell.edu/regulations/massachusetts/322-CMR-';

const rule = (section: string, title: string) => ({ label: `322 CMR ${section} (${title})`, url: `${LII}${section.replace('.', '-')}` });

export const massachusettsFisheries: Fishery[] = [
  {
    species: 'American Lobster',
    season: 'Commercial lobster fishing with traps is prohibited in the Outer Cape Lobster Conservation Management Area from February 1 through April 30. All traps must be out of the water before the closure (322 CMR 6.02(7)).',
    gearType: 'Lobster Traps',
    regulatoryBody: 'MA Division of Marine Fisheries / ASMFC',
    description: 'Commercial lobster fishing under a commercial coastal or offshore lobster permit, with trap tags, trap limits and area rules (322 CMR 6.13, 6.31, 6.33).',
    status: 'Seasonal',
    limitations: 'Lobster size is measured by carapace length from the rear of the eye socket parallel to the center line to the rear of the shell, with minimum and maximum sizes set by lobster management area (322 CMR 6.02). Female lobsters bearing a v-notch are protected, with area-specific v-notching standards. Each trap must carry a trap tag (6.31).',
    source: rule('6.02', 'Lobster conservation and management'),
    checkedOn: CHECKED,
  },
  {
    species: 'Striped Bass (Commercial)',
    season: 'The commercial season begins on the first open fishing day on or after June 16 and ends when the quota is reached or on November 15, whichever comes first. It is further regulated by open and closed fishing days (322 CMR 6.07).',
    regulatoryBody: 'MA Division of Marine Fisheries / ASMFC',
    description: 'Commercial striped bass fishing needs a commercial permit and a regulated fishery permit for striped bass. Fish must be sold only to dealers authorized as primary buyers of striped bass, who affix a Striped Bass ID Tag at the time of primary purchase.',
    status: 'Seasonal',
    limitations: 'The commercial minimum size is 35 inches total length. The annual commercial quota follows the ASMFC plan, reduced by any overage from the previous year. A person who wants to keep striped bass for personal use only may instead use a recreational saltwater permit (322 CMR 6.07).',
    source: rule('6.07', 'Striped bass fishery'),
    checkedOn: CHECKED,
  },
  {
    species: 'Green Sea Urchin',
    season: 'Mobile gear including urchin dredges: closed March 1 through October 31. SCUBA or other non-mobile methods: closed May 1 through August 31 (322 CMR 6.24).',
    activeMonths: [11, 12, 1, 2],
    gearType: 'Urchin Dredge, SCUBA',
    regulatoryBody: 'MA Division of Marine Fisheries',
    description: 'Commercial harvest of green sea urchins (Strongylocentrotus droebachiensis) from waters under the Commonwealth\'s jurisdiction.',
    status: 'Seasonal',
    limitations: 'No more than 5 percent of any batch may measure under 2 inches in the longest diameter without spines, and sublegal urchins are culled at once and returned to the sea. Dredging in areas closed to mobile gear is limited to a single dredge built to the width specifications in the regulation (322 CMR 6.24).',
    source: rule('6.24', 'Sea urchin management'),
    checkedOn: CHECKED,
  },
  {
    species: 'Edible Crabs (Blue, Jonah and Rock)',
    season: 'The sections read set no closed season for edible crabs (322 CMR 6.19).',
    gearType: 'Crab Traps',
    regulatoryBody: 'MA Division of Marine Fisheries',
    description: 'Blue crabs and Cancer crabs (Jonah and rock) taken under a commercial coastal or offshore lobster permit.',
    status: 'Seasonal',
    limitations: 'No blue crab under 5 inches across the shell tip to tip of the longest spines. Jonah crabs under 4-3/4 inches carapace width may not be taken, possessed or landed. Only whole Cancer crabs may be landed, not parts. No egg-bearing crab, or one with eggs removed, may be taken, possessed or landed (322 CMR 6.19).',
    source: rule('6.19', 'Edible crab management'),
    checkedOn: CHECKED,
  },
  {
    species: 'Whelk (Knobbed and Channeled)',
    season: 'The sections read set no whelk season.',
    gearType: 'Whelk Pots',
    regulatoryBody: 'MA Division of Marine Fisheries / ASMFC',
    description: 'Commercial whelk fishing, where legal size is checked with a chute gauge. The legal size rises gradually to match the size at which half of female whelks are mature (322 CMR 6.21).',
    status: 'Seasonal',
    limitations: 'The chute gauge is at least 6 inches long by 1-1/2 inches high, and its internal width increases in steps on dates the regulation lists, from 3-1/8 inches up to 3-5/8 inches. A whelk that can pass through the gauge in the required orientation may not be retained, possessed or landed. A commercial fisher must carry a gauge that meets the specifications (322 CMR 6.21).',
    source: rule('6.21', 'Whelk conservation and management'),
    checkedOn: CHECKED,
  },
  {
    species: 'Quahogs, Soft-Shell Clams and Oysters',
    season: 'The sections read set no statewide season dates.',
    regulatoryBody: 'MA Division of Marine Fisheries',
    description: 'Commercial shellfish harvested for primary purchase by a dealer, including aquaculture product.',
    status: 'Seasonal',
    limitations: 'Quahogs must be at least one inch of shell thickness (hinge width), and soft-shell clams at least two inches in longest diameter (322 CMR 6.20). Harvest and landing can be restricted when marine biotoxins are present (322 CMR 6.38). Quahog dredging in state waters has its own management rules (322 CMR 6.36).',
    source: rule('6.20', 'Quahogs, soft shelled clams and oysters'),
    checkedOn: CHECKED,
  },
  {
    species: 'Atlantic Sea Scallop (State Rule)',
    season: 'The section read sets no season dates; it sets a minimum size and landing rules (322 CMR 6.05).',
    regulatoryBody: 'MA Division of Marine Fisheries / NMFS',
    description: 'Sea scallops (Placopecten magellanicus) landed by commercial fishermen permitted under 322 CMR 7.01.',
    status: 'Seasonal',
    limitations: 'It is unlawful to fish for, catch, take, have on board or off-load sea scallops with shells under 3-1/2 inches from the hinge to the outer edge, except that smaller scallops may make up no more than 10 percent of the lot (322 CMR 6.05). Bay scallops must show a well-defined raised annual growth line at least ten millimeters from the hinge (322 CMR 6.11).',
    source: rule('6.05', 'Atlantic sea scallop management'),
    checkedOn: CHECKED,
  },
  {
    species: 'Atlantic Menhaden',
    season: 'January 1 through May 14: trip limit applies to all commercial fishers, and all menhaden fishing must be within state waters. Landing more than once per calendar day is unlawful (322 CMR 6.43). Other periods follow the declared limits in the same regulation.',
    regulatoryBody: 'MA Division of Marine Fisheries / ASMFC',
    description: 'Commercial menhaden fishing under the ASMFC plan, with trip limits, storage rules, bait dealer permits and a declare-and-publish system for limit changes.',
    status: 'Seasonal',
    limitations: 'All menhaden must be brought aboard and immediately stored in level-filled barrels or fish totes, so the catch can be counted. A permitted fish weir with a menhaden endorsement has a higher trip limit (322 CMR 6.43).',
    source: rule('6.43', 'Atlantic menhaden management'),
    checkedOn: CHECKED,
  },
];
