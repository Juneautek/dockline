import type { Fishery } from './data';

// Louisiana commercial fisheries, written from Title 76, Part VII of the Louisiana Administrative Code (Wildlife and
// Fisheries): chapter 3 (saltwater sport and commercial fishery) and chapter 5 (oysters).
//
// Every number and date below was read in the section named on the entry, on the date in `checkedOn`. Anything the rules
// did not say is left out (no peak months, no fees, no year-stamped dates, no quotas). The text was read in the Legal
// Information Institute's copy of the code, because the state's own site refuses automated requests.
//
// Two things the code does not contain: shrimp and oyster season dates are set outside it (by Commission notice), so those
// entries say so; and the state statutes (Revised Statutes Title 56), which hold some limits, could not be read.
// The earlier stone crab and wild Atchafalaya crawfish entries were dropped because no rule in these chapters supports them.

const CHECKED = '2026-10-29';
const LII = 'https://www.law.cornell.edu/regulations/louisiana/La-Admin-Code-tit-76-SS-';

const rule = (section: string, title: string) => ({ label: `LAC 76:${section.replace('VII-', 'VII.')} (${title})`, url: `${LII}${section}` });

export const louisianaFisheries: Fishery[] = [
  {
    species: 'Shrimp (Inside and Outside Waters)',
    season: 'The Administrative Code does not set the shrimp season dates. Check LDWF\'s current season announcements.',
    gearType: 'Shrimp Trawl, Skimmer, Butterfly Net',
    regulatoryBody: 'LDWF',
    description: 'Louisiana divides its shrimping waters into inside and outside waters by a line of demarcation that the rule describes by coordinates from the Texas to the Mississippi boundary (LAC 76:VII.370).',
    status: 'Seasonal',
    limitations: 'Any shrimp trawler in Louisiana waters or the adjacent Gulf must have an NMFS-approved turtle excluder device in each net rigged for fishing, unless it qualifies for a listed exemption such as the alternative tow-time rules (LAC 76:VII.374). A person with two or more closed-season shrimp convictions in five years must be on a vessel with an approved vessel monitoring system: three years after the most recent conviction for two convictions, ten years for three or more, at the person\'s own cost (LAC 76:VII.369, 76:VII.371).',
    reportingRequirements: 'Shrimp harvested in or landed in Louisiana must be recorded on invoices and records as "Product of Louisiana" or "Louisiana Shrimp" as the rule describes, and dealers must record the country of origin of any shrimp they buy or sell (LAC 76:VII.365).',
    source: rule('VII-374', 'Turtle excluder device requirements'),
    checkedOn: CHECKED,
  },
  {
    species: 'Gulf Menhaden',
    season: 'Third Monday in April through November 1. No menhaden may be landed in Louisiana ports outside the season (LAC 76:VII.307).',
    gearType: 'Purse Seine',
    regulatoryBody: 'LDWF',
    description: 'Menhaden fishing and processing is allowed only in waters one-half statute mile seaward of the inside-outside line (including the federal zone, and Chandeleur and Breton Sounds). All other inside waters and passes are permanently closed to menhaden fishing.',
    status: 'Seasonal',
    limitations: 'Coastal buffers keep the season off the beaches: it begins 1 statute mile seaward of the line off Elmer\'s Island, 3 statute miles off Grand Isle, 1 statute mile off West Grand Terre Island and 1 statute mile off Holly Beach, in the stretches the rule describes by pass and coordinates (LAC 76:VII.307).',
    reportingRequirements: 'Companies taking menhaden with purse seine vessels for reduction must report each set monthly, by the 10th of the following month, with date, set number, vessel, plant, location, estimated volume and length measurements of sampled fish (LAC 76:VII.308).',
    source: rule('VII-307', 'Menhaden season'),
    checkedOn: CHECKED,
  },
  {
    species: 'Oysters (Public Grounds and Leases)',
    season: 'The Administrative Code sets no oyster season dates in the sections read. Check LDWF\'s current oyster season notices.',
    regulatoryBody: 'LDWF',
    description: 'Oysters from public natural reefs, seed grounds and reservations, and from privately leased water bottoms (LAC 76:VII.501 to 76:VII.539).',
    status: 'Seasonal',
    limitations: 'Oysters taken for commercial purposes from the public natural reefs or oyster seed grounds or reservations (other than Calcasieu Lake and Sabine Lake) may be placed only on a vessel with an oyster seed ground vessel permit from the department, and the rule closed new vessel permit applications (LAC 76:VII.525). Oysters taken from the Calcasieu Lake Public Oyster Area must be taken by a person with a Calcasieu Lake Oyster Harvester Permit (LAC 76:VII.533). Applicants for an oyster harvester license must complete an online training course (LAC 76:VII.539). Individual seed grounds and leases carry their own boundaries and conditions (LAC 76:VII.501 to 76:VII.521).',
    source: rule('VII-525', 'Commercial oyster seed ground vessel permit'),
    checkedOn: CHECKED,
  },
  {
    species: 'Blue Crab',
    season: 'The rules read set no general closed season. Crab traps are prohibited for a short period each winter in the parishes and areas the rule names; the dates and areas in the rule change from year to year, so check the current rule (LAC 76:VII.367).',
    gearType: 'Crab Traps',
    regulatoryBody: 'LDWF',
    description: 'Commercial blue crab trap fishery in Louisiana waters.',
    status: 'Seasonal',
    limitations: 'Each trap carries a 1/2-inch stainless steel self-locking tag, or a durable plastic bait-box cover, with the fisherman\'s commercial fisherman license number embossed or engraved. Each trap is attached by a non-floating line of at least 1/4 inch diameter to a solid float of at least 6 inches (LAC 76:VII.345). Female blue crab may not be taken or possessed on the water for a 35-day period beginning the second Monday of September; the rule text names a single year, so confirm with LDWF that it still applies (LAC 76:VII.346). There is no commercial harvest of immature female blue crab except premolt crab held for soft crab processing. A commercial crab fisherman may hold incidental female crab up to 2 percent of the blue crabs in possession.',
    source: rule('VII-346', 'Restriction of mature and immature female blue crab harvest'),
    checkedOn: CHECKED,
  },
  {
    species: 'Black Drum (Commercial)',
    season: 'The fishing year begins September 1. The commercial fishery closes by public notice when the quota is met, and the closure takes effect at least 72 hours after notice (LAC 76:VII.331).',
    regulatoryBody: 'LDWF',
    description: 'Commercial black drum fishery under annual quotas for fish from 16 to 27 inches and for fish over 27 inches. The rule states the quotas.',
    status: 'Seasonal',
    limitations: 'The minimum legal size is 16 inches total length. Commercial harvesters may take and sell black drum over 27 inches in unlimited quantity until the quota is met. After a closure, buying, bartering, trading or selling black drum taken in Louisiana is prohibited, as is commercial taking or landing of black drum in Louisiana, whether caught inside or outside Louisiana waters (LAC 76:VII.331). A pompano strike net can take black drum, sheepshead, flounder and other saltwater finfish only with a restricted species strike net permit (LAC 76:VII.349).',
    source: rule('VII-331', 'Black drum size limits, daily take, possession limits, and quotas'),
    checkedOn: CHECKED,
  },
  {
    species: 'Southern Flounder (Commercial)',
    season: 'Closed October 15 through November 30 each year, for any gear (LAC 76:VII.351).',
    activeMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12],
    regulatoryBody: 'LDWF',
    description: 'Commercial harvest of southern flounder in Louisiana waters.',
    status: 'Seasonal',
    limitations: 'A licensed commercial fisherman using legal gear other than shrimp gear may possess up to a daily limit of 10 southern flounder. All southern flounder caught as bycatch in legal shrimp gear during an open shrimp season may be kept, provided the commercial flounder season is open (LAC 76:VII.351).',
    source: rule('VII-351', 'Commercial harvest of southern flounder'),
    checkedOn: CHECKED,
  },
  {
    species: 'Striped Mullet (Strike Net)',
    season: 'Sunrise on the third Monday in October to sunset on the third Monday in January. Not allowed outside this season. No commercial mullet fishing from 5 a.m. Saturday to 6 p.m. Sunday, or between sunset and sunrise (LAC 76:VII.343).',
    activeMonths: [10, 11, 12, 1],
    gearType: 'Mullet Strike Net, Cast Net',
    regulatoryBody: 'LDWF',
    description: 'Commercial mullet harvest with a mullet strike net, under a special mullet strike net permit (LAC 76:VII.343).',
    status: 'Seasonal',
    limitations: 'The mullet strike net may not be monofilament, may be no longer than 1,200 feet, and no more than one net may be used from a vessel. Each net carries a department tag. During the season there is no daily commercial take or possession limit. Live mullet for bait may be taken in any season with a manually operated commercial cast net of no more than 12 feet radius and a cast net gear license for each net (LAC 76:VII.343).',
    source: rule('VII-343', 'Rules for harvest of mullet'),
    checkedOn: CHECKED,
  },
];
