import type { Fishery } from './data';

// Georgia commercial fisheries, written from Subject 391-2-4 (Saltwater Fishing Regulations) of the Rules of the Georgia
// Department of Natural Resources, Coastal Resources Division.
//
// Every number and date below was read in the rule named on the entry, on the date in `checkedOn`. Anything the rules did
// not say is left out (no peak months, no fees, no year-stamped dates, no catch totals). The text was read in the Legal
// Information Institute's copy of the rules, because the state's own site is awkward to read by machine.
//
// What the rules do not contain: the food shrimp trawling seasons and the license rules are in the Official Code of Georgia
// (O.C.G.A. Title 27), which could not be read, so the shrimp entry says so. The earlier whelk season, blue crab "year-round"
// and hard clam aquaculture entries were dropped or reworded because the rules read do not support them as written.

const CHECKED = '2026-10-29';
const LII = 'https://www.law.cornell.edu/regulations/georgia/Ga-Comp-R-Regs-R-';

const rule = (id: string, title: string) => ({ label: `Ga. Comp. R. & Regs. ${id} (${title})`, url: `${LII}${id}` });

export const georgiaFisheries: Fishery[] = [
  {
    species: 'Food Shrimp',
    season: 'The shrimp trawling seasons are set under O.C.G.A. § 27-4-133, which the rules refer to but do not repeat. Check the Coastal Resources Division\'s current announcements.',
    gearType: 'Shrimp Trawl, Cast Net',
    regulatoryBody: 'Georgia DNR Coastal Resources Division',
    description: 'Commercial food shrimp trawling in Georgia\'s sounds and offshore waters, and commercial shrimp castnet harvesting (Ga. Comp. R. & Regs. 391-2-4-.05, 391-2-4-.09).',
    status: 'Seasonal',
    limitations: 'Every shrimp trawler fishing for food shrimp in Georgia\'s sounds must have a qualified turtle excluder device in each net. Offshore, seaward of the sounds, a TED is required April 1 through December 31 south of 31°20\'N, and April 1 through November 30 north of it. A single net with a headrope of 30 feet or less and a perimeter of no more than 82 feet is exempt, as is a try net of 20 feet or less pulled directly in front of another net (391-2-4-.05). Bycatch reduction devices are required as specified in 391-2-4-.08. A food shrimp species endorsement is required of any licensed commercial fisherman employed by a shrimp castnet harvester or aboard a trawl vessel, unless aboard a vessel with a trawler crew license (391-2-4-.17).',
    reportingRequirements: 'Commercial seafood harvesters, crab harvesters and shrimp castnet harvesters who sell to anyone other than a licensed Georgia seafood dealer must report on the department\'s commercial fishing records form (391-2-4-.09).',
    source: rule('391-2-4-.05', 'Shrimp trawl gear specifications'),
    checkedOn: CHECKED,
  },
  {
    species: 'Blue Crab',
    season: 'The rules read set no closed season for commercial crabbing.',
    gearType: 'Crab Traps',
    regulatoryBody: 'Georgia DNR Coastal Resources Division',
    description: 'Commercial blue crab trapping, under a commercial crab license. Crab trawling is governed by the same Code section that governs shrimp trawling.',
    status: 'Seasonal',
    limitations: 'A commercial crab trap must have at least two escape rings with an unobstructed opening of at least 2-3/8 inches inside diameter, set in the vertical outside walls (not the top or bottom). A trap fished without a commercial fishing license or a commercial crabbing license must have a fluorescent green or lime green float, and no trap fished for sale may have one. A commercial peeler crab trap needs mesh of at least 1 inch, measures at least 24 by 24 by 24 inches, is exempt from the escape ring rule, and may be baited only with legal-sized live male blue crabs (391-2-4-.07). A crab endorsement is required of any licensed commercial fisherman employed by a commercial crab harvester or soft-shell crab dealer or aboard a trawl vessel harvesting crab (391-2-4-.17).',
    source: rule('391-2-4-.07', 'Crabbing'),
    checkedOn: CHECKED,
  },
  {
    species: 'American Shad',
    season: 'January 1 through March 31. The Commissioner can open or close the season up to 30 days after March 31 in any area. The Altamaha River system downstream of the Seaboard Coastline Railroad bridge (at Altamaha Park) is open Monday through Friday (391-2-4-.02).',
    activeMonths: [1, 2, 3],
    gearType: 'Gill Net, Drift Net',
    regulatoryBody: 'Georgia DNR Coastal Resources Division',
    description: 'Commercial shad fishing in the Savannah and Altamaha river systems, in the waters the rule lists, under a shad endorsement (391-2-4-.17).',
    status: 'Seasonal',
    limitations: 'Nets must be set or fished only in flowing water within the banks of the stream channels, never in sloughs or dead oxbow lakes. Only the waters the rule names in the Savannah and Altamaha systems are open (391-2-4-.02).',
    source: rule('391-2-4-.02', 'Shad fishing'),
    checkedOn: CHECKED,
  },
  {
    species: 'Whelk, Horseshoe Crab, Eel and Catfish',
    season: 'The rules read set no closed season. Horseshoe crabs may be taken for bait only when salt waters are open to trawling for shrimp, whelk or blue crab under O.C.G.A. § 27-4-133 (391-2-4-.15).',
    regulatoryBody: 'Georgia DNR Coastal Resources Division',
    description: 'Several species need their own commercial fishing species endorsement, in addition to the commercial fishing license and boat license: whelk, horseshoe crab, eel, saltwater catfish, finfish generally, bait shrimp, bait minnows and cannonball jellyfish (391-2-4-.17).',
    status: 'Seasonal',
    limitations: 'Horseshoe crabs: no one may take or possess more than 25 at a time, nor have more than 75 aboard, whichever is less, apart from incidental catch returned unharmed. A medical takings permit lets a permit holder take them for blood collection (391-2-4-.15). Eel fishing is lawful in the salt waters and the parts of rivers the rule lists (391-2-4-.01). Catfish in saltwater may be taken commercially in all salt waters except the parts of the Altamaha River the rule closes (391-2-4-.13).',
    source: rule('391-2-4-.17', 'Commercial fishing species endorsements'),
    checkedOn: CHECKED,
  },
  {
    species: 'Oysters and Hard Clams (Commercial Shellfish)',
    season: 'The rules read set no commercial shellfish season dates. Extra icing, shading and harvest-record rules apply during the "Vibrio control months" defined in 391-2-4-.19.',
    gearType: 'Hand, Rake, Tong',
    regulatoryBody: 'Georgia DNR Coastal Resources Division',
    description: 'Commercial oyster and clam harvest, covering the shellfish endorsement that master harvesters and their employees need (391-2-4-.17) and water bottom leases (391-2-4-.18).',
    status: 'Seasonal',
    limitations: 'Georgia adopts the National Shellfish Sanitation Program Model Ordinance, and violations of it are violations of the state rule. Hatcheries and nurseries supplying seed must be certified. Clam seed may be no larger than one-half inch and oyster seed no larger than one inch (391-2-4-.18). During Vibrio control months, oysters from subtidal harvest areas must be tagged, shaded and adequately iced, and the harvester keeps a closed season harvest record (391-2-4-.19).',
    source: rule('391-2-4-.19', 'Commercial shellfish; requirements for Vibrio control'),
    checkedOn: CHECKED,
  },
];
