// What a deckhand needs to be legally working on a commercial fishing boat, state by state.
//
// Every entry below was checked against the state agency's own pages (or its rules and forms) and says when. Where the
// agency's pages did not make the answer clear, the entry says so plainly instead of guessing. Fee amounts are not
// listed on purpose: they change every year and several agencies publish two different numbers. Each entry links to the
// agency's fee page instead.
//
// To correct or extend an entry, open the agency page, change the entry, and update `checkedOn`. `npm test` fails if an
// entry loses its source link or its date. See CONTRIBUTING.md.

export type CrewLicenseKind =
  | 'Individual Crewmember License'
  | 'Captain or Boat License Covers Crew'
  | 'Both / Choice'
  | 'Varies - Confirm With Agency';

export interface CrewLicensingInfo {
  // true: a deckhand needs a license of their own. false: the captain's or boat's license covers them. null: the agency's
  // pages did not say clearly, so the app does not claim either.
  required: boolean | null;
  licenseName: string;
  licenseType: CrewLicenseKind;
  minAge?: string;
  coverageRules: string;
  howToApplyUrl: string; // the agency page the summary is based on
  feesUrl?: string;
  contactInfo?: string;  // only numbers printed on the agency's own pages
  checkedOn: string;     // YYYY-MM-DD
}

const CHECKED = '2026-10-28';

