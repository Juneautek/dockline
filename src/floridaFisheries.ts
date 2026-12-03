import type { Fishery } from './data';

// Florida commercial fisheries, written from Division 68B (Marine Fisheries) of the Florida Administrative Code
// (Fish and Wildlife Conservation Commission): chapters 68B-12 (king mackerel), 68B-13 (stone crabs), 68B-14 (reef
// fish), 68B-17 (hard clams), 68B-23 (Spanish mackerel), 68B-24 (spiny lobster), 68B-31 (shrimp), 68B-35 (pompano),
// 68B-39 (mullet), 68B-45 (blue crab) and 68B-61 (blue runner).
//
// Every number and date below was read in the rule named on the entry, on the date in `checkedOn`. Anything the rules did
// not say is left out (no peak months, no fees, no year-stamped dates, no catch totals). The text was read in the Legal
// Information Institute's copy of the code, because the state's rules site refuses automated requests.
//
// The earlier Cedar Key hard clam aquaculture, golden tilefish season and Dry Tortugas mutton snapper closure entries were
// dropped or folded into the reef fish entry, because the rules read do not support them as written.

const CHECKED = '2026-10-29';
const LII = 'https://www.law.cornell.edu/regulations/florida/Fla-Admin-Code-Ann-R-';

const rule = (section: string, title: string) => ({ label: `Fla. Admin. Code r. ${section} (${title})`, url: `${LII}${section.replace('.', '-')}` });

