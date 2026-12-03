import type { Fishery } from './data';

// Connecticut commercial fisheries, written from the Regulations of Connecticut State Agencies, Title 26 (sections 26-142a
// commercial fishing, 26-157c lobsters) and the Connecticut General Statutes, chapter 491 (shellfish), as published by the
// Legal Information Institute and the Connecticut General Assembly.
//
// Every number and date below was read in the section named on the entry, on the date in `checkedOn`. Anything the rules did
// not say is left out (no peak months, no fees, no unstated quotas). Connecticut keeps most marine fisheries limits in
// statute and in the regulations of the Department of Energy and Environmental Protection, and the Department of Agriculture
// manages shellfish, so this module covers lobster, commercial finfish lengths, blue crab, whelk, shad and river herring, and
// shellfish. The text of sections 26-142a and 26-157c was read in the Legal Information Institute's copy.
//
// The earlier menhaden, hard clam "year-round" and summer flounder / black sea bass quota-period entries were dropped or
// reworded, because the sections read here do not state them.

const CHECKED = '2026-10-29';
const LII = 'https://www.law.cornell.edu/regulations/connecticut/Regs-Conn-State-Agencies-SS-';
const CGA = 'https://www.cga.ct.gov/current/pub/chap_491.htm';

const rule = (section: string, title: string) => ({ label: `Regs. Conn. State Agencies § ${section} (${title})`, url: `${LII}${section}` });
const statute = (section: string, title: string) => ({ label: `Conn. Gen. Stat. § ${section} (${title})`, url: CGA });