export const verifiedCrewLicensing: Record<string, CrewLicensingInfo> = {
  Alaska: {
    required: true,
    licenseName: 'Commercial Crew Member License',
    licenseType: 'Individual Crewmember License',
    coverageRules:
      'Anyone who takes part in commercial fishing operations needs one: handling gear, or helping with maintenance, navigation, docking or running a fishing boat, tender or transport vessel. A person who only processes fish aboard a processing vessel does not, and neither do CFEC permit holders or guests who take no part. Every crew member needs a Social Security number, including non-citizens. Buy it online from ADF&G.',
    howToApplyUrl: 'https://www.adfg.alaska.gov/index.cfm?adfg=license.crewmember',
    feesUrl: 'https://www.adfg.alaska.gov/index.cfm?adfg=residentfishing.prices',
    contactInfo: '(907) 465-2376 (licensing)',
    checkedOn: CHECKED,
  },
  Washington: {
    required: true,
    licenseName: 'Commercial Crewmember License (designated or undesignated)',
    licenseType: 'Individual Crewmember License',
    minAge: '16',
    coverageRules:
      'Each person who helps operate the vessel or take the catch needs a crewmember license, valid for the calendar year. A fishing license holder can buy undesignated crew licenses for people on their boat (each covers one crew member per trip and is not transferable); a designated license is held by the crew member and works on any eligible boat. Immediate family of a license holder are exempt. Carry photo ID.',
    howToApplyUrl: 'https://wdfw.wa.gov/licenses/commercial',
    feesUrl: 'https://wdfw.wa.gov/licenses/commercial/fees',
    checkedOn: CHECKED,
  },
  Oregon: {
    required: true,
    licenseName: 'Crew Member Fishing License (or an individual commercial license)',
    licenseType: 'Both / Choice',
    coverageRules:
      'ODFW says every crew member on a commercial fishing boat must be licensed. The boat owner can buy a crew member license for each person (issued only to a boat license holder, and transferable between people on that boat), or a crew member can hold their own individual commercial fishing license. Licenses run to December 31.',
    howToApplyUrl: 'https://www.dfw.state.or.us/fish/commercial/licenses_limited_entry.asp',
    feesUrl: 'https://www.dfw.state.or.us/fish/commercial/licenses_limited_entry.asp',
    checkedOn: CHECKED,
  },
  California: {
    required: true,
    licenseName: 'Commercial Fishing License',
    licenseType: 'Individual Crewmember License',
    minAge: '16',
    coverageRules:
      'CDFW requires a commercial fishing license of anyone 16 or older who operates or helps operate a boat or gear to take fish commercially, or who contributes materially to the work aboard. Salmon is handled differently: one licensed fisher may designate a crew member for a trip (the "John Doe" stamp). Whether a particular deckhand job is covered is for CDFW to answer, so call before you work.',
    howToApplyUrl: 'https://wildlife.ca.gov/Licensing/Commercial-Fishing',
    feesUrl: 'https://wildlife.ca.gov/Licensing/Commercial/Descriptions',
    contactInfo: '(916) 928-5822 (licensing)',
    checkedOn: CHECKED,
  },
  Hawaii: {
    required: true,
    licenseName: 'Commercial Marine License, or a Commercial Marine Vessel License covering the crew',
    licenseType: 'Both / Choice',
    coverageRules:
      'Hawaii DAR says a vessel with a Commercial Marine Vessel License (CMVL) covers every crew member aboard it; the CMVL is issued to an individual for one named boat and can\'t be transferred. Without a CMVL, each person fishing commercially needs their own Commercial Marine License, with monthly catch reports. Longline vessels have extra crew reporting.',
    howToApplyUrl: 'https://dlnr.hawaii.gov/dar/licenses-and-permits/commercial-marine-vessel-license/',
    feesUrl: 'https://dlnr.hawaii.gov/dar/licenses-and-permits/commercial-marine-license/',
    checkedOn: CHECKED,
  },
  Texas: {
    required: false,
    licenseName: 'Gulf Shrimp Boat License (boat) and Shrimp Boat Captain\'s License (captain)',
    licenseType: 'Captain or Boat License Covers Crew',
    coverageRules:
      'TPWD\'s 2026-27 commercial summary says deckhands on a licensed shrimp boat do not need a general commercial fisherman\'s license. The boat needs its license (new Gulf shrimp boat licenses have been under a moratorium since 2005, so they are renewed or transferred, not newly issued) and the captain needs a Shrimp Boat Captain\'s License. Other Texas fisheries have their own license rules, and federal permits apply in federal waters.',
    howToApplyUrl: 'https://tpwd.texas.gov/business/licenses/public/commercial/',
    feesUrl: 'https://tpwd.texas.gov/business/licenses/public/commercial/',
    checkedOn: CHECKED,
  },
  Louisiana: {
    required: null,
    licenseName: 'Commercial Fisherman License; Apprentice License',
    licenseType: 'Varies - Confirm With Agency',
    coverageRules:
      'LDWF\'s pages show a personal Commercial Fisherman License, a Vessel License tied to the owner\'s boat, and an Apprentice License for someone learning on another person\'s boat (income limits and at least two years aboard apply). We did not find a separate deckhand license, and could not confirm from the agency\'s pages whether a deckhand on a licensed boat needs a personal license. Ask LDWF\'s Commercial License Section.',
    howToApplyUrl: 'https://www.wlf.louisiana.gov/page/commercial-fishing-reptile-and-amphibian-collecting-licenses-and-permits',
    feesUrl: 'https://www.wlf.louisiana.gov/page/license-and-permit-fee-list',
    checkedOn: CHECKED,
  },
  Mississippi: {
    required: null,
    licenseName: 'Boat license and Captain\'s License (shrimp)',
    licenseType: 'Varies - Confirm With Agency',
    coverageRules:
      'MDMR licenses each shrimp boat (by size) and requires a Captain\'s License. We could not find a current MDMR page that says whether deckhands need their own license. Call the License and Registration Office in Biloxi before you work, and check Title 22 of the MDMR rules.',
    howToApplyUrl: 'https://dmr.ms.gov/licensing/',
    checkedOn: CHECKED,
  },
  Alabama: {
    required: null,
    licenseName: 'Boat-based commercial licenses (shrimp, bait, party boat)',
    licenseType: 'Varies - Confirm With Agency',
    coverageRules:
      'Alabama\'s commercial shrimp license is issued to the boat and can\'t be transferred. We could not find a page that says whether deckhands need a personal commercial license. A general saltwater fishing license is required of anyone fishing or keeping fish in Alabama saltwater, with age exemptions. Ask Marine Resources at Dauphin Island or Gulf Shores.',
    howToApplyUrl: 'https://www.outdooralabama.com/saltwater-regulations-and-enforcement/commercial-shrimping-regulations',
    checkedOn: CHECKED,
  },
  Florida: {
    required: true,
    licenseName: 'Saltwater Products License: Crew SPL, or a Vessel SPL',
    licenseType: 'Both / Choice',
    coverageRules:
      'A Crew SPL lets someone fish under another license holder\'s commercially registered vessel (the listed holder must be aboard for it to be valid). A Vessel SPL is issued to the boat and covers everyone aboard, up to the Coast Guard\'s safe-carry number. Species and gear can need endorsements on top. The boat needs a commercial vessel registration.',
    howToApplyUrl: 'https://myfwc.com/license/commercial/saltwater/',
    feesUrl: 'https://myfwc.com/license/commercial/saltwater/fees/',
    checkedOn: CHECKED,
  },
  Georgia: {
    required: true,
    licenseName: 'Commercial Fishing License, or a Trawler Crew License',
    licenseType: 'Both / Choice',
    coverageRules:
      'Each person fishing commercially in Georgia waters needs a commercial fishing license with the right endorsements, unless they are covered by a Trawler Crew License. The owner or operator of a licensed trawler can buy one that covers every crew member aboard that trawler (not transferable, kept aboard). It does not cover every species endorsement, so check the DNR table.',
    howToApplyUrl: 'https://coastalgadnr.org/CommercialFishing',
    contactInfo: '(912) 264-7237 (Coastal Resources Division)',
    checkedOn: CHECKED,
  },
  'South Carolina': {
    required: null,
    licenseName: 'Commercial Saltwater Fishing License',
    licenseType: 'Varies - Confirm With Agency',
    coverageRules:
      'A commercial saltwater fishing license is needed to fish commercially in state waters. SCDNR\'s older shellfish rules define a "striker" as an unlicensed helper working under the direct supervision of a licensed fisherman without separate commercial gear. The pages we found did not settle whether a deckhand needs their own license today, so ask the License Office.',
    howToApplyUrl: 'https://www.dnr.sc.gov/licenses/pricing.html',
    contactInfo: '(843) 953-9301 (license office)',
    checkedOn: CHECKED,
  },
  'North Carolina': {
    required: false,
    licenseName: 'Standard Commercial Fishing License (SCFL) and Commercial Fishing Vessel Registration',
    licenseType: 'Captain or Boat License Covers Crew',
    coverageRules:
      'Anyone may fish on a vessel with a Commercial Fishing Vessel Registration as long as at least one person aboard holds a Standard or Retired Commercial Fishing License. Only the license holder can sell the catch. Hand-harvested shellfish has its own exception. A crew license has been discussed by the state\'s Marine Fisheries Commission, but we found nothing showing it was adopted.',
    howToApplyUrl: 'https://www.deq.nc.gov/about/divisions/marine-fisheries/licenses-permits-and-leases/commercial-fishing-licenses/commercial-license-faqs',
    checkedOn: CHECKED,
  },
  Virginia: {
    required: null,
    licenseName: 'Commercial Fisherman Registration License; crew registration for hook-and-line',
    licenseType: 'Varies - Confirm With Agency',
    coverageRules:
      'You need a Commercial Fisherman Registration License to sell, trade or barter your catch (renewed each year by April 30). Commercial hook-and-line license holders must register their crew with VMRC each year (up to 15 names; one crew member per vessel may be left off). Harvest reports list everyone aboard. Other fisheries differ, so ask VMRC.',
    howToApplyUrl: 'https://www.mrc.virginia.gov/commercial/entering-exiting-fisheries.shtm',
    checkedOn: CHECKED,
  },
  Maryland: {
    required: null,
    licenseName: 'Tidal Fish License',
    licenseType: 'Varies - Confirm With Agency',
    coverageRules:
      'We could not confirm from DNR\'s pages whether crew need their own license. What they do show: crew on board changes a licensee\'s crab catch limits, hook-and-line vessels are capped at four people including crew, and a licensee may let another person use the vessel and license, which must then be in that person\'s possession. Call a DNR Licensing Service Center before you work.',
    howToApplyUrl: 'https://dnr.maryland.gov/fisheries/Pages/regulations/bay_regs.aspx',
    checkedOn: CHECKED,
  },
  Delaware: {
    required: null,
    licenseName: 'Commercial fishing licenses (by gear and species)',
    licenseType: 'Varies - Confirm With Agency',
    coverageRules:
      'Delaware commercial licenses expire December 31 each year and holders file monthly reports. We could not find a page that says whether assistants or crew need their own license. Delaware Code Title 7, Chapter 3000 is the place to look. Contact the Boat Registration Office.',
    howToApplyUrl: 'https://dnrec.delaware.gov/fish-wildlife/fishing/commercial/',
    contactInfo: '302-739-9916 (Boat Registration Office)',
    checkedOn: CHECKED,
  },
  'New Jersey': {
    required: null,
    licenseName: 'Commercial licenses and vessel permits (by fishery)',
    licenseType: 'Varies - Confirm With Agency',
    coverageRules:
      'We found no general statewide crew license rule. On a boat where a commercial shellfish license holder is working, everyone else harvesting clams on the vessel needs a commercial shellfish license too. Several fisheries (bluefish, surf clam and others) need federal or limited-entry permits. Read the current NJDEP commercial regulations summary for your fishery.',
    howToApplyUrl: 'https://dep.nj.gov/wp-content/uploads/njfw/2026-commercial-regulations-summary.pdf',
    checkedOn: CHECKED,
  },
  'New York': {
    required: null,
    licenseName: 'Food Fish and Food Fish Landing licenses; apprentice program',
    licenseType: 'Varies - Confirm With Agency',
    coverageRules:
      'New York licenses people, not vessels, and the Food Fishing License is limited to renewing holders and qualified new entrants. DEC\'s 2019 licensing review describes crew who cannot get a license and an apprentice program. The pages we found did not state a current helper rule. Call DEC\'s Bureau of Marine Resources.',
    howToApplyUrl: 'https://dec.ny.gov/regulatory/permits-licenses/commercial-fishing-and-aquaculture-permits',
    contactInfo: '631-444-0470 (marine permits)',
    checkedOn: CHECKED,
  },
  Connecticut: {
    required: false,
    licenseName: 'Principal or Restricted Commercial Fishing License (holder must be present)',
    licenseType: 'Captain or Boat License Covers Crew',
    coverageRules:
      'People assisting the holder of a Restricted or Principal Commercial Fishing License (and the lobster pot and whelk licenses) do not need their own license, but the holder has to be present whenever licensed fishing is done. The exception is blue crab: each person taking blue crabs commercially needs a Commercial Blue Crab Fishing License. Boats need a Commercial Fishing Vessel Permit under several licenses.',
    howToApplyUrl: 'https://portal.ct.gov/deep/fishing/general-information/fisheries-licenses-and-permits',
    contactInfo: '860-434-6043 (Marine Fisheries)',
    checkedOn: CHECKED,
  },
  'Rhode Island': {
    required: false,
    licenseName: 'Multipurpose Vessel License or fishery licenses (operator); crew work under the operator',
    licenseType: 'Captain or Boat License Covers Crew',
    minAge: '16',
    coverageRules:
      'Under RIDEM\'s licensing rules a crew member is a person 16 or older employed to help run a commercial vessel and its gear for a licensed operator. Crew may assist under the direct supervision of an operator holding the right license; in shellfish fisheries crew are limited to culling and other indirect work. The rules are restricted-access, so new licenses are hard to get.',
    howToApplyUrl: 'https://rules.sos.ri.gov/Regulations/part/250-90-00-2',
    checkedOn: CHECKED,
  },
  Massachusetts: {
    required: false,
    licenseName: 'Commercial Boat Permit (covers crew) or Individual Permit (holder only)',
    licenseType: 'Captain or Boat License Covers Crew',
    coverageRules:
      'A DMF Boat Permit covers everyone aboard the vessel, by size class. An Individual Permit covers only the holder. Limited-entry permits require the named owner to be aboard on trips. Anyone landing and selling regulated species needs a DMF permit and may sell only to permitted dealers.',
    howToApplyUrl: 'https://www.mass.gov/info-details/commercial-fishing-permits',
    contactInfo: '(617) 626-1520 (DMF)',
    checkedOn: CHECKED,
  },
  'New Hampshire': {
    required: false,
    licenseName: 'Commercial Saltwater License (includes helpers)',
    licenseType: 'Captain or Boat License Covers Crew',
    coverageRules:
      'The commercial saltwater license is for the boat operator and covers helpers. It does not cover lobsters and crabs, and helpers may not take sea urchins or scallops by diving. Nonresidents need reciprocal licensing from their own state. Recreational saltwater licenses are separate.',
    howToApplyUrl: 'https://www.wildlife.nh.gov/saltwater-fisheries-new-hampshire/marine-licenses-and-permits',
    contactInfo: '(603) 271-3421 (Fish and Game)',
    checkedOn: CHECKED,
  },
  Maine: {
    required: null,
    licenseName: 'Lobster and crab licenses (Class I, II, III, student); commercial fishing license',
    licenseType: 'Varies - Confirm With Agency',
    coverageRules:
      'It depends on the license. Anyone helping a Class I lobster license holder must be licensed. A Class II holder may have one unlicensed crew member and a Class III holder four, working under direct supervision. Student lobster licenses are for people aged 8 to under 23 in the apprentice program. For other fisheries, the commercial fishing license can cover crew aboard the licensee\'s boat if it provides for them. Check your license type with DMR.',
    howToApplyUrl: 'https://legislature.maine.gov/statutes/12/title12sec6421.html',
    checkedOn: CHECKED,
  },
};
