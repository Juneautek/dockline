import type { Fishery } from './data';

// Oregon commercial fisheries, written from the state's Oregon Administrative Rules, chapter 635 (published by the
// Secretary of State), divisions 3 to 6, and, for the offshore fisheries, the federal rules at 50 CFR 300 and 660.
//
// Every number and date below was read in the rule named on the entry, on the date in `checkedOn`. Anything the rule
// did not say is left out (no peak months, no fees, no year-stamped dates). Several Oregon rules are temporary rules that
// are replaced each year (nearshore trip limits, halibut), and the ocean salmon seasons come from the Pacific Fishery
// Management Council each April, so those entries say so and carry no dates or limits. When a rule is amended, check the
// entry again and update the date.
//
// The earlier "Ghost Shrimp (Tillamook & Yaquina Bait)" entry was dropped because no commercial rule for it was found.

const CHECKED = '2026-10-29';
const OARD = 'https://secure.sos.state.or.us/oard/displayDivisionRules.action?selectedDivision=';
const ECFR = 'https://www.ecfr.gov/current/title-50/part-';

const SALMON = { label: 'OAR 635-003 (ocean commercial salmon)', url: `${OARD}2896` };
const FINFISH = { label: 'OAR 635-004 (commercial fisheries other than salmon or shellfish)', url: `${OARD}2897` };
const SHELLFISH = { label: 'OAR 635-005 (commercial shellfish and marine invertebrates)', url: `${OARD}2898` };
const WHITING = { label: 'NOAA / 50 CFR 660.131 (Pacific whiting)', url: `${ECFR}660/section-660.131` };

