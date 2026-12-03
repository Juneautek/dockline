import type { Fishery } from './data';

// Maine commercial fisheries, written from Division 188 (Marine Resources: General) of the Department of Marine Resources
// rules in the Code of Maine Rules (13-188 CMR): chapters 10 (clams and quahogs), 11 (scallops), 13 (whelks), 25 (lobster
// and crab), 26 (sea urchins), 32 (eels and elvers) and 45 (shrimp), as published by the Legal Information Institute.
//
// Every number and date below was read in the chapter named on the entry, on the date in `checkedOn`. Anything the rules did
// not say is left out (no peak months, no fees, no unstated quotas). Several Maine chapters carry the open days and quotas for
// the current year (scallop open days, urchin days, elver quotas), so those entries give the standing rule and say that the
// current schedule must be read. Maine's licenses are set in Title 12 of the Maine Revised Statutes, which was not read.
//
// The earlier Atlantic herring, bluefin tuna, halibut and "Peak: June to November" lobster claims were dropped or reworded
// because the chapters read here do not state them. Northern shrimp is under a closure, which the rule states.

const CHECKED = '2026-10-29';
const LII = 'https://www.law.cornell.edu/regulations/maine/13-188-C-M-R-';

const rule = (id: string, title: string) => ({ label: `13-188 CMR ${id.replace('ch-', 'ch. ').replace('-SS-', ' § ')} (${title})`, url: `${LII}${id}` });

