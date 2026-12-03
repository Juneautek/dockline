import type { Fishery } from './data';

// Hawaii commercial fisheries, written from the Division of Aquatic Resources' (DAR) own copies of the Hawaii
// Administrative Rules, Title 13 (chapters 13-74, 13-75, 13-83, 13-86.1, 13-94, 13-95), and, for the longline fishery,
// the federal rules at 50 CFR 665.
//
// Every number and date below was read in the chapter named on the entry, on the date in `checkedOn`. Anything the
// rules did not say is left out (no peak months, no fees, no year-stamped dates, no catch limits). The DAR PDFs are marked
// "unofficial copy"; DAR will supply an official copy on request. When a chapter is amended, check the entry again.
//
// The earlier "Monchong" entry was dropped because no rule covering it was found in these chapters. The bottomfish
// "September 1 to August 31" season was dropped because the bottomfish rule does not state it.

const CHECKED = '2026-10-29';
const DAR = 'https://dlnr.hawaii.gov/dar/files';
const ECFR = 'https://www.ecfr.gov/current/title-50/part-665/section-';

const har = (label: string, path: string) => ({ label, url: `${DAR}/${path}` });
const BOTTOMFISH = har('HAR 13-94 (bottomfish management)', '2014/05/ch94.pdf');
const MARINE = har('HAR 13-95 (taking and selling of certain marine resources)', '2018/12/ch95rev3.pdf');
const GEAR = har('HAR 13-75 (possession and use of certain fishing gear)', '2014/05/ch75rev.pdf');
const CUCUMBER = har('HAR 13-86.1 (sea cucumber management)', '2016/01/ch86.1.pdf');
const LONGLINE = { label: 'NOAA / 50 CFR 665.801 and 665.806 (Hawaii longline permits and prohibited areas)', url: `${ECFR}665.801` };

