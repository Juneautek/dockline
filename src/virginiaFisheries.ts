import type { Fishery } from './data';

// Virginia commercial fisheries, written from Agency 20 (Marine Resources Commission) of Title 4 of the Virginia
// Administrative Code: chapters 150 (whelk dredging), 252 (striped bass), 270 (blue crab fishery), 540 (Spanish and king
// mackerel), 590 (clams), 620 (summer flounder), 700 (crab pots) and 720 (oyster harvest restrictions).
//
// Every number and date below was read in the section named on the entry, on the date in `checkedOn`. Anything the rules
// did not say is left out (no peak months, no fees, no catch totals). Several Virginia rules carry the dates for the current
// year, such as the crab pot season end and the oyster harvest table, so those entries describe the pattern and say that the
// rule must be read for the current dates. The text was read in the Legal Information Institute's copy of the code.
//
// The earlier Atlantic menhaden (Reedville), croaker and spot, and hydraulic hard clam dredge entries were dropped because
// the chapters read here do not support them as written. Menhaden quotas are set in the Code of Virginia, which was not read.

const CHECKED = '2026-10-29';
const LII = 'https://www.law.cornell.edu/regulations/virginia/';

const rule = (section: string, title: string) => ({ label: `${section.replace('VAC20', ' VAC 20')} (${title})`, url: `${LII}${section}` });

