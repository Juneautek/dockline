import type { Fishery } from './data';

// Washington commercial fisheries, written from the state's own rules (Washington Administrative Code, Title 220,
// published by the Legislature) and, for the offshore fisheries, the federal rules at 50 CFR 660 and 300.
//
// Every number and date below was read in the section named on the entry, on the date in `checkedOn`. Anything the
// rule did not say is left out (no peak months, no quotas, no fees, no year-stamped dates). Washington opens most of
// its fisheries each year by emergency rule, and the open periods in the salmon rules are tables that are replaced every
// season, so those entries say "set by emergency rule" and carry no `activeMonths`. When a section is amended, check the
// entry again and update the date.

const CHECKED = '2026-10-29';
const WAC = 'https://app.leg.wa.gov/wac/default.aspx?cite=';
const ECFR = 'https://www.ecfr.gov/current/title-50/part-';

const src = (label: string, chapter: string) => ({ label, url: `${WAC}${chapter}` });
const CRAB = src('WAC 220-340-400 to 220-340-490 (commercial crab) and 220-352-305 (reporting)', '220-340');
const CRAB_REPORTING = src('WAC 220-340-420 to 220-340-480 and 220-352-340 (Puget Sound crab)', '220-340');
const SALMON_NET = src('WAC 220-354-100 to 220-354-190 (Puget Sound salmon gear and seasons)', '220-354');
const SALMON_TROLL = src('WAC 220-354-300 (coastal salmon troll seasons) and 220-352-330 (reporting)', '220-354');
const SHRIMP = src('WAC 220-340-500 to 220-340-530 (commercial shrimp) and 220-352-335 (reporting)', '220-340');
const GEODUCK = src('WAC 220-340-300 to 220-340-330 (commercial geoduck) and 220-352-350 (reporting)', '220-340');
const CLAMS = src('WAC 220-340-100 and 220-340-120 (commercial clams, razor clams)', '220-340');
const HALIBUT = src('WAC 220-355-130 (commercial Pacific halibut), which adopts 50 CFR 300 Subpart E', '220-355');
const HERRING = src('WAC 220-356-110 (Puget Sound herring seasons and gear) and 220-356-160 (reporting)', '220-356');
const WHITING = { label: 'NOAA / 50 CFR 660.131 (Pacific whiting)', url: `${ECFR}660/section-660.131` };
const HMS = { label: 'NOAA / 50 CFR 660.702 and 660.707 (highly migratory species, permits)', url: `${ECFR}660/section-660.707` };

