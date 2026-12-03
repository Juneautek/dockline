import type { Fishery } from './data';

// North Carolina commercial fisheries, written from Title 15A, Chapter 03 of the North Carolina Administrative Code
// (Marine Fisheries Commission): subchapter 03K (oysters, clams, scallops), 03L (shrimp, crab, lobster) and 03M (finfish).
//
// Every number and date below was read in the rule named on the entry, on the date in `checkedOn`. Anything the rules did
// not say is left out (no peak months, no fees, no year-stamped dates, no unstated quotas). North Carolina leaves most
// seasons, areas and limits to proclamations from the Fisheries Director, so many entries say "set by proclamation" and give
// only what the rule itself fixes. The text was read in the Legal Information Institute's copy of the code.
//
// The earlier Atlantic sea scallop, spiny dogfish, croaker and spot, Spanish and king mackerel, and clam kicking entries
// were dropped because the rules read here do not state them. Subchapter 03J (nets, pots and dredges) was not read.

const CHECKED = '2026-10-29';
const LII = 'https://www.law.cornell.edu/regulations/north-carolina/15A-N-C-Admin-Code-';

const rule = (id: string, title: string) => ({ label: `15A NCAC ${id.replace('-', ' .')} (${title})`, url: `${LII}${id}` });

export const northCarolinaFisheries: Fishery[] = [
  {
    species: 'Shrimp',
    season: 'It is unlawful to take shrimp until the Fisheries Director opens the season by proclamation. The Director can also set time, area, means and methods, size and quantity (15A NCAC 03L .0101).',
    gearType: 'Shrimp Trawl, Fixed Net, Channel Net, Cast Net, Shrimp Pot',
    regulatoryBody: 'NC Marine Fisheries Commission / Division of Marine Fisheries',
    description: 'Commercial shrimping in North Carolina\'s coastal waters, opened and closed by proclamation.',
    status: 'Seasonal',
    limitations: 'No shrimping by any method from 9 p.m. Friday to 5 p.m. Sunday, except in the Atlantic Ocean, with fixed or channel nets, hand seines, shrimp pots or cast nets, or with a Permit for Weekend Trawling for Live Shrimp (03L .0102). Minimum mesh: 1-1/2 inches for trawls and 1-1/4 inches for fixed nets, channel nets, float nets, butterfly nets and hand seines; none for cast nets. No liners; chafing gear must be at least 4 inches. Combined trawl headrope may not exceed 90 feet in the northern and river areas the rule names, or 220 feet in other listed internal waters (03L .0103).',
    source: rule('03L-0101', 'Shrimp harvest restrictions'),
    checkedOn: CHECKED,
  },
  {
    species: 'Blue Crab (Hard and Peeler)',
    season: 'Open unless closed. The Fisheries Director may close harvest and specify areas, seasons, time periods, means and methods, culling tolerance and limits by proclamation (15A NCAC 03L .0201(f)). Crab trawling is allowed only where and when the Director specifies (03L .0202). From March 1 through August 31, trawls, pots and mechanical clam and oyster methods and commercial crab gear are barred in the crab spawning sanctuaries (03L .0205).',
    gearType: 'Crab Pots, Crab Trawl, Crab Dredge',
    regulatoryBody: 'NC Marine Fisheries Commission / Division of Marine Fisheries',
    description: 'Commercial blue crab harvest in North Carolina, managed under the N.C. Blue Crab Fishery Management Plan.',
    status: 'Seasonal',
    limitations: 'No more than 10 percent by number of a container may be male or immature female hard crabs under 5 inches (tip of spike to tip of spike). Crabs under 5 inches must be sorted into separate containers for soft crabs, pink and red-line peelers, white-line peelers, and from March 1 through October 31 male crabs for peeler bait. No more than 5 percent white-line peelers in a container of pink and red-line peelers. White-line peelers may not be sold, and male white-line peelers may not be possessed from June 1 through September 1 (03L .0201). Hard crab trawls need mesh of at least 3 inches (4 inches in the western Pamlico Sound area the rule describes); soft and peeler crab trawls need mesh of at least 2 inches and a combined headrope of no more than 25 feet (03L .0202). Crab pots follow 15A NCAC 03J .0301 and .0302, and the Director can require terrapin excluder devices (03L .0204).',
    source: rule('03L-0201', 'Crab harvest restrictions'),
    checkedOn: CHECKED,
  },
  {
    species: 'Oysters (Public Bottom)',
    season: 'Oysters may be taken from public bottom only from October 15 through March 31. The Director can set the season, times, areas and methods by proclamation within that window (15A NCAC 03K .0201). No taking oysters or clams between sunset and sunrise, and no unloading on Sundays or after sunset (03K .0106).',
    activeMonths: [10, 11, 12, 1, 2, 3],
    regulatoryBody: 'NC Marine Fisheries Commission / Division of Marine Fisheries',
    description: 'Commercial oyster harvest from public bottom, with oysters from shellfish leases and franchises governed by their own rules.',
    status: 'Seasonal',
    limitations: 'By proclamation the Director can set a minimum size not under 3 inches (not under 2-1/2 inches in any case) and a quantity no more than 20 standard U.S. bushels per day for a commercial fishing operation (03K .0201). Oysters must be culled (03K .0202). Harvesters and dealers need shellfish tags (03K .0109). Dredges and mechanical methods are prohibited except by permit on shellfish leases (03K .0108, 03K .0111).',
    source: rule('03K-0201', 'Oyster harvest management'),
    checkedOn: CHECKED,
  },
  {
    species: 'Hard Clams',
    season: 'Mechanical harvest from public bottom is lawful only when the Director opens the season by proclamation: at any time in the Atlantic Ocean and only from December 1 through March 31 in internal waters (15A NCAC 03K .0302).',
    regulatoryBody: 'NC Marine Fisheries Commission / Division of Marine Fisheries',
    description: 'Commercial hard clam harvest from public bottom in internal waters.',
    status: 'Seasonal',
    limitations: 'No more than 6,250 hard clams per commercial fishing operation from public bottom in internal waters. No clam under 1 inch thick may be taken, possessed, sold or purchased, apart from the cases in rule .0305; clams are culled where harvested and undersize clams go back at once (03K .0301). No taking clams between sunset and sunrise (03K .0106). Temporary openings and maintenance dredging can change the limits (03K .0301(b)).',
    source: rule('03K-0301', 'Size and harvest limits of clams'),
    checkedOn: CHECKED,
  },
  {
    species: 'Flounder (Atlantic Ocean Landings)',
    season: 'No calendar season in the rule. From October 1 through April 30, trawls within three miles of the ocean beach from the Virginia line to Cape Lookout must use the larger mesh the rule describes (15A NCAC 03M .0503).',
    gearType: 'Trawl',
    regulatoryBody: 'NC Marine Fisheries Commission / Division of Marine Fisheries',
    description: 'Commercial flounder taken in the Atlantic Ocean.',
    status: 'Seasonal',
    limitations: 'No flounder under 14 inches total length from the Atlantic Ocean in a commercial operation. Landing more than 100 pounds per trip from the Atlantic requires a License to Land Flounder from the Atlantic Ocean for the named vessel, and dealers may not buy more than that without the license. Trawls within three miles from October 1 to April 30 need diamond mesh of 5-1/2 inches or more (6 inches square mesh). Flounder may not be transferred from vessel to vessel. Trawls with smaller mesh may be carried with no more than 100 pounds of flounder per trip from May 1 through October 31, or 200 pounds from November 1 through April 30 (03M .0503).',
    source: rule('03M-0503', 'Flounder'),
    checkedOn: CHECKED,
  },
  {
    species: 'Red Drum, Striped Bass and Mullet',
    season: 'Red drum: the commercial harvest limit year runs September 1 through August 31, in two periods: September 1 through April 30, and May 1 through August 31 plus any remainder (15A NCAC 03M .0501). Striped bass and mullet seasons, areas and quantities are set by proclamation (03M .0202, 03M .0502).',
    regulatoryBody: 'NC Marine Fisheries Commission / Division of Marine Fisheries',
    description: 'Commercial finfish fisheries with annual limits and proclamation-set seasons.',
    status: 'Seasonal',
    limitations: 'Red drum: no gaffs, spears, gigs or boat hooks to take or remove them from nets; no red drum under 18 inches or over 27 inches total length may be possessed. If the commercial limit is projected to be taken in a period, the Director prohibits possession of commercially caught red drum for the rest of that period, and an overage is taken from the next year (03M .0501). Striped bass: no possession from the Cape Fear River and its tributaries, and none from the Roanoke River Management Area in a commercial operation; proclamation seasons run October 1 through April 30 in internal coastal waters with a minimum size of at least 18 inches (03M .0202).',
    source: rule('03M-0501', 'Red drum'),
    checkedOn: CHECKED,
  },
  {
    species: 'Stone Crab and Horseshoe Crab',
    season: 'Stone crab claws may not be removed, taken or possessed from June 15 through August 15 (15A NCAC 03L .0208). Horseshoe crab seasons, areas and quantities are set by proclamation (03L .0207).',
    regulatoryBody: 'NC Marine Fisheries Commission / Division of Marine Fisheries',
    description: 'Stone crab claw harvest and horseshoe crab harvest in North Carolina.',
    status: 'Seasonal',
    limitations: 'Stone crab: bodies may not be possessed and must be returned at once; no claws from egg-bearing crabs; no gigs, spears, grabs or hooks that can puncture or crush the crab; claws must have a forearm of at least 2-3/4 inches (03L .0208). Horseshoe crab: the annual commercial quota is set by the Atlantic States Marine Fisheries Commission plan (03L .0207).',
    source: rule('03L-0208', 'Stone crabs'),
    checkedOn: CHECKED,
  },
];