export const maineFisheries: Fishery[] = [
  {
    species: 'American Lobster',
    season: 'The chapters read set no closed season for lobster (13-188 CMR ch. 25). Trap removal and trap limit compliance are set zone by zone (ch. 25 §§ 05, 10).',
    gearType: 'Lobster Traps',
    regulatoryBody: 'Maine Department of Marine Resources / ASMFC',
    description: 'Commercial lobster and crab fishing under a lobster and crab fishing license, in the lobster management zones.',
    status: 'Seasonal',
    limitations: 'All lobster fishers must v-notch all egg-bearing female lobsters caught, and v-notched females, or females mutilated in a way that could hide the mark, may not be kept (ch. 25 § 15). The Commissioner sets trap limits by lobster management zone, in steps over time (ch. 25 § 10). In the waters of Casco Bay the rule defines, no trawl may carry more than 12 lobster traps, and in some areas west of Cape Elizabeth no more than 3 (ch. 25 § 04). Electronic tracking applies to federally permitted lobster vessels (ch. 25 § 98). An approved crab trap is a top-entry trap with an opening at least 3.66 inches across (ch. 25 § 02).',
    source: rule('ch-25-SS-10', 'Lobster trap limits established by lobster management zones'),
    checkedOn: CHECKED,
  },
  {
    species: 'Inshore Sea Scallops',
    season: 'Dragging for scallops in Maine\'s territorial waters is prohibited from April 16 to November 30, and diving from April 30 to November 14, both dates inclusive. Fishing is allowed only on the open days set each season in 13-188 CMR ch. 11 § 11, and in Zone 2 only in open rotational management areas (ch. 11 § 03).',
    gearType: 'Scallop Drag, Diving',
    regulatoryBody: 'Maine Department of Marine Resources',
    description: 'Commercial scallop fishing under a commercial scallop license, with zone-by-zone open days, rotational management areas, limited access areas and Cobscook Bay limits (ch. 11 §§ 09 to 12).',
    status: 'Seasonal',
    limitations: 'The open days differ by zone and by dragger or diver, and are written into the rule for each season, so read the current ch. 11 § 11 for the schedule. Scallop drags have configuration limits (ch. 11 § 04), gear restrictions (ch. 11 § 05) and municipal mooring field closures (ch. 11 § 06). The license is a limited entry system (ch. 11 § 14).',
    source: rule('ch-11-SS-03', 'Atlantic sea scallops harvesting season'),
    checkedOn: CHECKED,
  },
  {
    species: 'Green Sea Urchin',
    season: 'Open days are set by zone each season: Zone 1 is open on weekdays from November through February for a limited number of days chosen by each harvester, with Zone 2 under its own schedule and limited access areas (13-188 CMR ch. 26 § 07, § 19).',
    gearType: 'Diving, Trapping, Raking, Dragging',
    regulatoryBody: 'Maine Department of Marine Resources',
    description: 'Commercial sea urchin fishing in Zones 1 and 2, with a license limited entry system, tagging and daily electronic reporting (ch. 26 §§ 12, 15, 50).',
    status: 'Seasonal',
    limitations: 'No urchin with a shell under 2-1/16 inches or over 3 inches in longest diameter may be taken, possessed, shipped or sold, with possession tolerances of 5 percent of a bulk pile and take tolerances for harvesters that differ by zone and method (ch. 26 §§ 02, 03). A drag may not exceed 5 feet 6 inches effective fishing width, and a Zone 2 drag needs an escape panel (ch. 26 § 05). Weekly tote limits are the daily zone limit times the number of open days (ch. 26 § 40). Days fished must be tracked, and harvesting beyond the allotted days is fishing out of season (ch. 26 § 50).',
    source: rule('ch-26-SS-02', 'Sea urchin minimum size'),
    checkedOn: CHECKED,
  },
  {
    species: 'Elvers (Glass Eels)',
    season: 'The elver season and individual quotas are set each year in 13-188 CMR ch. 32 § 35, with area closures in ch. 32 § 03.',
    regulatoryBody: 'Maine Department of Marine Resources / ASMFC',
    description: 'Elver fishing under an elver license, with an individual fishing quota for each license holder and separate quotas for the four Maine tribes, which the rule allocates by pound.',
    status: 'Seasonal',
    limitations: 'Elvers may not be fished for, taken or possessed in the closed areas the rule lists, including parts of Camden Harbor, the Penobscot River above the old Veazie dam site and several streams and brooks in Bangor, Brewer, Ellsworth and Tremont (ch. 32 § 03). Dealers and exporters have their own limitations and requirements (ch. 32 §§ 42, 43).',
    source: rule('ch-32-SS-03', 'Eel and elver area closures'),
    checkedOn: CHECKED,
  },
  {
    species: 'Quahogs',
    season: 'The chapters read set no quahog season.',
    gearType: 'Clam Hoe, Hand Rake, Hand Tongs',
    regulatoryBody: 'Maine Department of Marine Resources',
    description: 'Hard-shelled clam (Mercenaria mercenaria) harvest.',
    status: 'Seasonal',
    limitations: 'It is unlawful to take, possess, ship, transport, buy or sell quahogs under one inch in thickness (hinge width), with a 5 percent tolerance of any bulk pile, with an exemption for aquaculture lease holders. In the listed areas, including Maquoit Bay and Middle Bay in Cumberland County, quahogs may be taken only by hand digging with a clam hoe, hand raking, hand tonging or picking by hand (13-188 CMR ch. 10 §§ 01, 04).',
    source: rule('ch-10-SS-04', 'Quahog minimum size'),
    checkedOn: CHECKED,
  },
  {
    species: 'Waved Whelk',
    season: 'The whelk trap may not be raised, hauled or transferred from coastal waters at night (1/2 hour after sunset to 1/2 hour before sunrise) from June 1 to October 31, or on weekends from 4 p.m. Saturday to 1/2 hour before sunrise Monday from June 1 to August 31, except during a hurricane warning (13-188 CMR ch. 13 § 01).',
    gearType: 'Whelk Traps',
    regulatoryBody: 'Maine Department of Marine Resources',
    description: 'Waved whelk (Buccinum undatum) fishing, by trap only, under a whelk permit.',
    status: 'Seasonal',
    limitations: 'No more than three traps on a single line and buoy. Each buoy and trap is marked with the Whelk Permit number followed by the letter "W". Each trap needs an escape vent in the bottom half at least 1-1/2 inches square or round. No whelk with an overall shell length under 2-1/2 inches may be possessed. Whelks taken as bycatch from lobster traps are exempt from the three-trap, marking and vent rules (ch. 13 § 01). Periwinkles are covered in ch. 13 § 20.',
    source: rule('ch-13-SS-01', 'Harvesting of waved whelk'),
    checkedOn: CHECKED,
  },
  {
    species: 'Northern Shrimp',
    season: 'There is no season for shrimp. It is unlawful to fish for or take by any method, or to land, ship, transport, sell or possess shrimp harvested from Maine\'s coastal waters. Dealers may hold shrimp that were legally obtained (13-188 CMR ch. 45 § 05).',
    regulatoryBody: 'Maine Department of Marine Resources / ASMFC',
    description: 'The Maine shrimp fishery is closed. The chapter still carries its net restrictions, trap rules and reporting rules for a season that may be set again (ch. 45 §§ 10, 15, 24).',
    status: 'Closed',
    limitations: 'Processing shrimp in Maine is unlawful except during a fishing season, though the Department issues a processing permit to a processor who documents that the shrimp were lawfully harvested (ch. 45 § 05).',
    source: rule('ch-45-SS-05', 'Shrimp season'),
    checkedOn: CHECKED,
  },
];