export const floridaFisheries: Fishery[] = [
  {
    species: 'Stone Crab',
    season: 'October 15 through May 1. From May 2 through October 14 no one may harvest, possess, sell or offer for sale any stone crab or part of one, apart from claws a dealer put in inventory before May 2 (Fla. Admin. Code r. 68B-13.005).',
    activeMonths: [10, 11, 12, 1, 2, 3, 4, 5],
    gearType: 'Stone Crab Traps',
    regulatoryBody: 'FWC',
    description: 'Commercial stone crab claw fishery. A saltwater products license and a stone crab endorsement are required (r. 68B-13.006).',
    status: 'Seasonal',
    limitations: 'Only legal claws may be possessed: a forearm of at least 2-7/8 inches, measured from the elbow to the tip of the lower immovable finger. Whole stone crabs and bodies may not be possessed or transported, except temporarily in a checker box while at sea. No claws from egg-bearing females, and no egg-bearing female aboard (r. 68B-13.007). Traps are wood, plastic or wire, no larger than 24 by 24 by 24 inches (8 cubic feet), with escape rings and a degradable panel, and with throat sizes set in the rule (r. 68B-13.008). A device that can puncture, crush or injure the crab, such as a spear or hook, may not be used. Traps are also governed by the stone crab trap limitation program (r. 68B-13.010).',
    source: rule('68B-13.005', 'Stone crab season'),
    checkedOn: CHECKED,
  },
  {
    species: 'Spiny Lobster',
    season: 'August 6 through March 31 in state waters. Closed April 1 through August 5. Traps may be baited and placed in the water beginning the Saturday after the recreational two-day sport season in July, but no lobster may be harvested or sold from them before August 6. All traps must be out of state waters by April 10; extensions of up to 10 more days are granted only for hazardous weather, medical emergency or equipment breakdown (r. 68B-24.005).',
    activeMonths: [8, 9, 10, 11, 12, 1, 2, 3],
    gearType: 'Lobster Traps, Diving, Bully Net, Hoop Net',
    regulatoryBody: 'FWC',
    description: 'Commercial spiny lobster fishing. A crawfish endorsement (trap number) on a saltwater products license with a restricted species endorsement is required, and a commercial dive permit to harvest in commercial quantities by diving (r. 68B-24.0055).',
    status: 'Seasonal',
    limitations: 'No lobster with a carapace of 3 inches or less, or a separated tail under 5-1/2 inches (r. 68B-24.003). Traps are wood or plastic, no larger than 3 by 2 by 2 feet, with a degradable panel on plastic traps and throats on the top (r. 68B-24.006). Each trap carries a buoy of at least 6 inches, no more than 15 feet of buoy line floating on the surface inshore of the Territorial Sea Line, the harvester\'s crawfish number on trap and buoy, and a current annual trap tag. Lobster taken from traps after March 31 must be returned alive and unharmed.',
    source: rule('68B-24.005', 'Spiny lobster seasons'),
    checkedOn: CHECKED,
  },
  {
    species: 'Shrimp (Food and Live Bait)',
    season: 'Seasons depend on the region. No harvest April 1 through May 31 in the inside waters of Nassau, Duval, St. Johns, Putnam, Flagler and Clay counties, or from the Florida East Coast Shrimp Bed, except east of the line the rule gives by coordinates off the northeast coast. Miami-Dade County waters are open for food shrimp November 1 through May 31 and closed June 1 through October 31. The Big Bend Region is closed July 1 through August 31. Specified waters of Franklin County have their own closures (r. 68B-31.005).',
    gearType: 'Shrimp Trawl, Cast Net',
    regulatoryBody: 'FWC',
    description: 'Commercial food shrimp and live bait shrimp harvest in Florida waters, which the rules divide into the Northeast, Southeast, Southwest, Big Bend and Northwest regions.',
    status: 'Seasonal',
    limitations: 'In the northeast inside waters, food shrimp producers may not harvest on Saturdays, Sundays or legal state holidays (apart from the Friday after Thanksgiving), and only in daylight. In Miami-Dade, there is a weekly closure from 6 a.m. Saturday to 6 a.m. Sunday during the season. Gear, bycatch reduction and turtle excluder device rules are set region by region (r. 68B-31.006 to 68B-31.0065). Year-round closed areas are listed in r. 68B-31.008. Food and live bait shrimp producers need a saltwater products license with a restricted species endorsement, and food shrimp producers in the inland waters of Nassau, Duval, St. Johns and Flagler counties also need a commercial food shrimp production license (r. 68B-31.009).',
    source: rule('68B-31.005', 'Shrimp seasons'),
    checkedOn: CHECKED,
  },
  {
    species: 'Blue Crab',
    season: 'No general closed season. Regional trap closures of up to ten days remove lost and abandoned traps, in alternate years by region, and in the Gulf Seasonal Closure Region no blue crab trap may be placed, fished or soaked from September 20 through October 4 each year (r. 68B-45.0045).',
    gearType: 'Crab Traps',
    regulatoryBody: 'FWC',
    description: 'Commercial blue crab trap fishery, under a blue crab endorsement and the effort management program (r. 68B-45.007).',
    status: 'Seasonal',
    limitations: 'Commercial harvesters may not possess blue crabs under 5 inches (tip to tip of the lateral spines) in quantities over 5 percent of the total number in each container; the size limit does not apply to peeler crabs (r. 68B-45.003). Traps are wire with mesh of at least 1-1/2 inches, throats on a vertical surface, no larger than 24 by 24 by 24 inches, with a degradable panel, a buoy of at least 6 inches, no more than 5 feet of buoy line floating, and the harvester\'s blue crab endorsement number affixed (r. 68B-45.004). Traps found in state waters during a closure are a public nuisance and are disposed of.',
    source: rule('68B-45.0045', 'Blue crab closed seasons'),
    checkedOn: CHECKED,
  },
  {
    species: 'Mullet (Striped and Silver)',
    season: 'Silver mullet: no commercial harvest on any weekend from July 1 through January 31, and none in the East Region in February. Striped mullet: no daily commercial limit in most waters, but from November 1 through January 31 commercial harvest in named waters of the Manatee and Peace rivers and Coral Creek is limited to the recreational bag (r. 68B-39.0041, 68B-39.005).',
    gearType: 'Cast Net, Beach or Haul Seine, Hook and Line',
    regulatoryBody: 'FWC',
    description: 'Commercial mullet harvest in Florida waters.',
    status: 'Seasonal',
    limitations: 'Commercial harvesters may not harvest, land or possess striped mullet under 11 inches fork length, apart from up to 10 percent of the whole weight in possession. Mullet must be landed whole (r. 68B-39.003). Allowed gear is a cast net up to 14 feet stretched (no more than two per vessel), a beach or haul seine up to 500 square feet (no more than two), hook and line, snagging and spearing. Possessing mullet beyond the recreational bag limit together with a gill or entangling net is prohibited (r. 68B-39.006).',
    source: rule('68B-39.0041', 'Mullet commercial limits'),
    checkedOn: CHECKED,
  },
  {
    species: 'Spanish and King Mackerel',
    season: 'Spanish mackerel, East Coast Region: March 1 through the last day of February. West Coast Region: April 1 through March 31 (r. 68B-23.005). King mackerel (Gulf-Atlantic): state waters close to commercial harvest whenever the adjacent federal waters are closed (r. 68B-12.0046).',
    regulatoryBody: 'FWC / NMFS',
    description: 'Commercial mackerel harvest in Florida waters. Spanish mackerel has regional commercial seasons and vessel limits (r. 68B-23.004).',
    status: 'Seasonal',
    limitations: 'Harvesting king mackerel over the bag and possession limits needs a saltwater products license with a restricted species endorsement and a federal commercial permit for king mackerel (r. 68B-12.0046). Commercial vessels are subject to the commercial vessel limits in adjacent federal waters unless the federal waters are closed. A vessel with legally caught king mackerel may transit and land in closed state waters if the trip is direct and continuous and fishing gear is stowed.',
    source: rule('68B-23.005', 'Spanish mackerel seasons'),
    checkedOn: CHECKED,
  },
  {
    species: 'Reef Fish (Snapper, Grouper, Tilefish)',
    season: 'Whenever the adjacent federal waters are closed to commercial harvest of a species, the corresponding state waters are closed too, and buying, selling or exchanging that species is prohibited (r. 68B-14.0045).',
    regulatoryBody: 'FWC / NMFS',
    description: 'Commercial harvest of Gulf and South Atlantic reef fish in state waters. A saltwater products license with a restricted species endorsement is required, plus a federal commercial reef fish permit in the Gulf, or a federal snapper-grouper permit in the Atlantic (r. 68B-14.0045).',
    status: 'Seasonal',
    limitations: 'For red snapper, red, gag, black, yellowfin, yellowmouth, yellowedge and snowy grouper, scamp, and goldface, blueline and golden tilefish, the Gulf individual fishing quota rules at 50 CFR 622.21 and 622.22 apply, including the dealer endorsement and account requirements (r. 68B-14.0046). Sellers must present state and federal licenses and permits, and wholesale dealers must confirm them before buying.',
    source: rule('68B-14.0045', 'Commercial harvest requirements for reef fish'),
    checkedOn: CHECKED,
  },
  {
    species: 'Hard Clams',
    season: 'The rules read set no closed season for hard clams.',
    gearType: 'Hand, Rake, Tong',
    regulatoryBody: 'FWC / FDACS',
    description: 'Commercial hard clam harvest from Florida waters, under a saltwater products license with a shellfish endorsement. The endorsement requires proof of an approved shellfish harvest and post-harvest training course completed within the last 12 months (r. 68B-17.009).',
    status: 'Seasonal',
    limitations: 'Clams under 1 inch thick across the hinge must be returned alive immediately after sorting; no more than 3 percent undersize by count in any container. No more than 1 bushel of unsorted clams aboard, and no unsorted clams aboard a vessel under power (r. 68B-17.003). Clams may be harvested only by feet, hands, rakes or tongs meeting the rule\'s specifications; no rake or dredge pulled under power without a Special Activity License, and no mechanical device in a grass bed (r. 68B-17.006).',
    source: rule('68B-17.003', 'Hard clam size limit'),
    checkedOn: CHECKED,
  },
  {
    species: 'Pompano and Blue Runner',
    season: 'The rules read set no closed season for pompano. Inside the Special Permit Zone, permit (a different fish) may not be harvested or sold in April, May, June and July (r. 68B-35.006).',
    regulatoryBody: 'FWC',
    description: 'Commercial pompano harvest, and blue runner harvest under a saltwater products license (r. 68B-61.009).',
    status: 'Seasonal',
    limitations: 'Commercial harvesters may not harvest, possess or land pompano or permit under 11 inches fork length or over 20 inches, and none may be bought or sold outside that range (r. 68B-35.003). A pompano endorsement requires a vessel saltwater products license with a restricted species endorsement and a commercially registered vessel of at least 22 feet documented length (25 feet with forward-mounted primary power) (r. 68B-35.005). No one may harvest or land more than 100 blue runner a day, or harvest blue runner commercially, without a valid saltwater products license (r. 68B-61.009).',
    source: rule('68B-35.003', 'Pompano size limits'),
    checkedOn: CHECKED,
  },
];
