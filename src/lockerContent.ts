// The Locker: what a first-time deckhand should know before stepping aboard.
//
// Every item names the page it came from, and was read from that page on the date in `checkedOn`. The first draft was
// gathered by a research assistant under a "read the page, or leave it out" rule; the riskiest figures (fatality
// numbers, cold-water facts, the Alaska labor rules, the Fishermen's Fund deadlines, the exam decal rule) were then
// re-read against their pages before publishing, and the dockside-exam item was reworded to say who it covers.
// Fees are never listed. See CONTRIBUTING.md before adding or changing an item: a point with no source does not go in.

export interface LockerSource { label: string; url: string }
export interface LockerItem { heading: string; body: string; source: LockerSource }
export interface LockerModule { id: string; title: string; summary: string; items: LockerItem[] }
export interface LockerTerm { term: string; meaning: string; source: LockerSource }
export interface LockerResource { name: string; what: string; url: string; phone: string | null }
export interface LockerContent {
  checkedOn: string;
  modules: LockerModule[];
  glossary: LockerTerm[];
  resources: LockerResource[];
  gaps: string[]; // what the guide does not cover yet, and why
}

export const lockerContent: LockerContent = {
  "checkedOn": "2026-10-28",
  "modules": [
    {
      "id": "is-this-for-me",
      "title": "Is this for me?",
      "summary": "Commercial fishing is hard, cold, tiring work, and it is one of the most dangerous jobs in the country. People do it every year, and there are real ways to learn it safely.",
      "items": [
        {
          "heading": "It is hard and dangerous work",
          "body": "NIOSH is the U.S. agency that studies job safety. It says commercial fishing is one of the most hazardous jobs in the United States. The work means heavy weather, long hours, hard physical labor, and dangerous machinery. NIOSH says the greatest dangers are boats in trouble, falls overboard, and working with machinery on deck.",
          "source": {
            "label": "NIOSH (CDC): Commercial Fishing Safety",
            "url": "https://www.cdc.gov/niosh/fishing/about/index.html"
          }
        },
        {
          "heading": "The national number",
          "body": "NIOSH says the commercial fishing death rate in 2019 was over 40 times higher than the national average. It took that figure from the Bureau of Labor Statistics. This is a rate, which means it compares deaths to the number of workers.",
          "source": {
            "label": "NIOSH (CDC): Commercial Fishing Safety",
            "url": "https://www.cdc.gov/niosh/fishing/about/index.html"
          }
        },
        {
          "heading": "What happened in Alaska, 2000 to 2019",
          "body": "NIOSH counted 236 fishing industry deaths in Alaska from 2000 to 2019. Boats in trouble (sinkings and capsizings) caused 44% of them. Falls overboard caused 29%. Drowning was the cause of death in 76%.",
          "source": {
            "label": "NIOSH (CDC): Commercial Fishing Safety in Alaska",
            "url": "https://www.cdc.gov/niosh/topics/fishing/alaskaregion.html"
          }
        },
        {
          "heading": "It has gotten safer",
          "body": "NIOSH reports that Alaska fishing deaths from injury have dropped by 70% since 1990. It says deaths in the Bering Sea crab fleet fell from about 8 a year to less than 1 a year after 1999. NIOSH credits the Coast Guard's dockside stability checks of crab pot loads, which began that year, along with a switch to a quota system in 2005.",
          "source": {
            "label": "NIOSH (CDC): Commercial Fishing Safety in Alaska",
            "url": "https://www.cdc.gov/niosh/topics/fishing/alaskaregion.html"
          }
        },
        {
          "heading": "Some seasons have had no deaths",
          "body": "AMSEA is the Alaska Marine Safety Education Association. It says 2015 and 2022 were Alaska commercial fishing seasons with no deaths, and it cites the Coast Guard's District 17 office for those two years. AMSEA credits hard work, training, and new technology. That does not mean the work is safe by default. It means safety steps work. AMSEA does not link the Coast Guard's report itself.",
          "source": {
            "label": "AMSEA: Alaska's Second Fatality-Free Commercial Fishing Season",
            "url": "https://www.amsea.org/post/alaska-s-second-fatality-free-commercial-fishing-season"
          }
        },
        {
          "heading": "Long hours, rough weather, close quarters",
          "body": "Alaska Sea Grant says long hours, rough weather, and the demands of working in close quarters make the job challenging. Sea Grant is a university and NOAA program that works with fishing communities. Its beginner workshops include safety training and the skills new crew need to do well.",
          "source": {
            "label": "Alaska Sea Grant: Crewmember training program kickstarts fishing careers (Sept. 18, 2025)",
            "url": "https://alaskaseagrant.org/2025/09/crewmember-training-kickstarts-fishing-careers/"
          }
        },
        {
          "heading": "Wear and tear on the body",
          "body": "A 2018 study looked at salmon gillnet fishermen in Cordova, Alaska. Of the 25 who had a physical exam, about 80% had hearing loss, compared with a 15% norm for Americans. About 40% had shoulder (rotator cuff) problems, compared with a norm of 8 to 14%. This was a small study of one town, so use it as a warning sign, not a rule.",
          "source": {
            "label": "Alaska Sea Grant: Study: Alaska fishermen suffer high rate of health problems (June 14, 2018)",
            "url": "https://alaskaseagrant.org/2018/06/study-alaska-fishermen-suffer-high-rate-of-health-problems/"
          }
        },
        {
          "heading": "Ice on the boat",
          "body": "In cold seas, spray can freeze on a boat. The National Weather Service issues a Heavy Freezing Spray Warning when ice builds up on a vessel at 2 cm an hour or more, or 0.7 cm an hour in the Alaska region. It says cold water, wind, cold air, and the boat's movement all play a part.",
          "source": {
            "label": "National Weather Service: Glossary, Heavy Freezing Spray Warning",
            "url": "https://forecast.weather.gov/glossary.php?word=heavy+freezing+spray+warning"
          }
        }
      ]
    },
    {
      "id": "safety-first",
      "title": "Safety first",
      "summary": "Most deaths at sea come from a few causes: boats in trouble, falls overboard, and deck machinery. A few habits and some training cut those risks.",
      "items": [
        {
          "heading": "Wear a life jacket on deck",
          "body": "NIOSH says none of the fishermen who died after falling overboard were wearing a working life jacket (called a PFD, for personal flotation device). It says to wear a PFD on deck. About 57% of falls overboard were not seen by anyone, often because the person was working alone on deck. NIOSH also lists a man-overboard alarm and monthly man-overboard drills.",
          "source": {
            "label": "NIOSH (CDC): Falls Overboard",
            "url": "https://www.cdc.gov/niosh/fishing/falls-overboard/index.html"
          }
        },
        {
          "heading": "Learn your immersion suit",
          "body": "An immersion suit is also called a survival suit. AMSEA says Coast Guard approved suits have at least 22 pounds of buoyancy. Fit matters: if the wrist seals are loose, water gets in. To put one on, sit down, work your legs in first, and put your stronger arm in last. AMSEA says to wait until you are in the water to inflate the flotation, and to practice during monthly drills.",
          "source": {
            "label": "AMSEA: PFDs and Immersion Suits",
            "url": "https://www.amsea.org/pfds-and-immersion-suits"
          }
        },
        {
          "heading": "When a boat gets in trouble",
          "body": "In 2000 to 2019, flooding and an unstable boat were the most common starting events in vessel disasters, and bad weather played a part in 54% of cases (NIOSH). In a NIOSH study of Alaska sinkings, people in the water more than 30 minutes were 6 times more likely to survive if they wore an immersion suit. They were 12 times more likely to survive if they got into a life raft. NIOSH advises monthly drills, keeping doors and hatches closed underway, and a marine safety class at least every five years.",
          "source": {
            "label": "NIOSH (CDC): Vessel Disasters",
            "url": "https://www.cdc.gov/niosh/fishing/vessel-disasters/index.html"
          }
        },
        {
          "heading": "Cold water is dangerous fast",
          "body": "The National Weather Service says the first danger in cold water is cold shock. It causes gasping and fast breathing in the first 2 to 3 minutes or more. It can happen in water as warm as 77 degrees F. Hypothermia starts when your core body temperature drops to 95 degrees F. The NWS says to get out of the water as soon as it is safe.",
          "source": {
            "label": "National Weather Service: Cold Water Hazards and Safety",
            "url": "https://www.weather.gov/safety/coldwater"
          }
        },
        {
          "heading": "If someone goes overboard",
          "body": "AMSEA says to throw something in to mark the spot, post a lookout whose only job is to keep the person in sight, and turn the boat so the stern swings away from the person. If you are the one in the water, AMSEA says to keep your clothes on, stay as still as you can, and hold on to anything that floats. It also says to take the HELP position (Heat Escape Lessening Posture) to improve your chances in calm seas.",
          "source": {
            "label": "AMSEA: Man Overboard Recovery and Prevention",
            "url": "https://www.amsea.org/mob-recovery-and-prevention"
          }
        },
        {
          "heading": "Deck machinery and lines",
          "body": "AMSEA says to be very careful with hands, feet, and clothing around winches, and to stay out of the line of pull of cables and lines. Do not slide your hands along cables, because broken wires can tear away gloves and flesh. Keep your feet clear when a net is going overboard. AMSEA also says to keep a sharp knife handy to cut web or line in an emergency.",
          "source": {
            "label": "AMSEA: Handling Fishing Gear",
            "url": "https://www.amsea.org/handling-fishing-gear"
          }
        },
        {
          "heading": "What the rules say about drills and your first day",
          "body": "Under 46 CFR 28.270, the captain must make sure drills and instruction happen for everyone on board at least once a month. The topics include abandoning the vessel, fighting fire, recovering someone from the water, and putting on immersion suits. A person who has not had the instruction or drills must get a safety orientation before the boat is operated. These drill rules are in a part of the regulation that applies to documented boats that work beyond the Boundary Lines, carry more than 16 people, or are tenders in the Aleutian trade, so ask which rules cover your boat.",
          "source": {
            "label": "eCFR: 46 CFR Part 28, Requirements for Commercial Fishing Industry Vessels",
            "url": "https://www.ecfr.gov/current/title-46/chapter-I/subchapter-C/part-28"
          }
        },
        {
          "heading": "Abandon ship basics",
          "body": "AMSEA says to abandon ship only when you are sure you must. Call MAYDAY three times on VHF channel 16, and repeat until someone answers. Keep the EPIRB (a beacon that sends a distress signal) secured to the raft or in your secure possession. Zip the immersion suit fully, secure the face flap, and do not inflate it or the raft on deck.",
          "source": {
            "label": "AMSEA: Abandon Ship",
            "url": "https://www.amsea.org/abandon-ship"
          }
        }
      ]
    },
    {
      "id": "getting-a-job",
      "title": "Getting a job",
      "summary": "There is no single door into the work. What the official sources describe is beginner training that puts you in front of captains, and a short list of questions to ask before you say yes.",
      "items": [
        {
          "heading": "Start with a beginner workshop",
          "body": "Alaska Sea Grant runs AK On-Board, a three-day workshop for new crew. You practice skills like knot tying and basic navigation. A full day is the 10-hour Drill Conductor course. New crew also meet business owners on tours and in discussions. Sea Grant says the program is designed for beginning crew because that is where most successful owners started.",
          "source": {
            "label": "Alaska Sea Grant: Crewmember training program kickstarts fishing careers (Sept. 18, 2025)",
            "url": "https://alaskaseagrant.org/2025/09/crewmember-training-kickstarts-fishing-careers/"
          }
        },
        {
          "heading": "Apprenticeships can lead to a captain",
          "body": "In October 2023, Alaska Sea Grant said a new project would train and support new Alaska fishermen. It said apprenticeships would build working relationships between new crew and experienced captains. Check with Sea Grant for what is offered now.",
          "source": {
            "label": "Alaska Sea Grant: National Sea Grant awards funding for training new Alaska fishermen (Oct. 23, 2023)",
            "url": "https://alaskaseagrant.org/2023/10/sea-grant-funding-for-training-new-alaska-fishermen/"
          }
        },
        {
          "heading": "What a crew class teaches",
          "body": "A Bristol Bay salmon gillnet crew course lists eight subjects: knots and lines, net mending, catch bag repair, fish handling and quality, removing fish from nets, boat handling, workplace professionalism, and marine safety. Local fishing captains helped build and teach the classes. The article does not say how graduates find jobs.",
          "source": {
            "label": "Alaska Sea Grant: New training program for aspiring fishing crew in Western Alaska (Apr. 30, 2020)",
            "url": "https://alaskaseagrant.org/2020/04/new-training-program-for-aspiring-fishing-crew-in-western-alaska/"
          }
        },
        {
          "heading": "Ask for a written agreement",
          "body": "Federal law says the owner or captain of a fishing boat of 20 gross tons or more, on a trip from a U.S. port, must make a written fishing agreement with each crew member before the trip. The agreement must say how long it lasts and the pay or share terms, and may include other agreed terms. If your boat is smaller, ask your state labor department what applies.",
          "source": {
            "label": "46 U.S. Code 10601, Fishing agreements (Cornell Legal Information Institute copy of federal law)",
            "url": "https://www.law.cornell.edu/uscode/text/46/10601"
          }
        },
        {
          "heading": "Ask what comes out of your share",
          "body": "Alaska's Labor Department says money can be taken from a deckhand's pay for food, gas, or company store charges if the deckhand agreed, and it prefers that this be in writing. It says travel costs to the fishing grounds may be taken out of the crew share. It also says a skipper can change the crew share only if the contract allows it. These are general answers, so ask about your own case.",
          "source": {
            "label": "Alaska Dept. of Labor: Wage and Hour Facts, Alaska Fishing Industry Workers (rev. Aug. 2025)",
            "url": "https://labor.alaska.gov/lss/forms/fish_faq.pdf"
          }
        },
        {
          "heading": "Ask about the safety exam and drills",
          "body": "AMSEA says boats are required to have a Coast Guard dockside exam decal, which expires every two years. It says the exams are free and have to be renewed at least every five years, and that Alaska captains have to be certified drill conductors who run monthly drills with the crew. Federal law ties the exam and training rules to boats that work beyond 3 nautical miles and some other kinds of boats, so ask the captain whether this boat is covered, whether it has a current decal, and when the last drill was.",
          "source": {
            "label": "AMSEA: Alaska's Second Fatality-Free Commercial Fishing Season",
            "url": "https://www.amsea.org/post/alaska-s-second-fatality-free-commercial-fishing-season"
          }
        },
        {
          "heading": "Look the boat up",
          "body": "The Coast Guard's PSIX Vessel Search lets you look up vessel records. You can search by vessel name, vessel number, hull identification number, or call sign. You can also filter by flag, type of service, and build year. Ask the captain for the boat's name and number.",
          "source": {
            "label": "U.S. Coast Guard: PSIX Vessel Search",
            "url": "https://cgmix.uscg.mil/psix/psixsearch.aspx"
          }
        },
        {
          "heading": "Ask what happens if you get hurt",
          "body": "The Alaska Labor Department says commercial fishermen are exempt from the state workers' compensation law. Its Fishermen's Fund is not workers' compensation. It helps with care for injured licensed commercial fishermen, and crew must hold a valid license before the injury. Treatment must start within 120 days, and you must apply within one year after first treatment.",
          "source": {
            "label": "Alaska Dept. of Labor: Fishermen's Fund",
            "url": "https://labor.alaska.gov/wc/ffund.htm"
          }
        }
      ]
    },
    {
      "id": "licenses-and-paperwork",
      "title": "Licenses and paperwork",
      "summary": "Each state sets its own crew license rules. Check the agency before your first trip. Fees change, so they are not listed here.",
      "items": [
        {
          "heading": "Alaska: who needs a crew license",
          "body": "Alaska Fish and Game says you need a crew member license if you take part directly or indirectly in commercial fishing. That includes handling fishing gear or helping with boat maintenance, navigation, or docking. You do not need one if you hold a Commercial Fisheries Entry Commission permit, only process fish aboard a processing vessel, or are a guest who does not take part. You buy it through the department's online store.",
          "source": {
            "label": "Alaska Dept. of Fish and Game: Crewmember License Information",
            "url": "https://www.adfg.alaska.gov/index.cfm?adfg=license.crewmember"
          }
        },
        {
          "heading": "Alaska: you need a Social Security number",
          "body": "Alaska Fish and Game says all commercial crew members must have Social Security numbers, including people who are not U.S. citizens. The page gives the Social Security Administration number as 1-800-772-1213. It says immigration questions should go to 1-800-375-5283. The page does not say who may legally work in the U.S., so ask the immigration number.",
          "source": {
            "label": "Alaska Dept. of Fish and Game: Crewmember License Information",
            "url": "https://www.adfg.alaska.gov/index.cfm?adfg=license.crewmember"
          }
        },
        {
          "heading": "Washington: crewmember license",
          "body": "A 2026 Washington Fish and Wildlife rule book says a person age 16 or older who works on board a vessel in a state-regulated commercial fishery must have a crewmember license. This applies to each person who helps run the vessel or take part in harvest. Harvest includes tending, deploying, retrieving, or baiting gear, and placing fish or shellfish in holds. The license is bought in your own name and cannot be passed to someone else. The book lists 360-902-2464 for more information. Rules for other fisheries may differ.",
          "source": {
            "label": "Washington Dept. of Fish and Wildlife: 2026 Puget Sound Commercial Salmon Regulations (crewmember licenses)",
            "url": "https://wdfw.wa.gov/sites/default/files/2026-07/2026-comm-final-web-1.pdf"
          }
        },
        {
          "heading": "Oregon: every crew member needs a license",
          "body": "Oregon Fish and Wildlife says every member of the crew on a commercial fishing boat must be licensed. Each person who runs or helps run commercial fishing gear or a fishing boat needs a commercial fishing license or a crewmember license. The page lists the licensing phone as (503) 947-6101.",
          "source": {
            "label": "Oregon Dept. of Fish and Wildlife: Commercial Fishing Licenses",
            "url": "https://www.dfw.state.or.us/fish/commercial/licenses_limited_entry.asp"
          }
        },
        {
          "heading": "California: call first",
          "body": "California Fish and Wildlife says you cannot buy a commercial fishing license or register a commercial fishing vessel for the first time without first contacting the department to set up an account. It lists LRBCOMM@wildlife.ca.gov and (916) 928-5822. The page does not say who counts as crew, so ask the department.",
          "source": {
            "label": "California Dept. of Fish and Wildlife: Commercial Fishing Licenses",
            "url": "https://wildlife.ca.gov/Licensing/Commercial-Fishing"
          }
        },
        {
          "heading": "The captain's papers are not yours",
          "body": "Federal law says the person in charge of certain fishing boats must pass an approved training program and hold a certificate. The boats are those that work beyond 3 nautical miles, carry more than 16 people, or are Aleutian-trade tenders. The training covers seamanship, stability, navigation, firefighting, damage control, personal survival, emergency medical care, drills, and weather. The certificate needs refresher training at least every five years. This is the captain's training, not a license for you.",
          "source": {
            "label": "46 U.S. Code 4502 (Cornell Legal Information Institute copy of federal law)",
            "url": "https://www.law.cornell.edu/uscode/text/46/4502"
          }
        },
        {
          "heading": "Tell the captain within 7 days if you are hurt or sick",
          "body": "Federal law says a crew member on a fishing vessel must tell the captain or other agent of the employer about any illness, disability, or injury from service on the vessel no later than seven days after it arose. The law also tells the Coast Guard to require boats to post a notice that describes this duty. Ask a maritime lawyer or the Coast Guard how it applies to you.",
          "source": {
            "label": "46 U.S. Code 10603, Seaman's duty to notify employer of illness or injury (Cornell Legal Information Institute copy of federal law)",
            "url": "https://www.law.cornell.edu/uscode/text/46/10603"
          }
        }
      ]
    },
    {
      "id": "pay-and-crew-shares",
      "title": "Pay and how crew shares work",
      "summary": "Many deckhands are paid a share of the catch instead of an hourly wage. That changes which wage laws apply. Get the deal in writing.",
      "items": [
        {
          "heading": "Partner, not employee",
          "body": "Alaska's Labor Department says that in many cases deckhands are \"joint partners\" in the fishing venture and are not employees. Its fishing-industry guide says its answers are general and may not apply to every worker. For your own case, call the department's Wage and Hour office at (907) 269-4900.",
          "source": {
            "label": "Alaska Dept. of Labor: Wage and Hour Facts, Alaska Fishing Industry Workers (rev. Aug. 2025)",
            "url": "https://labor.alaska.gov/lss/forms/fish_faq.pdf"
          }
        },
        {
          "heading": "Federal wage law and fishing",
          "body": "The Fair Labor Standards Act has a rule (section 13(a)(5)) that exempts people employed in catching fish and other aquatic life from both minimum wage and overtime. The U.S. Labor Department's rules say this covers a fishing crew when one crew does the fishing and runs the boat, and crew who load or unload the catch. Ask the U.S. Wage and Hour Division about your own case.",
          "source": {
            "label": "eCFR: 29 CFR Part 784, Fair Labor Standards Act and fishing",
            "url": "https://www.ecfr.gov/current/title-29/subtitle-B/chapter-V/subchapter-B/part-784"
          }
        },
        {
          "heading": "Alaska wage law and deckhands",
          "body": "Alaska's wage and hour law does not apply to people employed in catching fish (AS 23.10.055). The Labor Department says deckhands do not have to be paid minimum wage or overtime for fishing work. Employees of shore-based fish processors do get minimum wage and overtime. Alaska says its laws apply only to work within the 3-mile limit.",
          "source": {
            "label": "Alaska Dept. of Labor: Wage and Hour Facts, Alaska Fishing Industry Workers (rev. Aug. 2025)",
            "url": "https://labor.alaska.gov/lss/forms/fish_faq.pdf"
          }
        },
        {
          "heading": "Contract wording matters",
          "body": "Alaska's Labor Department says both state and federal law require a written contract between deckhands and the company or skipper before they go out to fish. It says whether crew get a share of later price changes, or of boat owner costs paid by the processor, depends on the contract's wording. It also says the skipper can change the crew share only if the contract allows it.",
          "source": {
            "label": "Alaska Dept. of Labor: Wage and Hour Facts, Alaska Fishing Industry Workers (rev. Aug. 2025)",
            "url": "https://labor.alaska.gov/lss/forms/fish_faq.pdf"
          }
        },
        {
          "heading": "Travel and deductions",
          "body": "Alaska's Labor Department says travel costs an employer pays to get a deckhand to the fishing grounds may be taken out of the crew share. It says who pays for travel depends on the facts and gives several examples. For fish processor employees, it says charges to the company store may be deducted, even below minimum wage, if the employee approves in writing. Ask about these costs before the trip, not after.",
          "source": {
            "label": "Alaska Dept. of Labor: Wage and Hour Facts, Alaska Fishing Industry Workers (rev. Aug. 2025)",
            "url": "https://labor.alaska.gov/lss/forms/fish_faq.pdf"
          }
        },
        {
          "heading": "If you are not paid your share",
          "body": "Alaska's Wage and Hour office says it will take a wage claim for the amount due under the contract. You must give it a copy of the crew contract and your figures for the value of the fish and the costs. It says it gives limited help when there is no written contract, cannot take a claim over $20,000, and does not file liens on boats. For larger claims or a lien, it points you to an attorney or the nearest U.S. Marshal's office.",
          "source": {
            "label": "Alaska Dept. of Labor: Wage and Hour Facts, Alaska Fishing Industry Workers (rev. Aug. 2025)",
            "url": "https://labor.alaska.gov/lss/forms/fish_faq.pdf"
          }
        },
        {
          "heading": "The settlement and your right to an accounting",
          "body": "Federal law says that when fish caught under a fishing agreement are delivered to the vessel owner for processing and sold, the vessel is liable for the crew's wages and shares. A suit must be brought within six months after the sale. The owner must produce an accounting of the sale and the division of proceeds, and may subtract general supplies for the trip. A maritime lawyer can tell you how this applies to you.",
          "source": {
            "label": "46 U.S. Code 10602, Recovery of wages and shares of fish (Cornell Legal Information Institute copy of federal law)",
            "url": "https://www.law.cornell.edu/uscode/text/46/10602"
          }
        },
        {
          "heading": "Taxes on a crew share",
          "body": "The IRS says crew on a fishing boat are subject to self-employment tax if several things are all true. You are paid only a share of the catch or its sale (with narrow exceptions), your share depends on the size of the catch, and the boat's operating crew normally has fewer than 10 people. The IRS also lists payments to certain crew members by owners or operators of fishing boats among the payments a business reports on Form 1099-MISC. Ask the IRS or a tax professional about your case.",
          "source": {
            "label": "IRS: Publication 334 (2025), Tax Guide for Small Business",
            "url": "https://www.irs.gov/publications/p334"
          }
        }
      ]
    },
    {
      "id": "what-to-bring",
      "title": "What to bring",
      "summary": "No official source gives a full packing list, so this lists only what AMSEA, the Coast Guard rules, the CDC, and the state agencies actually say. Ask your captain what the boat supplies.",
      "items": [
        {
          "heading": "Boots that grip",
          "body": "AMSEA says to wear a life jacket (PFD) and nonskid boots while working on deck. The deck is wet and moving, so grip matters.",
          "source": {
            "label": "AMSEA: Handling Fishing Gear",
            "url": "https://www.amsea.org/handling-fishing-gear"
          }
        },
        {
          "heading": "Bright rain gear and a life jacket with a whistle",
          "body": "AMSEA recommends bright-colored rain gear or a PFD so you can be seen, and reflective tape on your PFD, rain gear, and hard hat. It says to wear a PFD with a whistle or other signaling device whenever you are on deck.",
          "source": {
            "label": "AMSEA: Man Overboard Recovery and Prevention",
            "url": "https://www.amsea.org/mob-recovery-and-prevention"
          }
        },
        {
          "heading": "Warm layers",
          "body": "AMSEA suggests wearing layers of wool or polypropylene clothing to stay warmer.",
          "source": {
            "label": "AMSEA: Man Overboard Recovery and Prevention",
            "url": "https://www.amsea.org/mob-recovery-and-prevention"
          }
        },
        {
          "heading": "Gloves, a hard hat, and clothes that do not snag",
          "body": "AMSEA says many hand injuries could be prevented by wearing gloves and watching where your body is. It says to wear a hard hat or safety helmet on deck. It also warns that gillnets snag easily, so avoid exposed buttons, buckles, and boot tabs.",
          "source": {
            "label": "AMSEA: Handling Fishing Gear",
            "url": "https://www.amsea.org/handling-fishing-gear"
          }
        },
        {
          "heading": "Look at the boat's suits and life jackets",
          "body": "Federal rules say a boat must carry an immersion suit, exposure suit, or wearable life jacket of the proper size for each person on board. Which one depends on where the boat fishes and its type. The gear must be stowed where each person can reach it quickly from their work area and their bunk. Ask to see yours and try it on.",
          "source": {
            "label": "eCFR: 46 CFR Part 28, Requirements for Commercial Fishing Industry Vessels",
            "url": "https://www.ecfr.gov/current/title-46/chapter-I/subchapter-C/part-28"
          }
        },
        {
          "heading": "Seasickness medicine",
          "body": "The CDC says medicine for motion sickness works best when taken before you are exposed, not after symptoms start. Ask a doctor or pharmacist what is right for you.",
          "source": {
            "label": "CDC Yellow Book: Motion Sickness",
            "url": "https://www.cdc.gov/yellow-book/hcp/travel-air-sea/motion-sickness.html"
          }
        },
        {
          "heading": "Your license and Social Security number",
          "body": "Alaska says commercial crew must have a crew member license and a Social Security number. Sort out both before you travel. See the Licenses and paperwork section for other states.",
          "source": {
            "label": "Alaska Dept. of Fish and Game: Crewmember License Information",
            "url": "https://www.adfg.alaska.gov/index.cfm?adfg=license.crewmember"
          }
        },
        {
          "heading": "Ask who pays for protective gear",
          "body": "Alaska's Labor Department says an employer may not take the cost of protective clothing out of minimum wage or overtime pay. It says that if federal, state, or local safety or health rules require the clothing, the employer must provide it at no cost. The page says this for workers who are owed minimum wage. Deckhands are often treated differently, so ask before you buy or sign.",
          "source": {
            "label": "Alaska Dept. of Labor: Wage and Hour Facts, Alaska Fishing Industry Workers (rev. Aug. 2025)",
            "url": "https://labor.alaska.gov/lss/forms/fish_faq.pdf"
          }
        }
      ]
    },
    {
      "id": "life-aboard",
      "title": "Life aboard",
      "summary": "Tired, cold, and crowded is normal on a working boat. What helps is sleep, honest talk about stress, and knowing who to call.",
      "items": [
        {
          "heading": "Sleep is short during the season",
          "body": "In the Cordova, Alaska study, salmon fishermen worked longer hours and had less sleep during the fishing season than in the off-season. The researchers said less sleep, together with poor quality sleep, may make fatigue worse during the season. NIOSH saw a need to study these long-term health risks.",
          "source": {
            "label": "Alaska Sea Grant: Study: Alaska fishermen suffer high rate of health problems (June 14, 2018)",
            "url": "https://alaskaseagrant.org/2018/06/study-alaska-fishermen-suffer-high-rate-of-health-problems/"
          }
        },
        {
          "heading": "Seasickness",
          "body": "The CDC says being short on sleep can make motion sickness worse. It says to avoid alcohol and nicotine because they increase it. It lists looking at the horizon as helpful, and says to avoid places with the most motion, such as the bow of a ship.",
          "source": {
            "label": "CDC Yellow Book: Motion Sickness",
            "url": "https://www.cdc.gov/yellow-book/hcp/travel-air-sea/motion-sickness.html"
          }
        },
        {
          "heading": "Stress and isolation are real",
          "body": "AMSEA says commercial fishermen often have long hours, social isolation, and hard manual labor. It says this puts them at higher risk of abusing alcohol or prescription painkillers, or becoming addicted to opioids. It also says fishermen who went through stress or trauma were historically expected to handle it alone.",
          "source": {
            "label": "AMSEA: Fishermen's Mental Health and Wellness",
            "url": "https://www.amsea.org/fishermen-mental-health-and-wellness"
          }
        },
        {
          "heading": "988 for a crisis",
          "body": "The 988 Suicide and Crisis Lifeline says you can call 988, text 988, or chat at chat.988lifeline.org. It describes the service as a free, confidential hotline that is open 24 hours a day, 7 days a week.",
          "source": {
            "label": "988 Suicide and Crisis Lifeline: Get Help",
            "url": "https://988lifeline.org/get-help/"
          }
        },
        {
          "heading": "Other lines AMSEA lists",
          "body": "AMSEA's mental health page lists the Disaster Distress Helpline (call or text 1-800-985-5990), Alaska's 2-1-1 resource line, and a 24/7 confidential counselor line for Southeast Alaska at 877-294-0074. SAMHSA, the federal agency that runs the Disaster Distress Helpline, describes it as free, 24/7, for distress after natural or human-caused disasters. AMSEA's page also links to a Coast Guard contact page for emergencies at sea (VHF channel 16).",
          "source": {
            "label": "AMSEA: Fishermen's Mental Health and Wellness",
            "url": "https://www.amsea.org/fishermen-mental-health-and-wellness"
          }
        },
        {
          "heading": "Alcohol and drugs",
          "body": "Coast Guard rules treat a crew member on a work boat as operating the vessel. For a boat that is not a pleasure boat, a person is under the influence when alcohol is .04 percent or more of the blood by weight, or when the effects of any intoxicant are apparent. A boat may also have its own rules, so ask about the policy before you sign on.",
          "source": {
            "label": "eCFR: 33 CFR Part 95, Operating a vessel while intoxicated",
            "url": "https://www.ecfr.gov/current/title-33/chapter-I/subchapter-A/part-95"
          }
        },
        {
          "heading": "Food on the boat",
          "body": "Federal law sets a meal rule for one group: catcher-processor or fish processing vessels with more than 25 crew. They must serve three meals a day of at least 3,100 calories in all. This law sets no such rule for other boats, so ask your captain what food is provided and who pays for it.",
          "source": {
            "label": "46 U.S. Code 10601, Fishing agreements (Cornell Legal Information Institute copy of federal law)",
            "url": "https://www.law.cornell.edu/uscode/text/46/10601"
          }
        }
      ]
    },
    {
      "id": "the-fisheries",
      "title": "The fisheries a first-timer will see",
      "summary": "Different fish need different gear, and the work on deck changes with the gear. These are official descriptions of the main kinds. They describe the work, not the money.",
      "items": [
        {
          "heading": "Salmon: three kinds of boats",
          "body": "Alaska Fish and Game says there are three types of commercial salmon boats: purse seiners, gillnetters, and trollers. Five Pacific salmon species have directed fisheries in Alaska: sockeye (red), pink, chum (dog), Chinook (king), and coho (silver).",
          "source": {
            "label": "Alaska Dept. of Fish and Game: Commercial Salmon Fisheries",
            "url": "https://www.adfg.alaska.gov/index.cfm?adfg=commercialbyfisherysalmon.main"
          }
        },
        {
          "heading": "Purse seining",
          "body": "NOAA says a purse seine is a large wall of netting set around a school of fish. It has floats along the top and a lead line threaded through rings on the bottom. A skiff circles the school with the net. Then the lead line is pulled in to close the bottom, like a purse, so the fish cannot swim down and out. The catch is taken by hauling the net aboard or bringing it alongside.",
          "source": {
            "label": "NOAA Fisheries: Fishing Gear, Purse Seines",
            "url": "https://www.fisheries.noaa.gov/national/bycatch/fishing-gear-purse-seines"
          }
        },
        {
          "heading": "Gillnetting",
          "body": "NOAA says a gillnet is a wall of netting that hangs in the water. The mesh lets a fish push its head through but not its body, so the gills catch. Set gillnets are fixed in place with poles or an anchor. Drift gillnets are kept afloat at the right depth with weights and buoys.",
          "source": {
            "label": "NOAA Fisheries: Fishing Gear, Gillnets",
            "url": "https://www.fisheries.noaa.gov/national/bycatch/fishing-gear-gillnets"
          }
        },
        {
          "heading": "Trolling",
          "body": "NOAA's glossary says to troll is to trail baits or lures behind a moving boat. They can skip along the surface or run deep. The spools that hold the trolling line are called gurdies, and they are usually powered.",
          "source": {
            "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
            "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
          }
        },
        {
          "heading": "Longlining",
          "body": "NOAA says a bottom longline has a main line weighted to the seafloor, with a buoy line and flag at each end. Short lines called gangions or snoods with baited hooks are attached to the main line. One set can have up to a thousand baited hooks and can soak for hours to days. NOAA says it is used throughout U.S. waters, including off Alaska.",
          "source": {
            "label": "NOAA Fisheries: Fishing Gear, Bottom Longlines",
            "url": "https://www.fisheries.noaa.gov/national/bycatch/fishing-gear-bottom-longlines"
          }
        },
        {
          "heading": "Pots and traps (crab)",
          "body": "NOAA says traps and pots are wire or wood devices that let animals in but make it very hard to get out. Bait is put inside. Each trap is usually tied by a rope to a buoy at the surface. Traps can be set one at a time or in a long series, at depths up to 2,400 feet. They catch bottom-dwelling animals such as crabs, lobsters, and whelk.",
          "source": {
            "label": "NOAA Fisheries: Fishing Gear, Traps and Pots",
            "url": "https://www.fisheries.noaa.gov/national/bycatch/fishing-gear-traps-and-pots"
          }
        },
        {
          "heading": "Trawling",
          "body": "NOAA says bottom trawling means towing a net along the ocean floor to catch fish or crabs. Floats on the top rope and weights on the bottom rope keep the net mouth open. The fish end up in the codend, the closed end of the net, as the trawl is hauled up.",
          "source": {
            "label": "NOAA Fisheries: Fishing Gear, Bottom Trawls",
            "url": "https://www.fisheries.noaa.gov/national/bycatch/fishing-gear-bottom-trawls"
          }
        },
        {
          "heading": "Every fishery has hazards",
          "body": "NIOSH says hazards can differ between fisheries and regions. In Alaska from 2000 to 2019, the fisheries with the most deaths were salmon drift gillnet (30), pot cod (26), sole trawl (22), and salmon set net (20). Ask any captain which hazards are special to their fishery.",
          "source": {
            "label": "NIOSH (CDC): Commercial Fishing Safety in Alaska",
            "url": "https://www.cdc.gov/niosh/topics/fishing/alaskaregion.html"
          }
        }
      ]
    },
    {
      "id": "learn-and-train",
      "title": "Where to learn more and get trained",
      "summary": "These are official or university programs. Fees and dates change, so check each page.",
      "items": [
        {
          "heading": "AMSEA Drill Conductor course",
          "body": "AMSEA's listing says the course is free to commercial fishermen. Topics include cold-water survival skills, EPIRBs and MAYDAY calls, man overboard recovery, firefighting, flooding and damage control, immersion suits and PFDs, abandon ship, helicopter rescue, life rafts, and in-the-water practice. The listing says it meets Coast Guard training rules for drill conductors (46 CFR 28.270(c)). It lists (907) 747-3287 to register. The listing is for a 2025 class, so look for current dates.",
          "source": {
            "label": "AMSEA: Fishing Vessel Drill Conductor Course (course listing)",
            "url": "https://www.amsea.org/classes/1086742"
          }
        },
        {
          "heading": "AMSEA main page and training calendar",
          "body": "AMSEA says it has trained commercial fishermen since 1985. Its main page links to upcoming courses, a training calendar, a way to request a class, and replacement cards. It lists a phone number of (907) 747-3287.",
          "source": {
            "label": "AMSEA: Alaska Marine Safety Education Association",
            "url": "https://www.amsea.org/"
          }
        },
        {
          "heading": "Drill conductor refresher",
          "body": "AMSEA says a 2010 federal law requires drill conductors to take refresher training every five years. It also says it can help if you lost your Drill Conductor card.",
          "source": {
            "label": "AMSEA: Marine Safety FAQs",
            "url": "https://www.amsea.org/marine-safety-faqs"
          }
        },
        {
          "heading": "Ask your state boating office",
          "body": "AMSEA says the best source of information on required safety gear, licenses, and training is your state boating office.",
          "source": {
            "label": "AMSEA: Marine Safety FAQs",
            "url": "https://www.amsea.org/marine-safety-faqs"
          }
        },
        {
          "heading": "Alaska Sea Grant Marine Advisory Program",
          "body": "Alaska Sea Grant lists a Marine Advisory Program with classes and trainings, business help, and a directory of local agents. Its main contact is sea.grant@alaska.edu or (907) 474-7086.",
          "source": {
            "label": "Alaska Sea Grant: Marine Advisory Program",
            "url": "https://alaskaseagrant.org/marine-advisory/"
          }
        },
        {
          "heading": "NIOSH commercial fishing safety",
          "body": "NIOSH keeps pages on vessel disasters, falls overboard, onboard hazards, and regional fatality summaries. Its man-overboard video features interviews with fishermen and shows how to recover a person from the water.",
          "source": {
            "label": "NIOSH (CDC): Man Overboard: Prevention and Recovery (video, publication 2011-126)",
            "url": "https://www.cdc.gov/niosh/publications/numbered/2011-126.html"
          }
        }
      ]
    }
  ],
  "glossary": [
    {
      "term": "Bow",
      "meaning": "The front part of the boat.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Stern",
      "meaning": "The back part of the boat.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Aft",
      "meaning": "Toward the stern of the boat.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Hull",
      "meaning": "The watertight body of a boat.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Skiff",
      "meaning": "A small boat.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Fathom",
      "meaning": "A unit of depth. One fathom is 6 feet.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Knot",
      "meaning": "A unit of boat speed. One knot is one nautical mile per hour.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Gurdies",
      "meaning": "Spools that hold the trolling line. They are usually powered, but on some small boats they are turned by hand.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Haulback",
      "meaning": "The time in fishing when the gear is pulled out of the water and back onto the boat.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Gillnet",
      "meaning": "A net that hangs in the water like a curtain. Fish push their heads through the mesh and get caught by the gills.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Set gillnet",
      "meaning": "A gillnet that is anchored at both ends.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Drift gillnet",
      "meaning": "A gillnet that is kept afloat at the right depth by weights and buoys and is not fixed to the bottom.",
      "source": {
        "label": "NOAA Fisheries: Fishing Gear, Gillnets",
        "url": "https://www.fisheries.noaa.gov/national/bycatch/fishing-gear-gillnets"
      }
    },
    {
      "term": "Seine",
      "meaning": "A long, flat net like a fence. The boat drives around a school of fish in a circle to surround it.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Purse seine",
      "meaning": "A net with a purse line along the bottom. Pulling the line closes the bottom of the net like a purse. One or two boats work it.",
      "source": {
        "label": "NOAA Fisheries: Sustainable Seafood Glossary",
        "url": "https://www.fisheries.noaa.gov/national/sustainable-seafood/glossary-sustainable-seafood"
      }
    },
    {
      "term": "Brail net",
      "meaning": "A small dip net used to scoop part of the catch out of the main net and onto the boat.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Float line / cork line",
      "meaning": "The top rope of a gillnet or trawl net. Floats on it hold the net up in the water.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Lead line",
      "meaning": "The weighted bottom rope of a gillnet or trawl net.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Trawl",
      "meaning": "A net towed behind a boat. It is shaped like a cone, with a closed bag at the end, and is used on the bottom or in the middle of the water.",
      "source": {
        "label": "NOAA Fisheries: Sustainable Seafood Glossary",
        "url": "https://www.fisheries.noaa.gov/national/sustainable-seafood/glossary-sustainable-seafood"
      }
    },
    {
      "term": "Codend",
      "meaning": "The closed end of a trawl net where the fish collect.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Troll",
      "meaning": "To trail baits or lures behind a moving boat.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Jig",
      "meaning": "A heavy lure with a lead head and a single hook, made to look like live bait.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Longline",
      "meaning": "Gear with a long main line and many short lines, each with a baited hook. Longlines can be 20 or more miles long. Also called setlines.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Pots",
      "meaning": "Traps shaped like cages or baskets that catch fish or crabs. They are usually set on the bottom and tied by rope to a buoy at the surface.",
      "source": {
        "label": "NOAA Fisheries: Sustainable Seafood Glossary",
        "url": "https://www.fisheries.noaa.gov/national/sustainable-seafood/glossary-sustainable-seafood"
      }
    },
    {
      "term": "Fixed gear",
      "meaning": "Fishing gear that stays in place once it is set, unlike trawl or troll gear that moves while fishing.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Hook and line gear",
      "meaning": "A way of fishing with baited hooks on lines. Examples are longlines, setlines, trolling, and jigging.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Bycatch",
      "meaning": "Fish or shellfish caught that are not the species the gear was set for.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Groundfish",
      "meaning": "Fish that spend most of their lives on or near the sea bottom.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Observer",
      "meaning": "A person hired to watch and record fishing activity and catch, including bycatch, aboard fishing boats or at processing plants.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Landing",
      "meaning": "Fish unloaded at the dock after being caught.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Ex-vessel",
      "meaning": "Describes things that happen when a boat unloads its catch. For example, the price a captain gets for the catch is the ex-vessel price.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Quota",
      "meaning": "A share of the total allowed catch given to a boat, fishery, or region for a season.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Derby fishery",
      "meaning": "A short fishery where fishermen race to take as much as they can before it closes.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "Vessel Monitoring System (VMS)",
      "meaning": "A satellite system that tracks where fishing boats are, for example to make sure they stay out of closed areas.",
      "source": {
        "label": "NOAA National Marine Sanctuaries: Fisheries Glossary (Voices of the Bay)",
        "url": "https://sanctuaries.noaa.gov/education/voicesofthebay/glossary.html"
      }
    },
    {
      "term": "EPIRB",
      "meaning": "A device that can be set off by hand or automatically to send a distress signal to a satellite.",
      "source": {
        "label": "NOAA SARSAT: Frequently Asked Questions (EPIRB registration)",
        "url": "https://www.sarsat.noaa.gov/faqs/"
      }
    },
    {
      "term": "Drill conductor",
      "meaning": "A person trained to run and log emergency drills on commercial fishing boats. Alaska Sea Grant says a 10-hour Drill Conductor course earns this certification.",
      "source": {
        "label": "Alaska Sea Grant: Crewmember training program kickstarts fishing careers (Sept. 18, 2025)",
        "url": "https://alaskaseagrant.org/2025/09/crewmember-training-kickstarts-fishing-careers/"
      }
    },
    {
      "term": "HELP position",
      "meaning": "Heat Escape Lessening Posture. A way to hold your body in the water to slow heat loss.",
      "source": {
        "label": "AMSEA: Man Overboard Recovery and Prevention",
        "url": "https://www.amsea.org/mob-recovery-and-prevention"
      }
    },
    {
      "term": "Cold shock",
      "meaning": "The gasping and fast breathing that happens in the first 2 to 3 minutes or more after falling into cold water.",
      "source": {
        "label": "National Weather Service: Cold Water Hazards and Safety",
        "url": "https://www.weather.gov/safety/coldwater"
      }
    },
    {
      "term": "Heavy freezing spray",
      "meaning": "Ice building up on a vessel from freezing water droplets. The warning level is 2 cm an hour or more (0.7 cm an hour in the Alaska region).",
      "source": {
        "label": "National Weather Service: Glossary, Heavy Freezing Spray Warning",
        "url": "https://forecast.weather.gov/glossary.php?word=heavy+freezing+spray+warning"
      }
    },
    {
      "term": "Fish tender vessel",
      "meaning": "A vessel that supplies, stores, refrigerates, or carries fish, fish products, or materials related to fishing, to or from fishing boats, fish processing boats, or a processing plant.",
      "source": {
        "label": "eCFR: 46 CFR Part 28, Requirements for Commercial Fishing Industry Vessels",
        "url": "https://www.ecfr.gov/current/title-46/chapter-I/subchapter-C/part-28"
      }
    },
    {
      "term": "Cold water",
      "meaning": "In the Coast Guard fishing vessel rules, water where the monthly mean low water temperature is normally 59 degrees F (15 C) or less.",
      "source": {
        "label": "eCFR: 46 CFR Part 28, Requirements for Commercial Fishing Industry Vessels",
        "url": "https://www.ecfr.gov/current/title-46/chapter-I/subchapter-C/part-28"
      }
    }
  ],
  "resources": [
    {
      "name": "AMSEA (Alaska Marine Safety Education Association)",
      "what": "Hands-on safety classes for fishermen, including the Fishing Vessel Drill Conductor course; links to training calendar and class requests.",
      "url": "https://www.amsea.org/",
      "phone": "(907) 747-3287"
    },
    {
      "name": "AMSEA: PFDs and Immersion Suits",
      "what": "How to choose, fit, put on, and practice with life jackets and immersion suits.",
      "url": "https://www.amsea.org/pfds-and-immersion-suits",
      "phone": null
    },
    {
      "name": "AMSEA: Abandon Ship",
      "what": "Short list of steps for a distress call, EPIRB, immersion suit, and life raft.",
      "url": "https://www.amsea.org/abandon-ship",
      "phone": null
    },
    {
      "name": "AMSEA: Handling Fishing Gear",
      "what": "Safety tips for working near winches, lines, nets, and cables.",
      "url": "https://www.amsea.org/handling-fishing-gear",
      "phone": null
    },
    {
      "name": "AMSEA: Fishermen's Mental Health and Wellness",
      "what": "Crisis lines and other help for stress, trauma, and substance use among fishermen.",
      "url": "https://www.amsea.org/fishermen-mental-health-and-wellness",
      "phone": null
    },
    {
      "name": "AMSEA: Marine Safety FAQs",
      "what": "Answers on immersion suit replacement, EPIRB registration, and drill conductor card refreshers.",
      "url": "https://www.amsea.org/marine-safety-faqs",
      "phone": null
    },
    {
      "name": "Alaska Sea Grant: Marine Advisory Program",
      "what": "University program with training for fishermen and a directory of local agents.",
      "url": "https://alaskaseagrant.org/marine-advisory/",
      "phone": "(907) 474-7086"
    },
    {
      "name": "Alaska Sea Grant: AK On-Board crew training",
      "what": "News article on the three-day beginner crew workshops, including the 10-hour Drill Conductor course.",
      "url": "https://alaskaseagrant.org/2025/09/crewmember-training-kickstarts-fishing-careers/",
      "phone": null
    },
    {
      "name": "NIOSH: Commercial Fishing Safety",
      "what": "The CDC's fishing safety hub, with pages on vessel disasters, falls overboard, and onboard hazards.",
      "url": "https://www.cdc.gov/niosh/fishing/about/index.html",
      "phone": null
    },
    {
      "name": "NIOSH: Commercial Fishing Safety in Alaska",
      "what": "Alaska fishing deaths over time, by cause and by fishery.",
      "url": "https://www.cdc.gov/niosh/topics/fishing/alaskaregion.html",
      "phone": null
    },
    {
      "name": "NIOSH: Man Overboard: Prevention and Recovery",
      "what": "A video with fishermen's stories and steps for getting a person out of the water.",
      "url": "https://www.cdc.gov/niosh/publications/numbered/2011-126.html",
      "phone": null
    },
    {
      "name": "National Weather Service: Cold Water Hazards and Safety",
      "what": "What cold shock and hypothermia do, and what to do if you fall in.",
      "url": "https://www.weather.gov/safety/coldwater",
      "phone": null
    },
    {
      "name": "NOAA Ocean Prediction Center: Freezing Spray Guidance",
      "what": "Forecast maps of ice build-up on vessels for Alaska and the North Atlantic.",
      "url": "https://ocean.weather.gov/freezingSpray/",
      "phone": null
    },
    {
      "name": "NOAA SARSAT: EPIRB registration",
      "what": "Federal rules and steps for registering a beacon.",
      "url": "https://www.sarsat.noaa.gov/faqs/",
      "phone": "1-888-212-7283"
    },
    {
      "name": "U.S. Coast Guard PSIX Vessel Search",
      "what": "Search Coast Guard vessel records by name, number, hull ID, or call sign.",
      "url": "https://cgmix.uscg.mil/psix/psixsearch.aspx",
      "phone": null
    },
    {
      "name": "eCFR: 46 CFR Part 28",
      "what": "The Coast Guard's federal rules for commercial fishing industry vessels (drills, suits, EPIRBs, first aid).",
      "url": "https://www.ecfr.gov/current/title-46/chapter-I/subchapter-C/part-28",
      "phone": null
    },
    {
      "name": "Alaska Fish and Game: Crewmember License",
      "what": "Who needs an Alaska crew license, the Social Security number rule, and where to buy.",
      "url": "https://www.adfg.alaska.gov/index.cfm?adfg=license.crewmember",
      "phone": "(907) 465-2376"
    },
    {
      "name": "Alaska Labor Dept.: Wage and Hour Facts for Alaska Fishing Industry Workers",
      "what": "Two-page answers on deckhand pay, contracts, deductions, and unpaid crew shares.",
      "url": "https://labor.alaska.gov/lss/forms/fish_faq.pdf",
      "phone": "(907) 269-4900"
    },
    {
      "name": "Alaska Labor Dept.: Fishermen's Fund",
      "what": "State program that helps pay for care of injured licensed commercial fishermen.",
      "url": "https://labor.alaska.gov/wc/ffund.htm",
      "phone": "(907) 465-2766"
    },
    {
      "name": "Washington Fish and Wildlife: Commercial licensing",
      "what": "Licensing Division for Washington commercial fishing licenses.",
      "url": "https://wdfw.wa.gov/licenses/commercial",
      "phone": "360-902-2464"
    },
    {
      "name": "Oregon Fish and Wildlife: Commercial Fishing Licenses",
      "what": "Oregon commercial fishing and crewmember license rules.",
      "url": "https://www.dfw.state.or.us/fish/commercial/licenses_limited_entry.asp",
      "phone": "(503) 947-6101"
    },
    {
      "name": "California Fish and Wildlife: Commercial Fishing Licenses",
      "what": "California commercial fishing license page and first-time customer contact.",
      "url": "https://wildlife.ca.gov/Licensing/Commercial-Fishing",
      "phone": "(916) 928-5822"
    },
    {
      "name": "U.S. Dept. of Labor Wage and Hour Division: FLSA",
      "what": "Federal minimum wage, overtime, and recordkeeping rules, with a contact line.",
      "url": "https://www.dol.gov/agencies/whd/flsa",
      "phone": "1-866-487-9243"
    },
    {
      "name": "988 Suicide and Crisis Lifeline",
      "what": "Free, confidential help by call, text, or chat, any time.",
      "url": "https://988lifeline.org/get-help/",
      "phone": "988"
    },
    {
      "name": "SAMHSA Disaster Distress Helpline",
      "what": "Free, 24/7 crisis counseling for distress after natural or human-caused disasters.",
      "url": "https://www.samhsa.gov/find-help/helplines/disaster-distress-helpline",
      "phone": "1-800-985-5990"
    }
  ],
  "gaps": [
    "Warning signs of a fishing-job scam. We found no official page about them, so we say nothing rather than guess.",
    "How deckhands actually find work and what captains look for. The official sources only describe training programs.",
    "A full packing list. Only what AMSEA, the Coast Guard rules and the CDC say is included; ask your captain what to bring.",
    "Watch schedules, staying in touch and boat manners.",
    "Merchant Mariner Credentials and TWIC cards. Ask the Coast Guard National Maritime Center whether fishing crew need them.",
    "Washington's pay rules for fishermen, and the other states' (only Alaska's are covered).",
    "The Coast Guard's own Commercial Fishing Vessel Safety pages, which could not be reached when this guide was written. Dockside exam facts come from AMSEA and the law."
  ]
};
