import type { Fishery } from './data';

// Alabama commercial fisheries, written from Chapter 220-3 of the Alabama Administrative Code (Department of
// Conservation and Natural Resources, Marine Resources Division).
//
// Every number and date below was read in the rule named on the entry, on the date in `checkedOn`. Anything the rules did
// not say is left out (no peak months, no fees, no year-stamped dates, no catch totals). The text was read in the Legal
// Information Institute's copy of the code, because the state's own site is awkward to read by machine.
//
// What the code does not contain: commercial shrimp season dates are not in chapter 220-3 (they are declared by the
// Commissioner), and the licensing sections of the Code of Alabama could not be read. The earlier stone crab, Spanish and
// king mackerel season, and flounder gigging entries were dropped because no rule in chapter 220-3 supports them.

const CHECKED = '2026-10-29';
const LII = 'https://www.law.cornell.edu/regulations/alabama/Ala-Admin-Code-r-220-X-3-';

const rule = (section: string, title: string) => ({ label: `Ala. Admin. Code r. 220-3-${section} (${title})`, url: `${LII}${section}` });

export const alabamaFisheries: Fishery[] = [
  {
    species: 'Shrimp (Inside Waters)',
    season: 'Chapter 220-3 sets no commercial shrimp season dates. Check the Marine Resources Division\'s current shrimp season announcements.',
    gearType: 'Shrimp Trawl',
    regulatoryBody: 'ADCNR Marine Resources Division',
    description: 'Commercial shrimping in Alabama\'s inside waters, regulated by the Commissioner of Conservation and Natural Resources (Ala. Admin. Code r. 220-3-.01).',
    status: 'Seasonal',
    limitations: 'Taking shrimp by trawl, seine, cast net or any other means, or taking other seafood by trawl, is prohibited in the nursery areas the rule lists, including Portersville Bay, Heron Bay, all of Weeks Bay (bait dip nets aside), all rivers, streams and creeks, and the Theodore Industrial Canal. Exclusive bait shrimping areas are permanently closed to commercial shrimping. In inside waters, trawls used together may not exceed 50 feet in total width along the cork line, no more than two trawls may be used, and one try trawl of up to 10 feet may be used in addition. Wings must be cut and tied to the wing line only on points, and the top leg line may not be longer than the bottom leg line. Washing a net or trawl by dragging it in waters closed to shrimping is unlawful (r. 220-3-.01).',
    source: rule('.01', 'Shrimping'),
    checkedOn: CHECKED,
  },
  {
    species: 'Oysters (Public Reefs)',
    season: 'Public water bottoms not closed by the Department of Public Health may be opened only from 7 a.m. to 2 p.m., Monday through Friday, from October 1 through April 30. Designated Saturdays may open from 7 a.m. to noon. All public water bottoms are closed from May 1 through September 30. Openings are announced by press release (r. 220-3-.15).',
    activeMonths: [10, 11, 12, 1, 2, 3, 4],
    regulatoryBody: 'ADCNR Marine Resources Division',
    description: 'Commercial oystering on Alabama\'s public oyster reefs, with areas and dates designated by the Marine Resources Division.',
    status: 'Seasonal',
    limitations: 'Oysters from the public reefs must be landed within one hour of the closing time each day. A licensed oyster catcher may take no more than eight sacks a day, or eight sacks per boat regardless of how many catchers are aboard, using the standard Alabama measure of one-quarter Alabama barrel per sack. A catcher may not move to another boat or transfer catch to avoid the limit (r. 220-3-.15). Oysters must be tagged (r. 220-3-.24), culled and sacked as the rules require (r. 220-3-.40).',
    source: rule('.15', 'Oyster season and harvest limits'),
    checkedOn: CHECKED,
  },
  {
    species: 'Blue Crab',
    season: 'The rules read set no general closed season. Crab traps may not be used in the Mobile Delta north of Interstate 10 eastbound (r. 220-3-.34), and other areas are closed temporarily (r. 220-3-.52).',
    gearType: 'Crab Traps',
    regulatoryBody: 'ADCNR Marine Resources Division',
    description: 'Commercial blue crab fishery, with a commercial crab catcher\'s license.',
    status: 'Seasonal',
    limitations: 'No one may take, sell, transport or possess blue crabs under five inches carapace width, tip to tip of the lateral spines, except soft-shelled or pre-molt crabs (with a pink or red line on the back paddle fin) held for shedding in a separate container marked "peelers" or "busters". Egg-bearing females must be returned to the water at once, except from January 15 through May 15. Two work boxes are allowed aboard (r. 220-3-.31).',
    reportingRequirements: 'Commercial crab fishermen must tag or mark containers of Alabama crabs with their full name, the number the Marine Resources Division issued, and the harvest date. Dealers keep containers marked this way (r. 220-3-.31). Dealers also file monthly reports by the 10th and complete Alabama trip tickets (r. 220-3-.35).',
    source: rule('.31', 'Crabs'),
    checkedOn: CHECKED,
  },
  {
    species: 'Menhaden (Purse Seine)',
    season: 'Third Monday in April through November 1, both dates inclusive (r. 220-3-.32).',
    gearType: 'Purse Seine',
    regulatoryBody: 'ADCNR Marine Resources Division',
    description: 'Commercial menhaden purse seining in the Mississippi Sound west and south of the line the rule describes, and in the Gulf out to three miles.',
    status: 'Seasonal',
    limitations: 'Purse seines may be used only for menhaden, herrings and anchovies, with an incidental bycatch of 5 percent by number of other fish (not game fish). Waters within one mile of the shoreline of Dauphin Island and within one mile of the Gulf beaches are closed (r. 220-3-.32).',
    source: rule('.32', 'Menhaden taken by purse seine'),
    checkedOn: CHECKED,
  },
  {
    species: 'Gulf Reef Fish (Snapper, Grouper, Tilefish)',
    season: 'Alabama waters are open to commercial taking of a Gulf reef fish species only while the adjoining federal waters are open to it, and are closed when the federal waters are closed (r. 220-3-.25).',
    regulatoryBody: 'ADCNR Marine Resources Division / NMFS',
    description: 'Commercial reef fish landings in Alabama, which follow the federal Gulf reef fish rules. The species list is the one in 50 CFR Part 622, Table 3 of Appendix A (r. 220-3-.46).',
    status: 'Seasonal',
    limitations: 'Fishermen landing reef fish in Alabama need a valid Alabama Commercial Hook and Line License. Vessels need a federal commercial vessel permit for Gulf reef fish and, where required, an individual fishing quota allocation. Fish managed under an IFQ may be sold only to an authorized dealer with the federal dealer permit, who must see the vessel permit and license and keep records of vessel, date, permit number and pounds for at least a year. IFQ landings follow 50 CFR Part 622 for landing, offloading, transport and reporting (r. 220-3-.25). Anglers must use non-stainless steel circle hooks with natural bait.',
    source: rule('.25', 'Commercial taking and landing of Gulf reef fish species'),
    checkedOn: CHECKED,
  },
  {
    species: 'Sharks (Commercial)',
    season: 'Open while the adjacent federal waters are open to the commercial harvest of that shark species, from 12:01 a.m. Monday through 11:59 p.m. Friday only, and not on Memorial Day, Independence Day or Labor Day. Open in Mobile Bay, Bon Secour Bay, Mississippi Sound and the Gulf south of the Gulf Intracoastal Waterway and west of Little Lagoon Pass (r. 220-3-.37).',
    regulatoryBody: 'ADCNR Marine Resources Division / NMFS',
    description: 'Commercial shark harvest in Alabama waters, which follows the federal shark seasons.',
    status: 'Seasonal',
    limitations: 'When the adjacent federal waters are closed to a shark species, it is unlawful to take or possess it for commercial purposes. A list of prohibited species includes basking, white, sand tiger, dusky, sandbar (unless the fisherman holds a NOAA sandbar research permit) and others the rule names. Gill net fishermen targeting other fish may keep incidental sharks up to 10 percent by dressed weight of the other fish. Anglers fishing for sharks must use non-offset non-stainless steel circle hooks with natural bait (r. 220-3-.37).',
    source: rule('.37', 'Commercial shark regulation'),
    checkedOn: CHECKED,
  },
  {
    species: 'Mullet and Net Fisheries',
    season: 'A roe mullet permit is required from October 24 through December 31 each year for anyone using a commercial gill net, trammel net or other entangling net with mesh from 2 inches (knot to knot) up to but not including 3 inches (r. 220-3-.03).',
    gearType: 'Gill Net, Trammel Net, Seine',
    regulatoryBody: 'ADCNR Marine Resources Division',
    description: 'Commercial gill net, trammel net and seine fishing in Alabama waters. Nets are licensed under Code of Alabama § 9-12-113.',
    status: 'Seasonal',
    limitations: 'Any person using or possessing any seine, gill net, trammel net or entangling net over 300 feet, or any such net for commercial purposes, must hold the net license or permit. A Spanish mackerel permit is required to possess Spanish mackerel while using or having such a net aboard, with limited exceptions for federal permit holders transporting nets to federal waters (r. 220-3-.03). Particular waters, such as Old River south of Ono Island, are closed to entangling nets (r. 220-3-.36).',
    source: rule('.03', 'Use of nets and harvest of mullet'),
    checkedOn: CHECKED,
  },
];