export const oregonFisheries: Fishery[] = [
  {
    species: 'Ocean Dungeness Crab',
    season: 'Open December 1 (9 a.m.) through August 14. It is unlawful to take, land or possess crab from the Pacific Ocean or Columbia River from August 15 through December 1 at 8:59 a.m. The opening can be delayed by crab quality testing under the Tri-State protocol, and the Director can close the season early if catch after May 31 exceeds 10 percent of the catch from December 1 through May 31 (OAR 635-005-0465).',
    activeMonths: [12, 1, 2, 3, 4, 5, 6, 7, 8],
    gearType: 'Crab Pots, Crab Rings',
    regulatoryBody: 'ODFW (with Washington and California on delayed openings)',
    description: 'Dungeness crab in the Pacific Ocean and Columbia River, taken under a limited-entry Ocean Dungeness Crab Permit. The permit is valid only between 46°15\'N (Washington border) and 42°00\'N (California border).',
    status: 'Seasonal',
    limitations: 'Males only, at least 6-1/4 inches across the shell in front of the tenth spine; females and undersize crab go back within 15 minutes (OAR 635-005-0495). Each permit is assigned a gear allocation of 200, 300 or 500 pots and rings, cut to 80 percent (160, 240 or 400) from May 1 through August 14 (635-005-0405). From the second Monday in June through August 14, a vessel may not land more than 1,200 pounds a week (635-005-0470). From May 1 through August 14, no gear seaward of the 40 fathom line (635-005-0460). Pots may be no more than 13 cubic feet, with at least two circular escape ports of 4-1/4 inches or more on top or the upper half of the side, and a release mechanism of untreated cotton (635-005-0475). Gear may be set up to 73 hours before the opening, and may not stay out more than 14 days without a landing. Pots and rings may not be joined by a groundline. Surface gear is one main buoy, two trailer buoys within 36 feet, and one end marker (635-005-0485). Buoys carry the registered buoy brand and colors and the season\'s buoy tag (635-005-0480). In the first 30 days, crab may be landed only from a vessel certified free of Dungeness crab before fishing (635-005-0465). Biotoxin (domoic acid) test results can close harvest areas to landing (635-005-0466).',
    reportingRequirements: 'Keep the department logbook and hand over a copy on request (OAR 635-005-0445). Landings go on an electronic fish ticket, or on a dock receipt attached to the buyer\'s copy (635-006-0211).',
    source: SHELLFISH,
    checkedOn: CHECKED,
  },
  {
    species: 'Bay and Estuary Dungeness Crab',
    season: 'Closed January 1 through Labor Day, and closed in December if the adjacent ocean is closed. Also closed from midnight Friday through midnight Sunday and on legal state and federal holidays (OAR 635-005-0505).',
    activeMonths: [9, 10, 11, 12],
    gearType: 'Crab Rings',
    regulatoryBody: 'ODFW',
    description: 'Commercial Dungeness crab fishing in Oregon\'s bays and estuaries other than the Columbia River, which is treated as the ocean fishery.',
    status: 'Seasonal',
    limitations: 'Crab rings only, no more than 15 rings per vessel (OAR 635-005-0510). Pots may not be used in any bay or estuary except the Columbia River (635-005-0485). Each ring carries a tag naming the vessel, and the surface buoy shows the vessel documentation or registration number. Males only, at least 6-1/4 inches; females and undersize crab go back immediately and are not brought to the dock (635-005-0515).',
    reportingRequirements: 'Keep the department logbook and hand over a copy on request (OAR 635-005-0502).',
    source: SHELLFISH,
    checkedOn: CHECKED,
  },
  {
    species: 'Ocean Pink Shrimp',
    season: 'Closed November 1 through March 31, so the season is April 1 through October 31. Shrimp taken north of 48°30\'N (the Canadian border) may be kept in the closed period (OAR 635-005-0625).',
    activeMonths: [4, 5, 6, 7, 8, 9, 10],
    gearType: 'Shrimp Trawl, Shrimp Pots',
    regulatoryBody: 'ODFW',
    description: 'Commercial pink shrimp fishery in the Pacific Ocean, under a limited-entry Pink Shrimp Permit (OAR 635-005-0580).',
    status: 'Seasonal',
    limitations: 'Every net needs an approved rigid-grate bycatch reduction device: bar openings of 0.75 inch or less and an escape hole of at least 100 square inches. Every net needs at least five approved footrope lights, spaced 4 feet apart in the central 16 feet (OAR 635-005-0630). Landings of 3,000 pounds or more must average no more than 160 whole shrimp per pound (635-005-0645). Incidental groundfish is limited per day and per trip, and no canary rockfish, yelloweye rockfish or thornyheads may be aboard (635-005-0640). Trawl gear may not come off the vessel before the shrimp are offloaded.',
    reportingRequirements: 'Keep the department logbook and hand over a copy on request (OAR 635-005-0620).',
    source: SHELLFISH,
    checkedOn: CHECKED,
  },
  {
    species: 'Spot and Coonstripe Shrimp',
    season: 'There is no closed season (OAR 635-005-0655).',
    gearType: 'Shrimp Pots and Traps',
    regulatoryBody: 'ODFW',
    description: 'Commercial spot shrimp and coonstripe shrimp fishery in the Pacific Ocean. They may also be taken incidentally by legal pink shrimp trawls in an open pink shrimp season or by groundfish trawls in an open season.',
    status: 'Seasonal',
    limitations: 'Pots and traps need entrance tunnels from 1.5 to 3.0 inches, no triggers inside the tunnels, and an escape panel of #21 or smaller untreated cotton that leaves a 5-inch opening (OAR 635-005-0660). Shrimp may be taken only in the Pacific Ocean. Spot shrimp taken north of the Oregon-Washington line (46°15\'N) may be landed or possessed only with the Washington licenses and permits for spot shrimp (635-005-0665). The incidental groundfish limits for pink shrimp also apply (635-005-0670).',
    reportingRequirements: 'Keep the department logbook and hand over a copy on request (OAR 635-005-0675).',
    source: SHELLFISH,
    checkedOn: CHECKED,
  },
  {
    species: 'Ocean Commercial Salmon Troll',
    season: 'Set each year in the Pacific Fishery Management Council\'s ocean salmon measures, which Oregon\'s rule adopts by reference (OAR 635-003-0003). Separately, the Elk River Ocean Terminal Area is open for Chinook November 1 through 30 (635-003-0085).',
    gearType: 'Troll',
    regulatoryBody: 'ODFW / PFMC',
    description: 'Commercial ocean salmon fishery off Oregon, managed under the Council\'s annual measures and 50 CFR 660 Subpart H. The state rules apply out to 50 miles from shore.',
    status: 'Seasonal',
    limitations: 'North of Cape Falcon, vessels must land north of Cape Falcon or in Garibaldi, within 24 hours of any closure (OAR 635-003-0077). Between Humbug Mountain and the California border, vessels in any season managed under a quota or harvest guideline must land in Port Orford, Gold Beach or Brookings, within 24 hours of a closure (635-003-0078). In the Elk River terminal fishery, Chinook must be at least 26 inches, hooks may not be multipoint or barbed, no more than four spreads per line, no more than 10 Chinook a day, and landing is at Port Orford (635-003-0085). A troll salmon permit under ORS 508.801 to 508.825 is referred to in OAR 635-004-0360.',
    reportingRequirements: 'Fishers landing salmon caught north of Cape Falcon must notify ODFW within one hour of delivery, and before moving fish from the port of landing. Notify ODFW within one hour of delivery for quota or guideline seasons between Humbug Mountain and California (OAR 635-003-0077, 635-003-0078). The rule gives the reporting phone number and e-mail address.',
    source: SALMON,
    checkedOn: CHECKED,
  },
  {
    species: 'Black Rockfish, Blue Rockfish and Nearshore Species',
    season: 'The rules read set no calendar season. Trip limits are bimonthly and are set by temporary rule at the start of each year, can be changed or closed during the year, and are posted in ODFW\'s Nearshore Commercial Fishery industry notices (OAR 635-004-0355).',
    gearType: 'Hook-and-Line',
    regulatoryBody: 'ODFW',
    description: 'Limited-entry fishery for black, blue and deacon rockfish and the nearshore species the rule lists (including cabezon, greenlings and several rockfish). Black and blue rockfish need a Black Rockfish/Blue Rockfish Permit; other nearshore species also need the Nearshore Endorsement (OAR 635-004-0300).',
    status: 'Seasonal',
    limitations: 'Hook-and-line only. Pot gear is allowed only with a Developmental Fisheries Permit issued in 2003, with at most 35 pots. Dive gear is unlawful (OAR 635-004-0340). Minimum length is 12 inches for grass, China, copper and quillback rockfish and for greenling, and 16 inches for cabezon (635-004-0345). Quillback rockfish may not be kept except by vessels in the federal limited entry trawl fishery. Harvest guidelines for each species group are set in the rule, and ODFW consults on more action when one is reached (635-004-0350). A small incidental landing is allowed without a permit under the conditions in 635-004-0360.',
    reportingRequirements: 'The department supplies a logbook to each permitted vessel; keep it and hand over a copy on request (OAR 635-004-0335).',
    source: FINFISH,
    checkedOn: CHECKED,
  },
  {
    species: 'Pacific Halibut (Commercial)',
    season: 'Set under the federal rules at 50 CFR 300 Subpart E and the Federal Register notices Oregon\'s rule lists. Check NOAA and IPHC announcements for dates. The Oregon rule is a temporary rule that is replaced each year (OAR 635-004-0585).',
    regulatoryBody: 'ODFW / NMFS / IPHC',
    description: 'Commercial Pacific halibut off Oregon is managed jointly by the state, the federal government and the International Pacific Halibut Commission.',
    status: 'Seasonal',
    limitations: 'It is unlawful to take Pacific halibut commercially except as set by federal rules and the IPHC, and with a valid IPHC permit. The federal rules are extended to three nautical miles from shore. The Commission can adopt more conservative state rules, which then take precedence (OAR 635-004-0585).',
    reportingRequirements: 'Follow the federal reporting rules in 50 CFR 300 Subpart E.',
    source: FINFISH,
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
    reportingRequirements: 'Oregon landings go on an electronic fish ticket; net-caught groundfish may be recorded on a dock receipt attached to the buyer\'s copy (OAR 635-006-0211).',
    source: WHITING,
    checkedOn: CHECKED,
  },
  {
    species: 'Albacore Tuna',
    season: 'The Oregon rules set no season dates. Albacore vessels are exempt from the far offshore fishery restrictions, for albacore only (OAR 635-004-0570).',
    gearType: 'Surface Hook-and-Line (troll, jig, live bait)',
    regulatoryBody: 'ODFW / NMFS / PFMC',
    description: 'Commercial albacore tuna fishery in the Pacific Ocean. Albacore is a highly migratory species under federal rules at 50 CFR 660 Subpart K.',
    status: 'Seasonal',
    limitations: 'A commercial vessel fishing for highly migratory species in the Exclusive Economic Zone off Washington, Oregon and California, or landing them there, must be registered under a general HMS permit that authorizes the gear. The permit must be aboard (50 CFR 660.707). An Oregon commercial fishing license and boat license are also required (OAR 635-006-0140, 635-006-0145).',
    source: FINFISH,
    checkedOn: CHECKED,
  },
  {
    species: 'Sea Urchin and Sea Cucumber',
    season: 'The rules read set no calendar season. Orford Reef (latitude 42°46\'N to 42°49\'N) is closed May 1 through October 31, and the area within 1,000 feet of Pyramid Rock on Rogue Reef is closed May 1 through August 31 (OAR 635-005-0840).',
    gearType: 'Dive',
    regulatoryBody: 'ODFW',
    description: 'Commercial dive fishery for red and purple sea urchins and California sea cucumbers, under a limited-entry Sea Urchin and Sea Cucumber Permit (OAR 635-005-0795).',
    status: 'Seasonal',
    limitations: 'Nothing may be taken in water shallower than 10 feet below mean lower low water, or in the special marine areas (OAR 635-005-0840). No more than two divers in the water from one vessel, and only permit holders may dive. Air only for diving; other gas mixtures may not be aboard except oxygen for emergency use. The vessel number must be shown on the weather deck in block numerals (635-005-0845). No more than 50 urchins per permit holder per day per trip may be between 2 and 3-1/2 inches across the shell, unless a special purple sea urchin permit is held (635-005-0850).',
    reportingRequirements: 'Keep the department logbook and hand over a copy on request (OAR 635-005-0835).',
    source: SHELLFISH,
    checkedOn: CHECKED,
  },
];