export const hawaiiFisheries: Fishery[] = [
  {
    species: 'Hawaii Pelagic Longline (Bigeye Tuna, Swordfish)',
    season: 'The federal rules read set no calendar season. NMFS can require an observer on any trip (50 CFR 665.808).',
    gearType: 'Longline (deep-set and shallow-set)',
    regulatoryBody: 'NMFS / Western Pacific Regional Fishery Management Council',
    description: 'Longline fishery for western Pacific pelagic species in the Exclusive Economic Zone around the Hawaiian Archipelago. A vessel must be registered under a Hawaii longline limited access permit to fish this way or to land or transship longline-caught pelagics shoreward of the zone\'s outer boundary (50 CFR 665.801).',
    status: 'Seasonal',
    limitations: 'The permit is not registered to a vessel longer than 101 feet. Longline fishing is prohibited in the Northwestern Hawaiian Islands protected species zone (within 50 nautical miles of the listed islands and reefs) and in the Main Hawaiian Islands longline prohibited area, which the rule defines by coordinates (665.806). Fishing with drift gillnets is prohibited (665.810). A vessel on the high seas also needs a High Seas Fishing Compliance Act permit (665.801). Sea turtle take mitigation measures apply (665.812). The state commercial marine license or vessel license also applies to taking marine life for commercial purposes (HAR 13-74-20, 13-74-23).',
    reportingRequirements: 'The permit holder or designated agent must give NMFS notice at least 72 hours (not counting weekends and federal holidays) before leaving port on a trip in the zone around Hawaii, and say whether the trip is deep-setting or shallow-setting (50 CFR 665.803). A vessel told to carry an observer may not fish without one (665.808).',
    source: LONGLINE,
    checkedOn: CHECKED,
  },
  {
    species: 'Main Hawaiian Islands Bottomfish',
    season: 'An annual season is set. The Board must close it when needed to match a federal closed season, or when a total or individual catch limit announced by NMFS is reached. While it is closed, no one may fish for, possess or sell the species, apart from the exceptions in the rule (HAR 13-94-11, 13-94-14).',
    regulatoryBody: 'DLNR / DAR with NMFS',
    description: 'Seven bottomfish species in the main Hawaiian Islands: onaga (‘ula‘ula koa‘e), ehu (‘ula‘ula), kalekale, ‘ōpakapaka, gindai (‘ukikiki), hapu‘upu‘u and lehi (HAR 13-94-5).',
    status: 'Seasonal',
    limitations: 'Bottomfish may not be taken with any trap, trawl, bottomfish longline or net, though a scoop net may bring aboard fish already caught. A person aboard a vessel may not possess both bottomfish and a trap, trawl, longline or net other than a scoop net or Kona crab net (13-94-6). It is unlawful to take or possess bottomfish from a vessel drifting or anchoring in a bottomfish restricted fishing area (13-94-8). Each bottomfish vessel needs a bottomfish vessel identification number, renewed every year and shown on both sides in figures at least 6 inches high with the letters "BF" (13-94-9). ‘Ōpakapaka, onaga and uku under one pound may not be sold or offered for sale or taken with a spear (13-95-13, -14, -15).',
    source: BOTTOMFISH,
    checkedOn: CHECKED,
  },
  {
    species: '‘Ahi (Yellowfin and Bigeye Tuna)',
    season: 'The state rules read set no calendar season.',
    regulatoryBody: 'DLNR / DAR with NMFS',
    description: 'Yellowfin and bigeye tuna are both "‘ahi" under the state rule (HAR 13-95-1). The state rule sets a minimum weight; the federal longline rules cover the longline fishery.',
    status: 'Seasonal',
    limitations: 'It is unlawful to possess with the intent to sell, or offer for sale, any ‘ahi under three pounds, or to take with a spear or possess any speared ‘ahi under three pounds (HAR 13-95-17). Anyone taking marine life for commercial purposes needs a commercial marine license, or the vessel needs a commercial marine vessel license (13-74-20, 13-74-23).',
    reportingRequirements: 'Every commercial marine licensee must furnish a monthly catch report to the department (HAR 13-74-1).',
    source: MARINE,
    checkedOn: CHECKED,
  },
  {
    species: 'Akule (Bigeye Scad)',
    season: 'No closed season for adult akule. From July through October, no one may take akule shorter than 8-1/2 inches with a net (HAR 13-95-19).',
    gearType: 'Surround Net, Lay Net, Bag Net',
    regulatoryBody: 'DLNR / DAR',
    description: 'Akule net fisheries, which need a commercial marine license for bag nets and for nets under 2-3/4 inches stretched mesh (HAR 13-75-12.2).',
    status: 'Seasonal',
    limitations: 'Licensees may not use a lay net under 2-3/4 inches stretched mesh, a surround net under 2-1/2 inches, or a bag net under 1-1/2 inches. Akule may not be kept in a bag net in the ocean more than three days without telling the department, which can order them released to prevent waste or a public safety risk (13-75-12.2). From July through October, no one except marine seafood dealers may possess or sell more than 200 pounds a day of akule under 8-1/2 inches (13-95-19).',
    source: GEAR,
    checkedOn: CHECKED,
  },
  {
    species: '‘Ōpelu (Mackerel Scad)',
    season: 'The rules read set no closed season.',
    gearType: 'Hook-and-Line',
    regulatoryBody: 'DLNR / DAR',
    description: '‘Ōpelu are fish of the genus Decapterus (HAR 13-75-1).',
    status: 'Seasonal',
    limitations: 'Off the South Kona coast of Hawai‘i Island, between the Ki‘ilae-Keokea boundary and the Kapu‘a-Kaulanamauna boundary, it is unlawful to fish for ‘ōpelu with fish or animal bait ("chop-chop") except with hook-and-line (HAR 13-95-18).',
    source: MARINE,
    checkedOn: CHECKED,
  },
  {
    species: 'Kona Crab (Pāpa‘i Kualoa)',
    season: 'Closed May through September, so open October through April (HAR 13-95-51).',
    activeMonths: [10, 11, 12, 1, 2, 3, 4],
    gearType: 'Kona Crab Nets',
    regulatoryBody: 'DLNR / DAR',
    description: 'Kona crab, also called frog crab or spanner crab. A Kona crab net is a metal frame stretched with netting set on the bottom (HAR 13-94-2).',
    status: 'Seasonal',
    limitations: 'Minimum size is 4 inches carapace length. Crab with eggs go back at once. Spearing is unlawful. A commercial marine dealer or restaurant may sell lawfully caught Kona crab out of season only with a Kona crab and lobster closed season sales license (HAR 13-95-51, 13-74-41).',
    source: MARINE,
    checkedOn: CHECKED,
  },
  {
    species: 'Spiny Lobster (Ula) and Slipper Lobster',
    season: 'Spiny lobster (ula) may not be taken, possessed or sold from May through August (HAR 13-95-53).',
    activeMonths: [9, 10, 11, 12, 1, 2, 3, 4],
    regulatoryBody: 'DLNR / DAR',
    description: 'Spiny lobster and slipper lobster (ula pāpapa) taken from state waters.',
    status: 'Seasonal',
    limitations: 'Spiny lobster: minimum 3-1/4 inches carapace length, measured from the ridge between the two largest spines above the eyes to the rear edge of the carapace. Females, lobster with eggs, and speared lobster may not be taken or possessed, and a lobster whose carapace and tail are separated may not be possessed or sold (13-95-53). Slipper lobster: minimum 2-3/4 inches tail width across the widest part of the tail (13-95-54). Closed-season sale needs a Kona crab and lobster closed season sales license (13-74-41).',
    source: MARINE,
    checkedOn: CHECKED,
  },
  {
    species: 'He‘e (Octopus)',
    season: 'The rules read set no closed season.',
    regulatoryBody: 'DLNR / DAR',
    description: 'Octopus taken in state waters.',
    status: 'Seasonal',
    limitations: 'It is unlawful to take, possess or sell any he‘e under one pound in weight (HAR 13-95-55).',
    source: MARINE,
    checkedOn: CHECKED,
  },
  {
    species: 'Sea Cucumbers',
    season: 'An annual aquarium harvesting season is set for Oahu waters only (HAR 13-86.1-3).',
    regulatoryBody: 'DLNR / DAR',
    description: 'Sea cucumbers may not be sold or offered for sale for consumption if taken from state waters, and may not otherwise be taken for commercial purposes except for the commercial aquarium fishery (HAR 13-86.1-2).',
    status: 'Seasonal',
    limitations: 'The aquarium fishery is open only in the waters within three nautical miles of Oahu, for Holothuria hilla and Holothuria edulis only. A person with an aquarium permit and a commercial marine license may take up to 20 a day while the season is open (13-86.1-3).',
    source: CUCUMBER,
    checkedOn: CHECKED,
  },
];
