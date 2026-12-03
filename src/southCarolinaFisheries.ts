import type { Fishery } from './data';

// South Carolina commercial fisheries, written from Chapter 5 of Title 50 of the South Carolina Code of Laws (Fish,
// Game and Watercraft: Saltwater Fisheries), as published by the South Carolina Legislature. South Carolina puts most of its
// commercial fishing rules in this statute rather than in the Code of Regulations, so the statute is the source.
//
// Every number and date below was read in the section named on the entry, on the date in `checkedOn`. Anything the law did
// not say is left out (no peak months, no fees or fines, no year-stamped dates, no catch totals). Many seasons are set each
// year by the Department of Natural Resources inside a window the law gives, so those entries give the window and say so.
//
// The earlier Spanish mackerel and bluefish season, and the snapper-grouper "year-round" entry, were dropped because this
// chapter does not state them.

const CHECKED = '2026-10-29';
const CODE = 'https://www.scstatehouse.gov/code/t50c005.php';

const law = (section: string, title: string) => ({ label: `S.C. Code § ${section} (${title})`, url: CODE });

export const southCarolinaFisheries: Fishery[] = [
  {
    species: 'Shrimp (Trawl)',
    season: 'Trawling for shrimp or prawn in the General Trawling Zone is lawful only during the times and seasons the Department of Natural Resources sets. The department must give at least 24 hours\' notice of opening or closing a commercial season (S.C. Code §§ 50-5-710, 50-5-35).',
    gearType: 'Shrimp Trawl',
    regulatoryBody: 'SC DNR Marine Resources Division',
    description: 'Commercial shrimp trawling in South Carolina\'s General Trawling Zone. Trawling outside the zone is unlawful except as the law provides (§ 50-5-710).',
    status: 'Seasonal',
    limitations: 'Trawling is unlawful during the closed season, and also more than ten minutes before the daily opening time or after the daily closing time during the open season (§ 50-5-710). A shrimp trawl with webbing under 2-1/2 inches stretched mesh and a headrope over 16 feet must have a department-approved bycatch reduction device. A vessel may not have aboard or trawl with trawls whose total footrope exceeds 220 feet, not counting a single try net up to 16 feet or trawls stowed below deck or in a locked bin (§ 50-5-770). During the closed shrimp season no net under 4 inches stretched mesh may be aboard a trawling boat unless stored below deck or in a locked bin, or permitted (§ 50-5-755). Turtle excluder device rules apply (§ 50-5-765).',
    source: law('50-5-710', 'Restrictions on trawling for shrimp'),
    checkedOn: CHECKED,
  },
  {
    species: 'Blue Crab',
    season: 'The department may designate closed seasons and closed or partially closed areas for taking blue crabs by trap on at least 45 days\' public notice. Traps in the water during a closed season or in a closed area may be confiscated (§ 50-5-1345). Crab trawling is lawful only in a season the department sets between December 1 and March 31 (§ 50-5-740).',
    gearType: 'Crab Traps, Crab Trawl',
    regulatoryBody: 'SC DNR Marine Resources Division',
    description: 'Commercial blue crab trap fishery, and crab trawling in the season the department sets.',
    status: 'Seasonal',
    limitations: 'From June 1 through March 14 a commercial trap must have at least two unobstructed circular escape vents of 2-3/8 inches or more on vertical surfaces, one in the upper chamber and all within 2 inches of the partition or base. A single-chamber trap needs at least one vent near the base. Peeler traps are exempt. Traps are wire with mesh of at least 1-1/2 inches, throats on vertical surfaces only, and no larger than 24 by 24 by 24 inches (8 cubic feet) (§ 50-5-545). No setting, moving, fishing or retrieving traps from 9 p.m. to 5 a.m. from April 1 through September 15, or from 7 p.m. to 6 a.m. from September 16 through March 31 (§ 50-5-565). Blue crabs under 5 inches across may not be taken, possessed or sold, apart from peeler crabs delivered to a licensed peeler crab dealer who has acknowledged them in writing (§ 50-5-1310). Taking sponge crabs is prohibited (§ 50-5-1300). A shrimp trawler may keep lawful-size blue crabs taken in the normal course of trawling in shrimp season (§ 50-5-745).',
    source: law('50-5-545', 'Commercial blue crab traps'),
    checkedOn: CHECKED,
  },
  {
    species: 'Oysters and Hard Clams (Shellfish)',
    season: 'The department may set the season for taking shellfish annually, between September 16 and May 15 of the following year. It is unlawful to take shellfish from shellfish grounds in the closed season, and the department can open or close any area at any time of year when conditions warrant (§ 50-5-985).',
    regulatoryBody: 'SC DNR Marine Resources Division',
    description: 'Commercial shellfish harvest from State Shellfish Grounds and permitted commercial shellfish culture and mariculture areas (§§ 50-5-900 to 50-5-997).',
    status: 'Seasonal',
    limitations: 'Hard clams under 1 inch thick may not be taken, possessed, sold, purchased or imported; undersize clams go back to the bottom they came from. Mariculture operations may handle undersize clams under a permit (§ 50-5-990). Commercial and personal harvest is limited to the areas on the permit (§ 50-5-975). Mechanical harvest needs a permit (§ 50-5-970). Taking shellfish from grounds the department or another authorized agency has closed is unlawful (§ 50-5-985).',
    source: law('50-5-985', 'Setting season for taking shellfish'),
    checkedOn: CHECKED,
  },
  {
    species: 'Whelk (Conch) and Trawl or Dredge Permits',
    season: 'The law sets no whelk season.',
    gearType: 'Trawl, Dredge',
    regulatoryBody: 'SC DNR Marine Resources Division',
    description: 'Whelk of the genus Busycon and other marine resources taken by trawl or dredge under a permit for the General Trawling Zone (§ 50-5-755). Horseshoe crabs may be taken in salt waters under a permit.',
    status: 'Seasonal',
    limitations: 'No one may take, possess, sell or purchase a living whelk of the genus Busycon under a size the department sets, which is never under 4 inches in maximum dimension, if taken or landed for commercial purposes. Undersize whelk taken during lawful trawling that are returned immediately are not a violation (§ 50-5-1020). A trawl or dredge permit may carry conditions on size, mesh, fishing times and areas, species that may be kept and catch reporting (§ 50-5-755).',
    source: law('50-5-1020', 'Undersize whelk'),
    checkedOn: CHECKED,
  },
  {
    species: 'American Shad (Commercial)',
    season: 'Seasons depend on the river and the part of it. In the Winyah Bay system: January 15 through April 1 below the entrance of Big Bull Creek, and January 15 through April 15 on the Pee Dee River above U.S. 701 and the Black River. On the Santee River seaward of the S.C. 41 bridge: January 15 through March 15 (§ 50-5-1506).',
    activeMonths: [1, 2, 3, 4],
    gearType: 'Gill Net, Drift Net',
    regulatoryBody: 'SC DNR',
    description: 'Commercial shad fishing in the rivers the law lists, with zones, times and equipment set for each.',
    status: 'Seasonal',
    limitations: 'In the Winyah Bay system, fishing is Monday noon to Saturday noon, and drift nets in the Waccamaw River between Butler Island and U.S. 17 are limited to 900 feet. Parts of the Santee system have no open season. Other rivers have their own times (§ 50-5-1506).',
    source: law('50-5-1506', 'Taking of shad'),
    checkedOn: CHECKED,
  },
  {
    species: 'Stone Crab and Horseshoe Crab',
    season: 'The law sets no stone crab or horseshoe crab season.',
    regulatoryBody: 'SC DNR Marine Resources Division',
    description: 'Taking or possessing stone crabs is unlawful except as the law provides. Taking or possessing horseshoe crabs is unlawful except under a department permit.',
    status: 'Seasonal',
    limitations: 'A stone crab with two claws may be taken temporarily to remove the larger claw only if it is 2-3/4 inches or longer (elbow to tip of the lower immovable finger), and the crab goes back at once. No female stone crab with visible eggs may be possessed, and no claws removed from one (§ 50-5-1325). Horseshoe crabs may be taken only under a permit that can set areas, size, mesh, times and reporting; none collected in South Carolina may be removed from the State (§ 50-5-1330).',
    source: law('50-5-1325', 'Stone crabs'),
    checkedOn: CHECKED,
  },
  {
    species: 'Sharks and Federally Managed Fish',
    season: 'Federal seasons, fishing period closures and size and catch limits for sharks and highly migratory species are the law of South Carolina and apply in state waters (§ 50-5-2725, § 50-5-2730).',
    regulatoryBody: 'SC DNR / NMFS',
    description: 'Federal regulations under the Magnuson-Stevens Act and the Atlantic Tunas Convention Act that set seasons, gear restrictions, sales restrictions or limits are declared the law of the State, with exceptions the law lists, such as black sea bass, red snapper and other snapper-grouper species (§ 50-5-2730).',
    status: 'Seasonal',
    limitations: 'An annual permit from the department is needed for a vessel to take sharks for commercial purposes in state waters. The use of gill nets to harvest sharks is prohibited in state waters at all times, and sharks taken by gill net must be released immediately (§ 50-5-2725).',
    source: law('50-5-2725', 'Shark catch limits and vessel permit'),
    checkedOn: CHECKED,
  },
];
