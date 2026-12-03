import type { Fishery } from './data';

// Texas commercial fisheries, written from Title 31, Part 2 of the Texas Administrative Code (Texas Parks and Wildlife
// Department): chapter 58 (oysters, shrimp, crab, finfish) and chapter 57, subchapter N, division 3 (the statewide
// commercial fishing proclamation).
//
// Every number and date below was read in the section named on the entry, on the date in `checkedOn`. Anything the rules
// did not say is left out (no peak months, no fees, no year-stamped dates, no landings limits). The text was read in the
// Legal Information Institute's copy of the code, because the state's own site is awkward to read by machine.
//
// The earlier "Gulf Stone Crab" entry was dropped because the Texas rules read set no commercial stone crab season.

const CHECKED = '2026-10-29';
const LII = 'https://www.law.cornell.edu/regulations/texas/31-Tex-Admin-Code-SS-';

const rule = (section: string, title: string) => ({ label: `Tex. Admin. Code § ${section} (${title})`, url: `${LII}${section.replace('.', '-')}` });

export const texasFisheries: Fishery[] = [
  {
    species: 'Gulf Shrimp (Outside Waters)',
    season: 'Outside waters are open to shrimping except: the Southern Shrimp Zone out to 5 nautical miles is closed from February 16 until the summer closure begins; the waters out to 5 nautical miles are closed from December 1 through February 15 (except seabobs in the Northern Zone); and all outside waters are closed from 30 minutes after sunset on May 15 to 30 minutes after sunset on July 15. The commission and executive director can change the summer closure dates, with 72 hours\' notice of a new closing date and 24 hours\' notice of reopening (Tex. Admin. Code 58.161).',
    gearType: 'Shrimp Trawl',
    regulatoryBody: 'TPWD',
    description: 'Commercial trawling for brown, white and pink shrimp in Texas outside (Gulf) waters, with a gulf unloading license for vessels that unload in Texas (Tex. Admin. Code 58.161).',
    status: 'Seasonal',
    limitations: 'Trawl mesh must be at least 8-3/4 inches between the two most widely separated knots of five stretched meshes, after use; seabob trawls 6-1/2 inches. No shrimping from 30 minutes after sunset to 30 minutes before sunrise out to 5 nautical miles. From shore to three nautical miles, no more than two trawls, with doors at least 3 feet long and the corkline widths set in the rule. A vessel needing a gulf unloading license must keep trawls and doors within the hull while in state waters. Electro-trawls of no more than three volts may be used beyond 5 nautical miles. Seabobs: daylight only, one trawl plus a try net, and other shrimp may not exceed 10 percent of the catch.',
    source: rule('58.161', 'Shrimping in outside waters'),
    checkedOn: CHECKED,
  },
  {
    species: 'Commercial Bay Shrimp (Inside Waters)',
    season: 'Major bays only. Spring: May 15 through July 15. Fall: August 15 through November 30. Winter: February 1 through April 15, south of the Colorado River only (Tex. Admin. Code 58.163).',
    gearType: 'Shrimp Trawl, Beam Trawl',
    regulatoryBody: 'TPWD',
    description: 'Commercial bay shrimp boats may shrimp only in major bays. Dual-licensed bay and bait boats have extra limits from May 15 through July 15 (Tex. Admin. Code 58.162).',
    status: 'Seasonal',
    limitations: 'Spring and fall: legal hours are 30 minutes before sunrise to 30 minutes after sunset. Winter: 30 minutes after sunset to 30 minutes before sunrise. Spring possession is capped at 800 pounds a day. In the fall, from August 15 through October 31, shrimp must count 50 heads-on per pound or fewer. Main trawl mesh is 6-1/2 inches in spring and winter and 8-3/4 inches in fall (6-1/2 inches in November), measured between the two most widely separated knots of five stretched meshes; fall main trawl width may not exceed 95 feet. A beam trawl used as the main trawl may not exceed 25 feet. A boat may use one trawl at a time plus a try net.',
    source: rule('58.163', 'Commercial bay shrimping'),
    checkedOn: CHECKED,
  },
  {
    species: 'Commercial Bait Shrimp',
    season: 'Open all year (Tex. Admin. Code 58.164).',
    gearType: 'Shrimp Trawl, Beam Trawl',
    regulatoryBody: 'TPWD',
    description: 'Commercial bait-shrimp boats may shrimp only in bait bays and major bays.',
    status: 'Seasonal',
    limitations: 'Legal hours are 30 minutes before sunrise to 30 minutes after sunset. No more than 200 pounds of whole shrimp a day may be taken or possessed, with heads on, and at least half of the catch on board must be kept alive, except from August 16 through November 14. A bait-shrimp boat may sell to a sport vessel only up to two quarts per angler, or one gallon for two or more anglers. Main trawl mesh must be at least 6-1/2 inches; a try net may be no more than 12 feet wide. In the Gulf Intracoastal Waterway between markers 17 and 57 in the Laguna Madre in Nueces County, bait shrimp may be taken only from 1 a.m. to 30 minutes before sunrise, with a beam trawl only.',
    source: rule('58.164', 'Commercial bait shrimping'),
    checkedOn: CHECKED,
  },
  {
    species: 'Eastern Oysters (Public Reefs)',
    season: 'November 1 through April 30. Legal days are Monday through Friday; legal hours are sunrise to 3:30 p.m. (Tex. Admin. Code 58.22).',
    activeMonths: [11, 12, 1, 2, 3, 4],
    gearType: 'Oyster Dredge',
    regulatoryBody: 'TPWD',
    description: 'Commercial oyster harvest from public oyster beds during the open season. Commercial harvest may be by non-mechanical means as well.',
    status: 'Seasonal',
    limitations: 'One dredge only, no wider than 48 inches with a two-barrel capacity; only one winch chain, cable or rope and one lifting block may be aboard unless spares are secured. A boat may not take or carry more than 30 sacks of culled oysters, or the volume of six sacks of unculled oysters while on the reef, in a day.',
    reportingRequirements: 'Attach a completed harvester/shell recovery tag to the outside of each sack immediately on filling, and keep it on file for 90 days. A dealer buying oysters directly from someone other than a licensed dealer must file a monthly report (Tex. Admin. Code 58.22).',
    source: rule('58.22', 'Commercial oyster fishing'),
    checkedOn: CHECKED,
  },
  {
    species: 'Blue Crab',
    season: 'Open all year, except that no crab trap or trap part may be placed, fished or left in coastal waters for 10 consecutive days beginning on the third Friday in February (Tex. Admin. Code 57.996).',
    gearType: 'Crab Traps',
    regulatoryBody: 'TPWD',
    description: 'Commercial crab fishing in Texas coastal waters, under a commercial crab fisherman\'s license managed through the crab license management program (Tex. Admin. Code 58.201 to 58.210).',
    status: 'Seasonal',
    limitations: 'Blue crabs under five inches across (tip of spine to tip of spine) may not be possessed, except no more than 5 percent by number of undersized crabs for bait, kept in a separate container. Egg-bearing crabs and stone crabs may not be possessed. A stone crab may not be taken by removing its left claw, retained claws must be at least 2-1/2 inches, and a stone crab must be returned at once. A female crab with its abdominal apron detached may not be bought or sold. No more than 20 ghost shrimp may be possessed for commercial purposes (Tex. Admin. Code 57.996).',
    reportingRequirements: 'Submit a commercial harvest report by the 10th of each month following a month in which you landed or transferred catch to anyone other than a licensed dealer; keep a copy two years (Tex. Admin. Code 57.993).',
    source: rule('57.996', 'Crabs and ghost shrimp'),
    checkedOn: CHECKED,
  },
  {
    species: 'Black Drum and Sheepshead (Commercial)',
    season: 'No closed season in the commercial limits read (Tex. Admin. Code 57.992).',
    regulatoryBody: 'TPWD',
    description: 'Commercial limits for black drum and sheepshead taken in Texas waters under the statewide commercial fishing proclamation.',
    status: 'Seasonal',
    limitations: 'Black drum: no daily bag limit, minimum length 14 inches, maximum length 30 inches. Sheepshead: no daily bag limit, minimum length 15 inches. From October through January, no mullet over 12 inches may be taken from public waters or possessed on a vessel (Tex. Admin. Code 57.992).',
    reportingRequirements: 'Submit a commercial harvest report by the 10th of each month following a month in which you landed or transferred catch to anyone other than a licensed dealer (Tex. Admin. Code 57.993).',
    source: rule('57.992', 'Bag, possession and length limits'),
    checkedOn: CHECKED,
  },
  {
    species: 'Southern Flounder (Commercial)',
    season: 'Closed November 1 through December 14 every year (Tex. Admin. Code 57.992).',
    activeMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12],
    regulatoryBody: 'TPWD',
    description: 'Commercial take of flounder (all species) in Texas waters.',
    status: 'Seasonal',
    limitations: 'Minimum length 15 inches. The daily bag limit is 30, and the possession limit equals the daily bag limit (Tex. Admin. Code 57.992).',
    reportingRequirements: 'Submit a commercial harvest report by the 10th of each month following a month in which you landed or transferred catch to anyone other than a licensed dealer (Tex. Admin. Code 57.993).',
    source: rule('57.992', 'Bag, possession and length limits'),
    checkedOn: CHECKED,
  },
  {
    species: 'Gulf Menhaden',
    season: 'The purse seine season opens the third Monday in April and runs until the annual landings limit for the season is reached or the first day of November, whichever comes first (Tex. Admin. Code 57.995).',
    gearType: 'Purse Seine',
    regulatoryBody: 'TPWD',
    description: 'Commercial purse seine fishery for menhaden (Brevoortia patronus). Landings are tracked with captain\'s daily fishing reports or another method TPWD specifies. The rule sets the annual landings limit and how it is adjusted each year.',
    status: 'Seasonal',
    source: rule('57.995', 'Menhaden'),
    checkedOn: CHECKED,
  },
  {
    species: 'Red Snapper, Grouper, Tilefish, King Mackerel and Sharks',
    season: 'The commercial season in Texas waters runs at the same time as the federal season in the Exclusive Economic Zone, which NMFS sets for red snapper, king mackerel and sharks. When federal or state waters are closed, these species landed in Texas may not be bought or sold and may not be transferred at sea (Tex. Admin. Code 57.991).',
    regulatoryBody: 'TPWD / NMFS',
    description: 'Texas adopts the federal individual fishing quota (IFQ) rules for red snapper, grouper and tilefish (50 CFR 622.21, 622.22, 622.30), which govern their commercial take, possession, transport and landing in Texas waters (Tex. Admin. Code 57.994).',
    status: 'Seasonal',
    limitations: 'No one may take, possess, land or sell red snapper, grouper or tilefish in or via state waters for commercial purposes without a valid federal Commercial Vessel Permit with the endorsements required under 50 CFR 622.20 (Tex. Admin. Code 57.994).',
    source: rule('57.994', 'Individual fishing quota'),
    checkedOn: CHECKED,
  },
];