export const connecticutFisheries: Fishery[] = [
  {
    species: 'American Lobster (Long Island Sound, LMA 6)',
    season: 'Closed September 8 through November 28 each year in Lobster Management Area 6. During the closed season, lobster fishing is restricted as § 26-157c-1(g) describes (Regs. Conn. State Agencies § 26-157c-1).',
    gearType: 'Lobster Pots and Traps, Trawls, Diving, Hand',
    regulatoryBody: 'CT DEEP / ASMFC',
    description: 'Commercial lobster fishing under a commercial license, with pot tags issued each year under the American Lobster Fishery Management Plan of the Atlantic States Marine Fisheries Commission (§ 26-157c-4).',
    status: 'Seasonal',
    limitations: 'Lobsters may be taken only by pots, traps, trawls or similar devices, by skin diving or by hand; spears and hooks are prohibited. Minimum carapace length in LMA 6 is 3-3/8 inches and maximum is 5-1/4 inches, measured from the rear of the eye socket to the rear of the carapace. No one may keep a female with eggs or one that has had them removed, or one with a v-notch, in LMA 6 (§ 26-157c-1). Pots need either a horizontal escape vent of at least 2 by 5-3/4 inches or two circular vents of at least 2-5/8 inches, and non-wood pots need an escapement panel of at least 3-3/4 by 3-3/4 inches held closed with untreated natural fiber or uncoated ferrous wire of no more than 3/32 inch (§ 26-157c-2). A vessel with an otter trawl or beam trawl aboard may have no more than 100 lobsters per day or trip (§ 26-157c-3).',
    source: rule('26-157c-1', 'Taking lobsters, general'),
    checkedOn: CHECKED,
  },
  {
    species: 'Commercial Finfish (Minimum Lengths)',
    season: 'The rules read set no commercial season dates for these species; most are managed by quota and notice.',
    regulatoryBody: 'CT DEEP',
    description: 'No person may possess any fish taken by commercial fishing gear or for commercial purposes under the lengths in § 26-142a-8a(b), and none may be bought, sold or offered for sale below them.',
    status: 'Seasonal',
    limitations: 'Minimum lengths, snout to tail: tautog 14 inches; scup 9 inches; black sea bass 11 inches; winter flounder 12 inches; summer flounder 14 inches; weakfish 16 inches; Atlantic tomcod 7 inches; Atlantic cod 22 inches; yellowtail flounder 13 inches; haddock 22 inches; pollock 19 inches (Regs. Conn. State Agencies § 26-142a-8a(b)).',
    source: rule('26-142a-8a', 'Species restrictions'),
    checkedOn: CHECKED,
  },
  {
    species: 'Whelk (Channeled and Knobbed)',
    season: 'The rules read set no whelk season.',
    gearType: 'Whelk Pots',
    regulatoryBody: 'CT DEEP / ASMFC',
    description: 'Commercial whelk fishing. The minimum size rises in steps over several years, up to a final minimum of 5-1/2 inches in shell length or 2-1/4 inches in shell height.',
    status: 'Seasonal',
    limitations: 'The rule sets each step by date for channeled and knobbed whelk: 4.75 inches in length or 1 15/16 inches in height, then 5 inches or 2 inches, then 5-1/4 inches or 2-1/8 inches, then 5-1/2 inches or 2-1/4 inches. Read the rule for the step now in force. Shell length is measured from the spire apex to the siphonal canal (Regs. Conn. State Agencies § 26-142a-8a(b)(16)).',
    source: rule('26-142a-8a', 'Species restrictions'),
    checkedOn: CHECKED,
  },
  {
    species: 'Blue Crab',
    season: 'Closed December 1 to April 30 for any purpose (Regs. Conn. State Agencies § 26-142a-4).',
    activeMonths: [5, 6, 7, 8, 9, 10, 11],
    regulatoryBody: 'CT DEEP',
    description: 'Blue crab may be taken only by scoop net, handline, or the manually operated, personally attended devices the rule lists, not by commercial pots.',
    status: 'Seasonal',
    limitations: 'Permitted devices: a manually closed caging device like the Star Crab Trap, circular topless traps up to 26 inches across, and semicircular cylindrical traps up to 12 inches across with hinged entrances or ends. Hard blue crabs must be at least 5 inches tip to tip of spikes; soft crabs at least 3-1/2 inches. No female crab with visible eggs or with the egg pouch removed. No uncooked crab meat without the shell attached, and no more than two claws per crab (§ 26-142a-8a(a)).',
    source: rule('26-142a-8a', 'Species restrictions'),
    checkedOn: CHECKED,
  },
  {
    species: 'American Shad, River Herring and Tomcod',
    season: 'Shad and river herring (alewife and blueback): closed June 16 to March 31, and no commercial taking from Friday night sundown to Sunday night sundown (alewives and blueback herring may still be taken by scoop net or sport fishing). Tomcod: closed April 16 to November 30 (Regs. Conn. State Agencies § 26-142a-4). Fyke, trap and pound nets in the Connecticut River have a closed season (§ 26-142a-5).',
    activeMonths: [4, 5, 6],
    gearType: 'Fyke Net, Trap Net, Pound Net, Scoop Net',
    regulatoryBody: 'CT DEEP',
    description: 'Commercial shad and river herring fishing in the waters the rules list (§ 26-142a-2), with gear specifications (§ 26-142a-6).',
    status: 'Seasonal',
    limitations: 'Eels, carp, suckers and minnows have no closed season in the listed waters. Yellow perch, white perch and catfish are closed April 1 to September 30, though catfish may be taken as an incidental species in the shad fishery.',
    source: rule('26-142a-4', 'Seasons'),
    checkedOn: CHECKED,
  },
  {
    species: 'Oysters, Clams and Other Shellfish (Natural Beds)',
    season: 'No oysters or shells may be taken from the specified natural oyster beds between July 20 and September 20, or from the Housatonic River between July 20 and October 20. No taking shells or shellfish from the shores or waters between sunset and sunrise (Conn. Gen. Stat. §§ 26-232, 26-228).',
    gearType: 'Oyster Dredge',
    regulatoryBody: 'CT Department of Agriculture (Bureau of Aquaculture)',
    description: 'Commercial oyster, clam, mussel and other molluscan shellfish harvest from natural beds. A person must be licensed by the Commissioner of Agriculture to take them for commercial purposes, and the boat must be licensed (§ 26-212, § 26-213).',
    status: 'Seasonal',
    limitations: 'No dredge with a chain bag with rings under 3/4 inch, or a net bag with mesh under two inches knot to knot, on any natural oyster bed (§ 26-217). Eastern oysters under three inches long, or not ready for harvest as the Commissioner determines, may not be taken, except for sale, transplant and relay for aquaculture (§ 26-234b). Shellfish grounds leasing follows the bidding procedures in Regs. Conn. State Agencies § 26-194-2.',
    source: statute('26-232', 'Taking oysters from natural beds'),
    checkedOn: CHECKED,
  },
];