export const washingtonFisheries: Fishery[] = [
  {
    species: 'Coastal Dungeness Crab',
    season: 'Closed except as opened by emergency rule. The target opening date is December 1, based on test fishing for crab condition, and the department can delay it for soft-shell crab or biotoxin. The primary season closes September 15 (WAC 220-340-450, 220-340-490).',
    gearType: 'Crab Pots',
    regulatoryBody: 'WDFW (with Oregon and California on delayed openings)',
    description: 'Dungeness crab in the Pacific Ocean, Grays Harbor, Willapa Bay and the Columbia River, taken under a "Dungeness crab - coastal" license.',
    status: 'Seasonal',
    limitations: 'Males only, at least 6-1/4 inches across the shell (WAC 220-340-420). Each license is assigned a pot limit of 300 or 500; from May 1 to September 15 the limit drops to 200 or 330 and pots carry a summer buoy tag. Grays Harbor allows 200 pots (220-340-480). Pots need two or more escape rings of at least 4-1/4 inches in the upper half, a degradable escape mechanism, no more than 13 cubic feet, and no common groundline joining pots (220-340-060, 220-340-435). Every pot and buoy needs a tag, and buoy brand and colors are registered each season (220-340-430). Salmon, fish and shellfish other than octopus taken in crab gear may not be kept. A vessel must pass a crab vessel inspection during the first 30 days after an opening before crab can be landed or bought (220-340-421). Gear left more than 14 consecutive days without a landing, from May 1 to September 15, is unlawful.',
    reportingRequirements: 'A working electronic monitoring system is required on the vessel and must be activated before gear goes in each season. Vessels without one keep a daily logbook and send it in within 10 days of any landing (WAC 220-340-421, 220-340-460). Buyers write the crab vessel inspection number on fish tickets (220-352-305).',
    source: CRAB,
    checkedOn: CHECKED,
  },
  {
    species: 'Puget Sound Dungeness Crab',
    season: 'Open only during seasons and in management units set by emergency rule, from one hour before sunrise to one hour after sunset. Crab Management Regions 4, 5 and 6 and several named bays are closed (WAC 220-340-455).',
    gearType: 'Crab Pots',
    regulatoryBody: 'WDFW',
    description: 'Dungeness crab taken in Puget Sound under a "Dungeness crab - Puget Sound" license.',
    status: 'Seasonal',
    limitations: 'No more than 100 pots per license, and 20 pots in Catch Area 25E and the Sequim Bay, Port Townsend Bay and Port Angeles Harbor special management areas (WAC 220-340-470). Regions can set lower pot limits. Males only, at least 6-1/4 inches (220-340-420). Pots need two or more escape rings of at least 4-1/4 inches in the upper half and may be no more than 13 cubic feet (220-340-435). A buoy tag goes on the end of the buoy line; 100 tags are bought (220-340-431). Crab stored off the vessel must be delivered within 10 days and boxes labelled with the harvest details (220-340-422).',
    reportingRequirements: 'Register the Crab Management Region before the opening, and again whenever gear moves; tell WDFW if gear will not be fished for 72 hours or more. Stored or transported crab needs a transportation ticket and a quick report by 10 a.m. the next day (WAC 220-352-340).',
    source: CRAB_REPORTING,
    checkedOn: CHECKED,
  },
  {
    species: 'Puget Sound Salmon - Fraser River Areas (7 and 7A)',
    season: 'Open periods for each gear are listed in the salmon rules for each area and replaced each season (WAC 220-354-120, 220-354-160, 220-354-180). Check the current table before fishing. Times are Pacific Standard or Daylight Time according to the date (220-354-190).',
    gearType: 'Purse Seine, Reef Net, Drift Gillnet',
    regulatoryBody: 'WDFW',
    description: 'Net fisheries for Fraser River sockeye and pink salmon in Salmon Management and Catch Reporting Areas 7 and 7A.',
    status: 'Seasonal',
    limitations: 'A "Fish Friendly" best fishing practices workshop and a department-issued certification card are required for purse seine and gillnet in Areas 7 and 7A and for reef net in Area 7. Gillnet may not fish from midnight to 1.5 hours after sunrise during the Fraser sockeye and pink seasons (WAC 220-354-150). In the sockeye and pink fisheries the first 20 meshes below the cork line must be 5-inch white opaque nylon of at least 210/30d (220-354-140). Reef nets are limited to 300 meshes on a side, meshes of at least 3-1/2 inches, and two leads of no more than 200 feet each (220-354-170). Recovery boxes are required in the areas the open-period table names.',
    reportingRequirements: 'All Puget Sound salmon fisheries are "quick reporting required" fisheries, so receivers report purchases to the department the next day (WAC 220-354-090, 220-352-325). Reef net fishers must file a daily electronic logbook to keep coho or Chinook (220-354-170).',
    source: SALMON_NET,
    checkedOn: CHECKED,
  },
  {
    species: 'Puget Sound Salmon - Net Fisheries (Other Areas)',
    season: 'Open only on the dates, times and areas listed in the net-fishery tables, which are replaced each season (WAC 220-354-120, 220-354-160). Each row also sets the minimum mesh.',
    gearType: 'Purse Seine, Drift Gillnet, Skiff Gillnet',
    regulatoryBody: 'WDFW',
    description: 'Non-treaty commercial salmon net fisheries across Puget Sound. Each area and gear type has its own open periods.',
    status: 'Seasonal',
    limitations: 'Purse seine: no longer than 1,800 feet on the cork line (2,200 feet with the lead), mesh at least 3-1/2 inches, and four cork-free sections in the bunt (WAC 220-354-100). Drift gillnet: no longer than 1,800 feet, mesh at least 5 inches, always attended (220-354-140). Skiff gillnet: no longer than 600 feet and 90 meshes deep, mesh at least 5 inches, hauled by hand only. Gillnets are set in a straight line, with a white all-round light at the end of the net at night; drift gillnets carry marker buoys at both ends. Recovery boxes are required where the rules call for brailing or recovery boxes.',
    reportingRequirements: 'All Puget Sound salmon fisheries are "quick reporting required" fisheries (WAC 220-354-090, 220-352-325).',
    source: SALMON_NET,
    checkedOn: CHECKED,
  },
  {
    species: 'Coastal Ocean Salmon Troll',
    season: 'Open only as provided by emergency rule each year (WAC 220-354-300). The emergency rule sets the minimum sizes for Chinook and coho and the landing and possession limits.',
    gearType: 'Troll Gear (Single Point, Single Shank, Barbless Hooks)',
    regulatoryBody: 'WDFW / PFMC',
    description: 'Hook-and-line commercial salmon troll fishery in Pacific Ocean waters off Washington.',
    status: 'Seasonal',
    limitations: 'Hook and line with single point, single shank, barbless hooks only. Closed in the salmon control zones unless the emergency rule says otherwise. No chum retention north of Cape Alava from August 1 through September 30. Salmon may not be filleted before landing and must be landed within 24 hours of a closure. On a single trip only one side of the Leadbetter Point line (46°38\'10"N) may be fished; vessels carrying salmon must notify WDFW before crossing the Queets River line (47°31\'42"N), and before crossing the Leadbetter Point line to deliver south of it (WAC 220-354-300).',
    reportingRequirements: 'When an opening is designated "quick reporting required", receivers report the previous day\'s purchases by 10 a.m. the next day (WAC 220-352-330).',
    source: SALMON_TROLL,
    checkedOn: CHECKED,
  },
  {
    species: 'Coastal Pink Shrimp (Ocean)',
    season: 'Trawl season is April 1 through October 31 (WAC 220-340-500).',
    activeMonths: [4, 5, 6, 7, 8, 9, 10],
    gearType: 'Shrimp Trawl',
    regulatoryBody: 'WDFW',
    description: 'Ocean pink shrimp trawl fishery in the Exclusive Economic Zone off Washington. Fishing for ocean pink shrimp inside state waters is unlawful.',
    status: 'Seasonal',
    limitations: 'Every net needs an approved by-catch reduction device: a rigid panel with no bar opening over 0.75 inch and an escape hole of at least 100 square inches. Every net needs at least five approved footrope lights, spaced four feet apart in the central 16 feet. Loads of 3,000 pounds or more must average no more than 160 shrimp per pound. No salmon may be kept; up to 50 pounds of other shrimp, octopus and squid may be kept. An ocean pink shrimp delivery license and a shrimp trawl fishery permit are required.',
    reportingRequirements: 'Trawl gear may not come off the vessel before offloading without telling WDFW enforcement first (WAC 220-340-500(6)).',
    source: SHRIMP,
    checkedOn: CHECKED,
  },
  {
    species: 'Coastal Spot Shrimp (Ocean)',
    season: 'March 15 through September 15 (WAC 220-340-510).',
    activeMonths: [3, 4, 5, 6, 7, 8, 9],
    gearType: 'Spot Shrimp Pots',
    regulatoryBody: 'WDFW',
    description: 'Spot shrimp pot fishery in state waters west of the Bonilla-Tatoosh line and in offshore waters, under a Washington-coastal spot shrimp pot license and permit.',
    status: 'Seasonal',
    limitations: 'No more than 500 pots. Pots may not exceed a 153-inch bottom perimeter and 24 inches in height, with mesh that lets a seven-eighths inch dowel through on at least half the sides, and an escape mechanism. End buoys need a pole, flag, radar reflector and light, and the license holder and vessel marked. Only octopus, squid and up to 50 pounds of other shrimp may be kept. A total allowable catch is set in the rule, and a coastal spot shrimp permit has its own conditions.',
    reportingRequirements: 'Keep a daily harvest log and submit it so WDFW has it within 10 days after any month in which you fished; keep copies for three years (WAC 220-340-510(12)-(13)).',
    source: SHRIMP,
    checkedOn: CHECKED,
  },
  {
    species: 'Puget Sound Spot Shrimp',
    season: 'Pot gear may be fished only during seasons opened by emergency rule (WAC 220-340-520).',
    gearType: 'Spot Shrimp Pots',
    regulatoryBody: 'WDFW',
    description: 'Spot shrimp pot fishery in Puget Sound under a Puget Sound shrimp pot license.',
    status: 'Seasonal',
    limitations: 'No more than 100 pots. Buoys are solid orange with the license buoy brand starting "S-". Pots may not be set or pulled from one hour after sunset to one hour before sunrise. Pot size is limited to a 153-inch perimeter and 24-inch height, or 25.87 cubic feet; all sides are mesh, mesh is at least one inch (1-3/4 inch stretch for knotted web), and pots need an escape mechanism. Spot shrimp must be harvested, recorded and ticketed before any nonspot shrimp are fished the same day.',
    reportingRequirements: 'Report the intended catch area and pounds by 7:00 p.m. the evening before harvest. Report daily catch by 10:00 a.m. the next day to shrimp.report@dfw.wa.gov or through the department system (WAC 220-340-520, 220-352-335).',
    source: SHRIMP,
    checkedOn: CHECKED,
  },
  {
    species: 'Puget Sound Geoduck',
    season: 'No season dates are set in the rule. Geoducks may be harvested only on a tract or area named in a Department of Natural Resources harvest agreement, never on Sundays or state holidays, and never between half an hour before sunset (or 7 p.m., whichever is earlier) and 7 a.m. (WAC 220-340-330).',
    gearType: 'Hookah Dive, Manual Water Jet',
    regulatoryBody: 'WDFW / Washington Department of Natural Resources',
    description: 'Commercial geoduck harvest by licensed divers on state tracts under DNR harvest agreements.',
    status: 'Seasonal',
    limitations: 'A manually operated water jet with a nozzle of 5/8 inch or less inside diameter is the only gear unless the director permits otherwise. No more than two divers from one vessel in the water at once, and no harvest deeper than 70 feet below mean lower low water. The vessel may not be on a tract before 6:30 a.m. or after 7:30 p.m., may not process geoducks aboard, and may keep nothing but geoducks (and horse clams if the DNR agreement provides). A geoduck fishery license and a geoduck diver license for each diver, and a copy of the DNR agreement, must be aboard. Commercial diving safety rules at 29 CFR 1910 Subpart T apply.',
    reportingRequirements: 'Enter the day\'s harvest on a fish receiving ticket before leaving the DNR tract; the ticket travels with the geoducks to the buyer (WAC 220-352-350).',
    source: GEODUCK,
    checkedOn: CHECKED,
  },
  {
    species: 'Pacific Halibut (Commercial)',
    season: 'Set each year under federal rules at 50 CFR 300 Subpart E, which the state rule adopts. Check the current NOAA and IPHC announcements for dates (WAC 220-355-130).',
    regulatoryBody: 'WDFW / NMFS / IPHC',
    description: 'Commercial Pacific halibut is managed jointly by WDFW, NMFS and the International Pacific Halibut Commission. It is unlawful to take, possess, transport through state waters or land halibut in violation of the federal rules.',
    status: 'Seasonal',
    limitations: 'If a state rule is more restrictive than the federal one, the state rule applies. For waters adjacent to the Exclusive Economic Zone, the federal management area extends into Washington state waters. Other halibut rules in the Federal Register take precedence if they conflict with 50 CFR 300.60 to 300.67.',
    reportingRequirements: 'The federal reporting rules in 50 CFR 300 Subpart E apply.',
    source: HALIBUT,
    checkedOn: CHECKED,
  },
  {
    species: 'Razor Clams (Commercial)',
    season: 'Open only during commercial razor clam seasons opened by emergency rule (WAC 220-340-120).',
    gearType: 'Hand Digging',
    regulatoryBody: 'WDFW',
    description: 'Commercial razor clam digging, under a razor clam fishery license.',
    status: 'Seasonal',
    limitations: 'Razor clams may be taken only by hand, shovels, cylindrical cans, tubes or hinged digging devices operated by hand (WAC 220-340-100(4)).',
    source: CLAMS,
    checkedOn: CHECKED,
  },
  {
    species: 'Pacific Whiting (Hake)',
    season: 'Shorebased IFQ primary season starts May 1 north of 40°30\' N. latitude and stays open until the sector allocation is reached or projected to be reached, when NMFS closes it. The start date can be changed on a Council recommendation (50 CFR 660.131).',
    gearType: 'Midwater Trawl',
    regulatoryBody: 'NMFS / PFMC',
    description: 'Large-volume whiting fishery under federal groundfish rules, delivered shoreside under the Shorebased IFQ Program.',
    status: 'Seasonal',
    limitations: 'Outside the primary season the whiting trip limit is announced in table 1b of the same subpart. Closed areas apply (50 CFR 660.131(c)).',
    source: WHITING,
    checkedOn: CHECKED,
  },
  {
    species: 'Albacore Tuna',
    season: 'No season dates are set in the rules read. Albacore is a highly migratory species managed under 50 CFR 660 Subpart K.',
    gearType: 'Surface Hook-and-Line (troll, jig, live bait)',
    regulatoryBody: 'NMFS / PFMC',
    description: 'North Pacific albacore, fished with surface hook-and-line gear, which the federal rule names as HMS gear (50 CFR 660.702).',
    status: 'Seasonal',
    limitations: 'A commercial vessel fishing for highly migratory species in the Exclusive Economic Zone off Washington, Oregon and California, or landing them there, must be registered under a general HMS permit that authorizes the gear. The permit must be aboard and is valid only for the vessel it is registered to (50 CFR 660.707).',
    source: HMS,
    checkedOn: CHECKED,
  },
  {
    species: 'Puget Sound Herring and Anchovy (Bait)',
    season: 'Open all year with drag seine, lampara and dip bag net in most areas, for human consumption or bait only. Purse seine is lawful only in Areas 23A to 23D and 29, in seasons set by emergency rule. Areas 20B, 21A, 21B, 22A, 22B, 25A and 25E are closed all year. Many other areas are closed January 16 through April 15 except to dip bag net (WAC 220-356-110).',
    gearType: 'Drag Seine, Lampara, Dip Bag Net, Purse Seine',
    regulatoryBody: 'WDFW',
    description: 'Commercial herring and anchovy fishing in Puget Sound for bait and food. Area 20A is closed June 1 through August 31, and September 1 through May 31 to all gear except the spawn-on-kelp fishery.',
    status: 'Seasonal',
    limitations: 'Check the closures for the area you are in: they differ by catch area (WAC 220-356-110 and 220-315-020).',
    reportingRequirements: 'Every commercial herring fisher keeps a department monthly logbook aboard, records each trip and each set in ink, and submits each month\'s log within 10 days of month end (WAC 220-356-160).',
    source: HERRING,
    checkedOn: CHECKED,
  },
];
