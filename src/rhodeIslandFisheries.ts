import type { Fishery } from './data';

// Rhode Island commercial fisheries, written from Chapter 90 (Marine Fisheries) of Title 250 of the Rhode Island Code of
// Regulations (Department of Environmental Management): Part 3 (finfish), Part 4 (shellfish) and Part 5 (lobsters, crabs and
// other crustaceans).
//
// Every number and date below was read in the section named on the entry, on the date in `checkedOn`. Anything the rules did
// not say is left out (no peak months, no fees, no unstated quotas). Several Rhode Island rules carry the dates and
// allocations for the current period, such as shellfish management area seasons and the quota split for summer flounder,
// so those entries describe the pattern and say that the rule must be read for the current dates. The text was read in the
// Legal Information Institute's copy of the code.
//
// The earlier Point Judith squid, floating fish trap, and Atlantic sea scallop "April 1 to March 31" entries were dropped
// or reworded because the sections read here do not state them as written.

const CHECKED = '2026-10-29';
const LII = 'https://www.law.cornell.edu/regulations/rhode-island/250-RICR-90-00-';

const rule = (section: string, title: string) => ({ label: `250-RICR-90-00-${section} (${title})`, url: `${LII}${section}` });

export const rhodeIslandFisheries: Fishery[] = [
  {
    species: 'Bay Quahog',
    season: 'Open daily in waters other than shellfish management areas. In the management areas, seasons are set area by area: some are open daily, some closed, and several (Greenwich Bay sub-areas 1 and 2, Bissel Cove/Fox Island, Bristol Harbor) have default seasons of limited morning hours from December through April (250-RICR-90-00-4.7).',
    regulatoryBody: 'RI DEM Division of Marine Fisheries',
    description: 'Commercial quahog harvest under a commercial shellfish license, with a shellfish harvester education certification required (Part 11).',
    status: 'Seasonal',
    limitations: 'Minimum size is one inch of shell thickness (hinge width). Management area seasons change, with the Director setting the schedule and recommendations due 60 days before the first proposed opening date. Shoredigging is open daily in several areas that restrict other methods. Commercial shellfish must be tagged and handled and kept at the required temperature (250-RICR-90-00-4.17 to 4.19).',
    source: rule('4.7', 'Bay quahog'),
    checkedOn: CHECKED,
  },
  {
    species: 'Whelk (Channeled and Knobbed)',
    season: 'Open daily in all marine waters of the state (250-RICR-90-00-4.8).',
    gearType: 'Whelk Pots',
    regulatoryBody: 'RI DEM Division of Marine Fisheries',
    description: 'Commercial whelk fishery, closed to non-residents.',
    status: 'Seasonal',
    limitations: 'Minimum size is 2-1/4 inches of shell height, measured with the whelk retracted and its operculum against a flat surface. The commercial possession limit is 35 bushels per vessel per day, and each eligible license holder may set no more than 300 whelk pots at any time (250-RICR-90-00-4.8).',
    source: rule('4.8', 'Whelk'),
    checkedOn: CHECKED,
  },
  {
    species: 'Oysters, Soft-Shell Clams and Sea Scallops',
    season: 'Oysters: the quahog seasons apply from September 15 through May 15, and taking oysters anywhere in state waters is prohibited from May 16 through September 14. Soft-shell clams follow the quahog seasons and areas. Sea scallops are open daily outside the management areas (250-RICR-90-00-4.10, 4.9, 4.15).',
    regulatoryBody: 'RI DEM Division of Marine Fisheries',
    description: 'Commercial shellfish harvest under the shellfish license, with possession limits that differ for recreational and commercial licensees.',
    status: 'Seasonal',
    limitations: 'Minimum sizes: oysters 3 inches along the long axis; soft-shell clams 2 inches; sea scallops 3-1/2 inches from the hinge to the farthest part of the shell. Soft-shell clam commercial limit is 12 bushels per person per day. Non-federally permitted commercial vessels may land up to 400 pounds of shucked sea scallops or 50 bushels in shell per day outside the management areas. The Providence and Seekonk Rivers are closed to taking oysters and soft-shell clams, and area-specific oyster closures are listed in 4.10.3.',
    source: rule('4.10', 'Oyster'),
    checkedOn: CHECKED,
  },
  {
    species: 'American Lobster',
    season: 'No calendar season in state waters and LCMA 2. For any person or vessel declared to fish in LCMA 4, no landing of lobsters from April 30 through May 31 each year; pots must be out of the water in a two-week period and may be set one week before the end of the closure (250-RICR-90-00-5.5.4).',
    gearType: 'Lobster Pots',
    regulatoryBody: 'RI DEM Division of Marine Fisheries / ASMFC',
    description: 'Commercial lobster fishing in Rhode Island state waters and Lobster Conservation Management Area 2, with other areas covered in separate subsections of the same rule.',
    status: 'Seasonal',
    limitations: 'State waters and LCMA 2: lobsters must be at least 3-3/8 inches and no more than 5-1/4 inches carapace length. A female with eggs, or one from which eggs were removed, may not be possessed. All legal-sized egg-bearing females must be v-notched in LCMA 2, and v-notched females must go back. Spears, gigs and gaffs may not be used. A vessel may have no more than one pound of lobster meat per person aboard. Every pot needs a valid lobster trap tag from the Director or NOAA Fisheries, and tags go only to holders of a lobster trap allocation (250-RICR-90-00-5.5, 5.4). Lobster pots may not be raised from one hour after sundown to one hour before sunrise.',
    source: rule('5.5', 'Lobster'),
    checkedOn: CHECKED,
  },
  {
    species: 'Blue Crab, Jonah Crab and Horseshoe Crab',
    season: 'Blue crab: January 1 through December 31 (250-RICR-90-00-5.6). Horseshoe crab and Jonah crab: no closed season in the sections read (5.7, 5.8).',
    regulatoryBody: 'RI DEM Division of Marine Fisheries / ASMFC',
    description: 'Crustacean fisheries other than lobster. Blue crab and horseshoe crab harvest is for Rhode Island residents only.',
    status: 'Seasonal',
    limitations: 'Blue crab: at least 5 inches across the shell tip to tip of spike, and no female with visible eggs or with the egg pouch removed. Horseshoe crab: at least 7 inches prosomal width, a Horseshoe Crab Harvest Permit valid for the calendar year, enrollment in an approved electronic logbook program, and electronic trip reports. Jonah crab: whole crabs at least 4-3/4 inches carapace width; the commercial directed fishery is open to lobster trap allocation holders and those who show participation before the control date (250-RICR-90-00-5.6 to 5.8).',
    source: rule('5.6', 'Blue crab'),
    checkedOn: CHECKED,
  },
  {
    species: 'Summer Flounder and Black Sea Bass (Commercial)',
    season: 'Commercial summer flounder and black sea bass are managed by periods that split the annual quota by percentage, with different possession limits in each period. Black sea bass periods are January 1 to April 30, May 1 to June 30, July 1 to August 15, August 16 to September 15, and later periods the rule sets (250-RICR-90-00-3.6, 3.9).',
    regulatoryBody: 'RI DEM Division of Marine Fisheries / ASMFC',
    description: 'Commercial quota fisheries with period allocations and possession limits per person or vessel, plus aggregate and exemption certificate programs (Parts 13, 14 and 23).',
    status: 'Seasonal',
    limitations: 'Minimum size is 11 inches for commercial black sea bass (measured without the tail tendril) and 14 inches for commercial summer flounder. Possession limits and period allocations in the rule are updated as the quota changes, so read the current rule.',
    source: rule('3.6', 'Black sea bass'),
    checkedOn: CHECKED,
  },
  {
    species: 'Menhaden',
    season: 'The commercial fishery in the Menhaden Management Area is open to Rhode Island residents only, on Monday and Thursday of each week, within the seasons and allocations the rule sets (250-RICR-90-00-3.21).',
    gearType: 'Hand-Haul Seine, Cast Net, Floating Gill Net',
    regulatoryBody: 'RI DEM Division of Marine Fisheries / ASMFC',
    description: 'Commercial menhaden fishing within a weekly possession limit while the state quota is not exhausted, with a daily limit when the weekly standing stock estimate reaches the rule\'s biomass floor.',
    status: 'Seasonal',
    limitations: 'In the Management Area, the gear is limited to hand-haul seine, cast net and floating gill net, with a maximum net size set in the rule. The fishery closes when the stock estimate falls to the biomass ceiling the rule describes (250-RICR-90-00-3.21).',
    source: rule('3.21', 'Menhaden'),
    checkedOn: CHECKED,
  },
];
