import type { Fishery } from './data';

// New York commercial fisheries, written from Title 6 of the New York Codes, Rules and Regulations (Department of
// Environmental Conservation), Chapter I, Subchapter F (Marine Fisheries): Parts 40 (marine fish), 43 (surf clam and ocean
// quahog), 44 (lobsters and crabs), 49 (shellfish management) and 50 (miscellaneous marine species).
//
// Every number and date below was read in the section named on the entry, on the date in `checkedOn`. Anything the rules
// did not say is left out (no peak months, no fees, no year-stamped dates, no unstated quotas). Section 40.1 is a very long
// table that is mostly recreational, with commercial seasons and trip limits for many species set by the department under
// its subdivisions, so the finfish entry names the structure and the striped bass rules, not every limit. The text was read
// in the Legal Information Institute's copy of the code.
//
// The earlier squid trimester, scup period, bluefish season, golden tilefish and striped bass "July 1 to December 15" entries
// were dropped or reworded because the sections read here do not state them as written.

const CHECKED = '2026-10-29';
const LII = 'https://www.law.cornell.edu/regulations/new-york/6-NYCRR-';

const rule = (section: string, title: string) => ({ label: `6 NYCRR ${section} (${title})`, url: `${LII}${section}` });

export const newYorkFisheries: Fishery[] = [
  {
    species: 'American Lobster',
    season: 'Lobsters from Lobster Management Area 4 may not be harvested or landed from April 30 through May 31. Lobster traps may be set unbaited one week before the end of the closed season, and no trap may be in the water from April 30 to May 24 unless the holder is licensed for other species taken in them (6 NYCRR 44.1).',
    gearType: 'Lobster Pots and Traps',
    regulatoryBody: 'NYSDEC Division of Marine Resources / ASMFC',
    description: 'Commercial lobster fishing under a lobster permit, with trap tag allocations by lobster management area. These closures apply to commercial and recreational lobstermen alike.',
    status: 'Seasonal',
    limitations: 'Every pot or trap in use or aboard a vessel must carry a color-coded trap tag issued by the department or an authorized vendor or agency. Traps need escape vents and a hinged escape panel held closed by untreated ferrous wire not over 3/32 inch or untreated natural fiber (cotton, sisal, hemp or manila) not over 3/16 inch. Trap tag allocations are based on historical trap levels, with a routine loss allowance and an additional 15 percent for Management Area 6B on request (6 NYCRR 44.1).',
    source: rule('44.1', 'Lobsters'),
    checkedOn: CHECKED,
  },
  {
    species: 'Blue Crab and Jonah Crab',
    season: 'The sections read set no closed season for blue crab or Jonah crab (6 NYCRR 44.2).',
    gearType: 'Crab Pots and Traps',
    regulatoryBody: 'NYSDEC Division of Marine Resources',
    description: 'Commercial blue crab and Jonah crab fishing under a crab permit.',
    status: 'Seasonal',
    limitations: 'Blue crabs under 4-1/2 inches carapace width (hard), 3-1/2 inches (soft) or 3 inches (peeler or shedder) may not be possessed or landed. Whole Jonah crabs under 4-3/4 inches carapace width may not be possessed or landed. Crab pots need a distinctive colored buoy or marker on sinking line (not braided steel cable), with the permit holder\'s assigned number, and may not use liquid containers as buoys. Pots need an escape panel of at least 6 by 4 inches, untreated natural wood no more than 3/8 inch thick or hinged to open (6 NYCRR 44.2).',
    source: rule('44.2', 'Crabs'),
    checkedOn: CHECKED,
  },
  {
    species: 'Horseshoe Crab',
    season: 'Harvest limits and quota periods are set by the department following consultation with industry, effective on 72 hours\' written notice to permit holders. The commercial bait harvest may not exceed New York\'s annual (January 1 to December 31) allocation from the Atlantic States Marine Fisheries Commission (6 NYCRR 44.3).',
    regulatoryBody: 'NYSDEC Division of Marine Resources / ASMFC',
    description: 'Commercial horseshoe crab bait harvest under a permit, limited to the amount allocated to New York.',
    status: 'Seasonal',
    limitations: 'When the department finds the quota will be harvested before the end of the year it prohibits commercial harvest on 72 hours\' written notice. A harvest limit is the number of horseshoe crabs a permit holder may take or possess in 24 hours, and no more than two harvest limits may be aboard a vessel or in a vehicle, if at least two permit holders are on board (6 NYCRR 44.3).',
    source: rule('44.3', 'Horseshoe crabs'),
    checkedOn: CHECKED,
  },
  {
    species: 'Bay Scallops',
    season: 'From the first Monday in November to March 31, both inclusive (6 NYCRR 49.1).',
    activeMonths: [11, 12, 1, 2, 3],
    regulatoryBody: 'NYSDEC Division of Marine Resources',
    description: 'Bay scallop harvest in the Peconic bays and other waters of the marine district.',
    status: 'Seasonal',
    limitations: 'Only scallops with an annual growth line and at least 2-1/4 inches from the middle of the hinge to the middle of the bill may be taken, and they must be culled when taken. Scallops that do not meet this must be returned alive at once; when taken unavoidably they may make up no more than two percent by number of the catch (6 NYCRR 49.1).',
    source: rule('49.1', 'Bay scallops'),
    checkedOn: CHECKED,
  },
  {
    species: 'Oysters',
    season: 'The section read sets no open season dates for oysters.',
    regulatoryBody: 'NYSDEC Division of Marine Resources',
    description: 'Oysters (Crassostrea virginica) taken in the marine and coastal district.',
    status: 'Seasonal',
    limitations: 'Oysters under 3 inches in the longest diameter may not be taken, possessed on the waters or landed, except oysters transplanted or cultured under permit. Oysters must be culled when taken, and undersize oysters returned alive. Undersize oysters may make up no more than five percent by number of any bushel or container (6 NYCRR 49.2).',
    source: rule('49.2', 'Oysters'),
    checkedOn: CHECKED,
  },
  {
    species: 'Whelk (Channeled and Knobbed)',
    season: 'The section read sets no closed season for whelk.',
    gearType: 'Whelk Pots and Traps',
    regulatoryBody: 'NYSDEC Division of Marine Resources',
    description: 'Commercial whelk harvest. Whelk pots or traps baited with horseshoe crab must hold the bait in a bait saving device (6 NYCRR 50.1).',
    status: 'Seasonal',
    limitations: 'No person may take, possess or land whelk under 5-1/2 inches in length or 2-1/4 inches in height. In the Long Island Sound Management Region, smaller minimums apply if Connecticut adopts a minimum size (6 NYCRR 50.1).',
    source: rule('50.1', 'Marine gastropods'),
    checkedOn: CHECKED,
  },
  {
    species: 'Striped Bass (Commercial)',
    season: 'The commercial striped bass fishery can be closed before December 31 if the allowable harvest cap is projected to be met. Written notice goes to all permitted fishers and dealers before a closure (6 NYCRR 40.1).',
    regulatoryBody: 'NYSDEC Division of Marine Resources / ASMFC',
    description: 'Commercial striped bass fishing under a striped bass commercial permit, with an individual quota paid out as numbered tags. A full share permit holder gets a full share of tags and a partial share permit holder gets 20 percent of the individual allocation.',
    status: 'Seasonal',
    limitations: 'No one may take or possess striped bass for commercial purposes on a charter vessel, open boat or any vessel carrying passengers for hire. Striped bass may not be cleaned, cut or skinned in a way that hides their total length or identity, except for immediate consumption. Any overharvest above the cap is subtracted from the next year\'s cap (6 NYCRR 40.1).',
    source: rule('40.1', 'Marine fish: open seasons, size and catch limits'),
    checkedOn: CHECKED,
  },
  {
    species: 'Surf Clams and Ocean Quahogs',
    season: 'The annual harvest limit covers January 1 through December 31 and is announced no later than November 15 of the year before. Harvest is only in the approved areas: Long Island Sound east of a line north of Mt. Sinai Harbor, and Gardiners and Napeague Bays east of a line from Orient Point to Hog Creek Point (6 NYCRR 43-1.5, 43-2.6).',
    gearType: 'Mechanical Harvest',
    regulatoryBody: 'NYSDEC Division of Marine Resources',
    description: 'Mechanical harvest of surf clams and ocean quahogs, under a permit, in the areas the rule defines and in the certified waters of the Atlantic Ocean.',
    status: 'Seasonal',
    limitations: 'Permits, gear restrictions, container and tagging requirements, vessel monitoring and reporting rules are in Subparts 43-1 to 43-3 (6 NYCRR 43-1.4 to 43-1.10, 43-2.4 to 43-2.10). The department can end harvest on 48 hours\' notice when the annual limit will be met.',
    source: rule('43-1.5', 'Approved harvest areas and seasons'),
    checkedOn: CHECKED,
  },
];