export const virginiaFisheries: Fishery[] = [
  {
    species: 'Blue Crab (Chesapeake Bay)',
    season: 'Hard crab pots may be fished from March 17 through an end date the rule sets for the year (4VAC20-270-40). Other commercial crab gear is lawful April 15 through October 15. Hard crab pots may not be left in tidal waters outside the season. No commercial crabbing on Sunday (4VAC20-270-20).',
    gearType: 'Hard Crab Pots, Peeler Pots, Crab Dredge, Other Lawful Crab Gear',
    regulatoryBody: 'VMRC',
    description: 'Commercial blue crab fishery in Virginia tidal waters, managed by pot license category and daily time limits. The season end date changes by year, so read the current rule.',
    status: 'Seasonal',
    limitations: 'Hard crab pots and peeler pots may be harvested, retrieved, baited or set only from 3 a.m. to 5 p.m., though the Commissioner can rescind the daily limits for a pending weather event (4VAC20-270-30). Hard crab pot license categories are 85, 127, 170, 255 and 425 pots; no more than 210 peeler pots (4VAC20-270-50). Fish pots are limited to 10 percent of the gear license limit, up to 30 per vessel, when any crab pots are set, with exceptions (4VAC20-270-40). Cull rings: at least two unobstructed rings of at least 2-3/8 inches inside diameter, in opposite side panels of the upper chamber; seaside pots have their own sizes (4VAC20-700-20). Peeler crabs are limited by size: no more than 10 per bushel under 3-1/4 inches until July 15, and under 3-1/2 inches after (4VAC20-270-55). Daily harvest limits by license are in 4VAC20-270-51.',
    source: rule('4VAC20-270-40', 'Season limits'),
    checkedOn: CHECKED,
  },
  {
    species: 'Oysters (Public Grounds)',
    season: 'Public and unassigned grounds are open only on the dates, in the areas and with the gear in the table in 4VAC20-720-40, which the Commission updates each year. The table opens each area for a few weeks to a few months from October through March; the James River Seed Area can be extended but not beyond June 30 (4VAC20-720-35).',
    gearType: 'Hand Scrape, Hand Tong',
    regulatoryBody: 'VMRC',
    description: 'Commercial oyster harvest from public oyster grounds, under a limited-entry gear license, with harvest areas that rotate.',
    status: 'Seasonal',
    limitations: 'No taking or possessing oysters for commercial purposes on Saturday and Sunday, except up to one bushel per day by hand or ordinary tong for household use. In the table areas, no harvest before sunrise or after sunset, and vessels with a dredge or hand scrape may not leave the dock until an hour before sunrise (4VAC20-720-60). In the James River Seed Area oysters may be taken only by hand tong, and a boat harvesting from public grounds by hand tong may not carry a hand scrape or dredge. Seaside Eastern Shore harvest is by hand or hand tong only (4VAC20-720-70). A harvest permit is required for the James River areas (4VAC20-720-90, -91). The table sets daily bushel limits per person and per vessel for each gear and area.',
    source: rule('4VAC20-720-40', 'Open oyster harvest season, harvest areas and limits'),
    checkedOn: CHECKED,
  },
  {
    species: 'Whelk (Conch) Dredge',
    season: 'Area 2 (east of the Chesapeake Bay Bridge-Tunnel): April 1 through September 30. Area 3 (south of 36°45\'N to the North Carolina line, out to the three nautical mile line): year round. Area 1 follows the crab dredging season in the Code of Virginia, as the Commission may adjust it (4VAC20-150-30).',
    gearType: 'Whelk Dredge',
    regulatoryBody: 'VMRC',
    description: 'Commercial whelk (conch) dredging in the five areas the rule defines, under a conch dredging license (4VAC20-150-60).',
    status: 'Seasonal',
    limitations: 'No dredging on Sunday. In Area 1, dredges may be used only from an hour before sunrise to an hour after sunset, Monday through Saturday (4VAC20-150-40). In Areas 2 and 4, only conchs and horseshoe crabs may be taken, harvested or possessed, and all other catch must be returned at once (4VAC20-150-70). The rule limits the type and operation of the dredge (4VAC20-150-50).',
    source: rule('4VAC20-150-30', 'Whelk dredging areas and seasons'),
    checkedOn: CHECKED,
  },
  {
    species: 'Striped Bass (Commercial)',
    season: 'Chesapeake Bay area and coastal area: January 16 through December 31, except as adjusted by the individual quota rule (4VAC20-252-140).',
    regulatoryBody: 'VMRC / ASMFC',
    description: 'Commercial striped bass fishing under a commercial fisherman\'s registration license, the right gear license and a special permit (4VAC20-252-120, 4VAC20-252-130), with an individual commercial harvest quota (4VAC20-252-150).',
    status: 'Seasonal',
    limitations: 'Chesapeake Bay area: minimum 18 inches total length, with a maximum of 28 inches from March 15 through June 15. Coastal area: minimum 28 inches total length (4VAC20-252-140). Striped bass held for sale must carry a tamper-evident sealed tag approved by the Commission (4VAC20-252-120, -160). Striped bass caught outside the open season or area, or under the minimum size, must be returned at once.',
    source: rule('4VAC20-252-140', 'Commercial seasons, areas and size limits'),
    checkedOn: CHECKED,
  },
  {
    species: 'Summer Flounder (Commercial)',
    season: 'The commercial quota is for each calendar year; it is unlawful to harvest or land summer flounder commercially after the limit has been reached and announced (4VAC20-620-30).',
    regulatoryBody: 'VMRC / MAFMC / ASMFC',
    description: 'Commercial summer flounder landings, limited by an annual quota under the joint Mid-Atlantic Fishery Management Council and Atlantic States Marine Fisheries Commission plan, with vessel possession and landing limits and a summer flounder endorsement license (4VAC20-620-40, 4VAC20-620-41).',
    status: 'Seasonal',
    limitations: 'The minimum size for summer flounder taken by commercial gear is 14 inches total length (4VAC20-620-50).',
    source: rule('4VAC20-620-50', 'Summer flounder minimum size'),
    checkedOn: CHECKED,
  },
  {
    species: 'Spanish and King Mackerel',
    season: 'The rules read set no closed season. When the National Marine Fisheries Service announces a commercial closure in federal waters for Northern Zone Spanish mackerel, the Virginia daily limit drops (4VAC20-540-50).',
    regulatoryBody: 'VMRC / NMFS',
    description: 'Commercial Spanish and king mackerel landings in Virginia.',
    status: 'Seasonal',
    limitations: 'Minimum size is 14 inches total length for Spanish mackerel and 27 inches for king mackerel (4VAC20-540-40). There is a per-vessel daily possession and landing limit for Spanish mackerel, and it is lower during a federal closure (4VAC20-540-50).',
    source: rule('4VAC20-540-40', 'Minimum size limits'),
    checkedOn: CHECKED,
  },
  {
    species: 'Hard Clams (Relay)',
    season: 'Relay clam harvest is allowed only in the relay season under a permit, with Commission authorization before harvest from clean waters (4VAC20-590-30).',
    gearType: 'Patent Tong',
    regulatoryBody: 'VMRC',
    description: 'Relay clam harvest by permit. A clammer must notify the Commission\'s Operations Office before the boat leaves the dock, giving name, relay permit number, boat name and location (4VAC20-590-30).',
    status: 'Seasonal',
    limitations: 'Chowder clams may be allowed, and containers of clams must be returned as the rule requires (4VAC20-590-40). Other clam harvest rules, for example for the Seaside of the Eastern Shore, are in 4VAC20-70 and 4VAC20-100.',
    source: rule('4VAC20-590-30', 'Special permit restrictions'),
    checkedOn: CHECKED,
  },
];
