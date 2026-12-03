const fs = require('fs');
const path = require('path');

const harborData = {
  // ================= ALASKA =================
  "dutch-harbor-ak": {
    heritage: "Originally mapped by Russian fur traders in the 1700s and inhabited for millennia by the Unangan people, Dutch Harbor was thrust onto the world stage during WWII before exploding into America's king crab boom capital in the 1960s and 1970s. Following the crab stock collapses of the early 1980s, the port transitioned into the epicenter of the colossal Bering Sea walleye pollock surimi and Pacific cod fisheries, consistently landing over 700 million pounds annually—ranking #1 in the United States by volume for over a quarter-century.",
    iconicFishery: "Bering Sea Walleye Pollock (B-season surimi/fillet & A-season roe) & Bristol Bay Red King Crab",
    fleetProfile: "120ft to 300ft offshore catcher-processors, 90ft–165ft Bering Sea combination crabbers/trawlers, and heavy-weather longliners.",
    workingDocks: "Ballyhoo Dock, APL Pier, UniSea Complex Docks, Westward Seafoods Processing Wharf, Kloosterboer Cold Storage Deepwater Terminal.",
    established: "1890s (commercial fur & herring salteries); 1968 modern industrial crab/pollock era.",
    localLore: "Old-timers know Mount Ballyhoo's wind shears dictate dockings: ferocious williwaw gusts howling down Iliuliuk Bay can pin a 150-foot crabber against the steel pilings with zero warning. Keep bow thrusters warmed and twin spring lines ready."
  },
  "kodiak-ak": {
    heritage: "Settled by the Alutiiq people for over 7,000 years and established as the first Russian colonial capital in Alaska by Grigory Shelikhov in 1792, Kodiak grew into a legendary salmon, king crab, and halibut station. The Good Friday Earthquake and tsunami of 1964 leveled the waterfront, but the island fleet rebuilt modern seafood plants within months. Today it is one of the top five fishing ports by value in the nation, home to multi-generational family fleets fishing the Gulf of Alaska and Shelikof Strait.",
    iconicFishery: "Gulf of Alaska Halibut, Blackcod (Sablefish), & Kodiak Island Pink/Sockeye Salmon",
    fleetProfile: "50ft–58ft limit seiners, 40ft–80ft longliners, coastal pot boats, and mid-water bottom trawlers.",
    workingDocks: "St. Paul Harbor, St. Herman (Dog Bay) Harbor, Trident Seafoods Kodiak Plant, Ocean Beauty Processing Pier, Kodiak Shipyard 660-ton Travelift.",
    established: "1792 (Russian colonial post); 1882 commercial salmon saltery.",
    localLore: "The Shelikof Strait chop will test any hull. When the barometric pressure drops off the southwest cape, the fleet tucks into Larsen Bay or runs for the shelter of Spruce Island."
  },
  "naknek-ak": {
    heritage: "Perched on the northern shore of Kvichak Bay at the mouth of the Naknek River, Naknek is the undisputed capital of the Bristol Bay salmon fishery—the world's most prolific wild sockeye run. In the late 19th century, the Arctic Packing Company built the first cannery here, sparking an era where thousands of Italian, Scandinavian, and indigenous fishermen pulled double-ended wooden sailboats with linen nets under oar and sail until power boats were finally legalized in 1951.",
    iconicFishery: "Bristol Bay Wild Sockeye Salmon (Drift & Set Gillnet)",
    fleetProfile: "32-foot Bristol Bay limit drift gillnetters (wide-beam aluminum/fiberglass rocket boats powered by twin diesels or jet drives) and 20ft aluminum set-net skiffs.",
    workingDocks: "Naknek River Cannery Docks, Leader Creek Fisheries Offload Float, Silver Bay Naknek Terminal, Trident Naknek Dock, Red Salmon Cannery Pier.",
    established: "1890 (Arctic Packing Co. Cannery era).",
    localLore: "The Naknek River boasts 24-foot tides with violent mud-bank currents. Running upriver on a falling tide will leave a 32-footer high and dry on the slick mud flats before the crew can finish gutting the first brailer of reds."
  },
  "sitka-ak": {
    heritage: "Nestled beneath Mount Edgecumbe on Baranof Island, Sitka was the ancient stronghold of the Sheet'ká Ḵwáan Tlingit and later the imperial capital of Russian America (New Archangel). Commercial trolling for king and coho salmon took hold in the early 1900s, turning Sitka into the premier hook-and-line port of Southeast Alaska. Sitka fishermen pioneered blast-freezing wild fish at sea, cementing a global reputation for sushi-grade troll-caught salmon and deep-water longline blackcod.",
    iconicFishery: "Hook-and-Line King (Chinook) & Coho Salmon Troll, plus Chatham Strait Blackcod",
    fleetProfile: "38ft–58ft wooden and fiberglass salmon trollers with 40-foot spread outriggers, plus Southeast limit longliners and herring seiners.",
    workingDocks: "Crescent Harbor, Eliason Harbor, Thomsen Harbor, Sitka Sound Seafoods Offload Dock, Silver Bay Seafoods Starrigavan Terminal.",
    established: "1804 (Russian colonial harbor); 1905 commercial salmon hook-and-line fleet.",
    localLore: "Navigating Sitka Sound requires knowing the sunken volcanic reefs outside Biorka Island. When the south swell breaks over the Shoals, captains line up the beacon on Middle Island and hold true through Western Channel."
  },
  "homer-ak": {
    heritage: "Situated at the southwestern tip of the Kenai Peninsula jutting 4.5 miles into Kachemak Bay, Homer Spit has sheltered mariners since the coal-mining days of the 1890s. As Homer's road connection opened in the 1950s, the harbor burgeoned into the 'Halibut Capital of the World'. Homer serves as the primary homeport and overhaul basin for longliners, Cook Inlet salmon gillnetters, and Prince William Sound tenders.",
    iconicFishery: "Pacific Halibut (IFQ Longline) & Cook Inlet Drift Sockeye Salmon",
    fleetProfile: "36ft–75ft combination schooner-rigged longliners, 32ft Cook Inlet gillnetters, and heavy-duty steel tenders.",
    workingDocks: "Homer Small Boat Harbor (System 5 commercial floats), Deep Water Cargo Dock, Ocean Shores Ice Float, Icicle/PWS Offload Float.",
    established: "1896 (coal shipping port); 1964 modern commercial basin expansion.",
    localLore: "Tides in Kachemak Bay swing up to 28 feet. The current rips around the tip of Homer Spit at 5 knots; captains docking at minus tide watch the eddylines carefully to avoid spinning into the breakwater."
  },
  "valdez-ak": {
    heritage: "Located at the head of the deepest ice-free fjord in North America, Valdez served as the historic gateway to the Klondike gold fields via the Valdez Trail. After being destroyed by seismic sea waves during the 1964 Great Alaska Earthquake, the entire town was rebuilt 4 miles west on bedrock. The Prince William Sound pink salmon purse seine fleet anchored the town's maritime economy, bolstered by the Solomon Gulch Hatchery—one of the largest salmon enhancement facilities on Earth.",
    iconicFishery: "Prince William Sound Pink and Chum Salmon (Purse Seine)",
    fleetProfile: "48ft–58ft limit seiners, coastal gillnetters, and live-tank shrimp pot boats.",
    workingDocks: "Valdez Harbor Commercial Basin, Peter Pan Seafoods Offload Pier, Silver Bay Valdez Dock, City Cold Storage Facility.",
    established: "1898 (Gold rush port); 1970s modern hatchery aquaculture boom.",
    localLore: "Valdez Narrows can generate fierce funnel winds during winter gales. Local seiners run the lee of Mineral Creek and watch for harbor seal pods staging at the mouth of the duck flats."
  },
  "cordova-ak": {
    heritage: "Cordova was born as the deepwater rail terminus for the Kennecott Copper Mines on the Copper River Railway. When copper mining ceased in 1938, Cordova turned entirely to the ocean, establishing itself as the epicenter of the world-famous Copper River salmon run. Accessible only by boat or aircraft, this tight-knit fleet of independent fishermen pioneered sustainable salmon marketing, turning Copper River Kings into an internationally recognized culinary gold standard.",
    iconicFishery: "Copper River & Prince William Sound Salmon (Drift Gillnet & Purse Seine)",
    fleetProfile: "30ft–32ft high-speed bowpicker and sternpicker drift gillnetters, and 58ft Prince William Sound purse seiners.",
    workingDocks: "Cordova Ocean Dock, North Harbor, South Harbor, Copper River Seafoods Processing Wharf, Ocean Beauty Cordova Dock.",
    established: "1906 (Copper railway port); 1915 commercial Copper River flats gillnet fleet.",
    localLore: "Crossing the Copper River Flats bar in a screaming southeast blow requires nerves of steel: breakers stack up on the sand shoals in 8 feet of water, and captains steer strictly by depth sounder and breaker timing."
  },
  "petersburg-ak": {
    heritage: "Founded in the late 1890s by Norwegian immigrant Peter Buschmann, Petersburg is known across Alaska as 'Little Norway'. Buschmann built a cannery, sawmill, and cold storage dock, taking advantage of the nearby LeConte Glacier for fresh ice to pack fish. To this day, the harbor remains a fiercely independent commercial fishing enclave with no cruise ship megadocks, proudly maintaining Scandinavian boatbuilding traditions and one of Southeast Alaska's most versatile fleets.",
    iconicFishery: "Southeast Alaska Salmon (Seine/Troll), Dungeness Crab, & Chatham Strait Blackcod",
    fleetProfile: "58ft limit seiners, classic wooden salmon trollers, shrimp beam trawlers, and pot crabbers.",
    workingDocks: "North Boat Harbor, South Boat Harbor, Middle Harbor, Tonka Seafoods Dock, Icicle Seafoods Petersburg Plant Pier.",
    established: "1897 by Peter Buschmann.",
    localLore: "Navigating Wrangell Narrows (the 'Christmas Tree Alley' with over 60 navigation buoys) demands precise tidal timing; low water over the flats leaves mere inches under deep-draft keels."
  },
  "ketchikan-ak": {
    heritage: "Known for over a century as the 'Salmon Capital of the World', Ketchikan is Alaska's southernmost port of entry. Beginning in 1886 with the construction of its first cannery, the harbor was lined with more than a dozen salmon canneries packing millions of tins of pink and sockeye salmon. The Tongass Narrows waterfront bustled with wooden purse seiners, trollers, and fish trap tenders that shaped the coastal frontier economy.",
    iconicFishery: "Pink, Chum, and Coho Salmon (Purse Seine & Hand/Power Troll)",
    fleetProfile: "42ft–58ft purse seiners, trollers with tall spruce outriggers, dive harvest boats (geoduck/sea cucumber), and halibut longliners.",
    workingDocks: "Thomas Basin, Bar Harbor, Ryus Float, E.C. Phillips & Son Processing Dock, Trident Ketchikan Waterfront.",
    established: "1886 (first salmon cannery); incorporated 1900.",
    localLore: "Tongass Narrows acts like a tidal sluice box. Seasoned skippers time their arrivals against the slack, mooring on the Thomas Basin floats before the fierce southerly chop whips through Guard Islands."
  },
  "seward-ak": {
    heritage: "Founded in 1903 as the southern railhead of the Alaska Railroad on Resurrection Bay, Seward is a year-round ice-free port connecting interior Alaska with Pacific maritime trade routes. The historic port supported whaling and steamship traffic before establishing a robust commercial groundfish, halibut, and salmon fleet. Its marine industrial center features heavy haul-out drydocks that service vessels from all across the Gulf of Alaska and Prince William Sound.",
    iconicFishery: "Gulf of Alaska Halibut, Rockfish, Sablefish, & Resurrection Bay Silver Salmon",
    fleetProfile: "40ft–85ft longline schooners, coastal tenders, salmon trollers, and research vessels.",
    workingDocks: "Seward Small Boat Harbor, Seward Marine Industrial Center (SMIC) Pier, Icicle Seafoods Dock, Alaska Ship & Drydock 5,000T Syncrolift.",
    established: "1903 (Alaska Railroad deepwater terminal).",
    localLore: "Resurrection Bay's deep waters plunge straight into glacial mountains. Watch for heavy swell rolling in from the Gulf past Bear Glacier—anchoring in Thumb Cove offers the best foul-weather refuge."
  },
  "juneau-ak": {
    heritage: "Though established as a hard-rock gold mining camp in 1880, Juneau's Gastineau Channel quickly became an essential marine support base for the northern Southeast Alaska commercial fleet. Generations of Tlingit, Filipino, and Norwegian fishermen worked the cannery lines and gillnet flats at Taku Inlet and Point Sophia. Today, Douglas Harbor and Harris Harbor berth hundreds of active trollers, gillnetters, and longliners that fish Icy Strait, Lynn Canal, and Frederick Sound.",
    iconicFishery: "Taku River Sockeye/Coho Salmon (Drift Gillnet) & Lynn Canal Chum Salmon",
    fleetProfile: "32ft–38ft aluminum gillnetters, 40ft–50ft trollers, and mid-sized blackcod longliners.",
    workingDocks: "Harris Harbor, Aurora Harbor, Douglas Boat Harbor, Fisherman's Terminal, Taku Smokeries / Alaska Glacier Seafoods Dock.",
    established: "1880 (gold discovery); 1890s commercial fishing expansion.",
    localLore: "The 'Taku Winds' can scream down off the Juneau Icefield at over 70 knots during autumn gales, turning Gastineau Channel into a white wall of spray. Secure spring lines and double breast lines when the barometer drops."
  },
  "dillingham-ak": {
    heritage: "Located at the head of Nushagak Bay where the Wood and Nushagak Rivers converge, Dillingham was initially an indigenous trade hub and Russian trading post (Fort Alexandrovsk). In 1884, the Arctic Packing Company erected the first salmon cannery in Bristol Bay at Kanakanak near Dillingham. The port remains the administrative and commercial nerve center for the western Bristol Bay wild salmon fishery, producing epic single-day king and sockeye catches.",
    iconicFishery: "Nushagak River King (Chinook) & Sockeye Salmon (Drift and Set Gillnet)",
    fleetProfile: "32-foot Bristol Bay shallow-draft drift gillnetters and aluminum setnet skiffs.",
    workingDocks: "Dillingham Small Boat Harbor (tide-gated basin), Kanakanak Beach staging area, Peter Pan Seafoods Nushagak Dock.",
    established: "1884 (Kanakanak Cannery); 1904 named Dillingham.",
    localLore: "Dillingham's inner boat harbor utilizes a sill dam gate because of 20-foot tides. Boats must enter and exit within two hours of high water—miss the window, and you will be sitting in bottom mud until the next flood."
  },
  "craig-ak": {
    heritage: "Located on the western coast of Prince of Wales Island, Craig was founded in 1907 by Craig Miller, who established a saltery and cold storage facility at Fish Egg Island. The town rapidly grew into the preeminent commercial trolling and seining outpost on the outer coast of Southeast Alaska. Sheltered from the open Pacific by outer barrier islands, Craig's fleet has provided prime coho and king salmon to fresh-fish markets for over a century.",
    iconicFishery: "Outer Coast King/Coho Salmon (Power Troll & Seine) & Red Sea Urchin Dive",
    fleetProfile: "35ft–50ft salmon trollers, 58ft limit seiners, and geoduck/sea urchin dive boats.",
    workingDocks: "Craig North Cove Harbor, South Cove Harbor, J.T. Brown Marine Dock, Silver Bay Seafoods Craig Offload Float.",
    established: "1907 by Craig Miller.",
    localLore: "Running into Craig through Bucareli Bay requires keeping a lookout for floating logs and kelp beds that can foul intake strainers. Watch Fish Egg Island reef on minus tides."
  },
  "yakutat-ak": {
    heritage: "Tucked inside Monti Bay under the towering St. Elias Mountain Range and Malaspina Glacier, Yakutat is one of the most remote commercial fishing communities on the continent. Home to the Tlingit people for centuries, commercial set net operations began on the Situk and Lost Rivers in the 1890s. The Situk River sockeye and coho setnet fishery remains legendary for producing some of the highest-quality ocean-bright wild salmon in Alaska.",
    iconicFishery: "Situk River Wild Sockeye & Coho Salmon (Set Gillnet) & Fairweather Grounds Halibut",
    fleetProfile: "20ft–24ft outboard-powered aluminum set net skiffs and 40ft–60ft offshore longliners working the Fairweather Grounds.",
    workingDocks: "Yakutat Small Boat Harbor, Monti Bay Commercial Pier, Yakutat Seafoods Plant Dock.",
    established: "1889 (first cannery); incorporated 1948.",
    localLore: "The Fairweather Grounds offshore are notorious for rogue waves and sudden Gulf gales. When the weather breaks, skippers run hard for the shelter of Ocean Cape into Monti Bay."
  },

  // ================= WASHINGTON =================
  "seattle-wa": {
    heritage: "Seattle's commercial fishing history is the bedrock of Pacific Northwest maritime identity. In 1914, the Port of Seattle opened Fishermen's Terminal in Salmon Bay behind the Hiram M. Chittenden Ballard Locks, creating a dedicated homeport for the North Pacific fishing fleet. Generations of Norwegian, Swedish, and Croatian fishing dynasties built longliners, purse seiners, and crabbers here, launching annual voyages to Alaska. Today, Fishermen's Terminal remains the premier commercial fleet base in the contiguous United States.",
    iconicFishery: "North Pacific & Bering Sea Longline/Halibut/Cod, and Puget Sound Salmon",
    fleetProfile: "58ft–120ft Alaskan limit seiners, Bering Sea crabbers, classic wooden halibut schooners, and high-tech factory trawlers.",
    workingDocks: "Fishermen's Terminal (Docks 1 through 10), Ballard Locks Wall, Ship Canal Commercial Shipyards, Pier 91.",
    established: "1914 (Fishermen's Terminal opening in Salmon Bay).",
    localLore: "Passing through the Ballard Locks requires crew on the bow and stern with heavy fenders and line tenders ready for the swirling fresh-water back-eddy as the chamber drops down to Puget Sound salt water."
  },
  "bellingham-wa": {
    heritage: "Nestled on Bellingham Bay with direct access to the San Juan Islands and the Strait of Georgia, Bellingham has been a vital fishing base since the Pacific American Fisheries (PAF) established the world's largest salmon canning operation in Fairhaven in 1899. Today, Squalicum Harbor is home to hundreds of commercial vessels, supporting salmon gillnetting, purse seining, Dungeness crabbing, and a proud fleet of Lummi Nation tribal fishermen.",
    iconicFishery: "Puget Sound & Fraser River Sockeye/Chum Salmon & Dungeness Crab",
    fleetProfile: "32ft–42ft aluminum salmon gillnetters, 58ft purse seiners, crab potters, and Alaska tenders.",
    workingDocks: "Squalicum Harbor Commercial Basin (Webhouse Docks), Bellingham Cold Storage Dock, Fairhaven Marine Industrial Wharf.",
    established: "1899 (Pacific American Fisheries cannery era).",
    localLore: "Point Roberts and Rosario Strait can kick up square waves when a winter Fraser River outflow wind collides with a flood tide. Commercial crabbers head for the lee of Lummi Island when the wind turns northeast."
  },
  "westport-wa": {
    heritage: "Located on Point Chehalis at the southern entrance to Grays Harbor, Westport evolved from a rugged lifesaving station into the self-proclaimed 'Dungeness Crab Capital of the World'. In the early 20th century, canneries and processing sheds lined the marina basin to handle coastal salmon, razor clams, and massive winter crab landings. Westport's commercial crabbers and albacore tuna trollers battle the notorious Grays Harbor bar year-round to deliver prime seafood.",
    iconicFishery: "Washington Coastal Dungeness Crab & Pacific Albacore Tuna (Live-Bait/Jig)",
    fleetProfile: "40ft–85ft heavy-duty steel and fiberglass crabbers, combination tuna schooners, and bottom trawlers.",
    workingDocks: "Westport Marina Floats 1-20, Commercial Offload Hoist Docks, Ocean Companies Processing Pier, Merino's Seafood Dock.",
    established: "1914 (harbor jetty completion); 1940s modern crab fleet expansion.",
    localLore: "The Grays Harbor Bar is one of the most hazardous crossings on the Pacific coast. Breaking seas over the North Spit can pitch a loaded crabber end-over-end; smart captains cross on the slack before maximum flood."
  },
  "ilwaco-wa": {
    heritage: "Perched just inside Baker Bay near the treacherous mouth of the Columbia River, Ilwaco's fishing roots trace back to the 1870s when salmon packing baron P.J. McGowan built canneries along the shore. Famous for the legendary Columbia River horse-seine teams that used draft horses on Peacock Spit to haul giant nets of Chinook salmon, Ilwaco later transitioned into a premier base for coastal Dungeness crab, ocean salmon, and albacore tuna.",
    iconicFishery: "Columbia River & Coastal Dungeness Crab, Albacore Tuna, & Ocean Salmon",
    fleetProfile: "36ft–75ft crabbers, combination trollers, and live-haul albacore vessels.",
    workingDocks: "Port of Ilwaco Commercial Basin, Bornstein Seafoods Receiving Dock, Jessie's Ilwaco Fish Co. Offload Wharf.",
    established: "1875 (first cannery on Baker Bay).",
    localLore: "Ilwaco sits right at the Graveyard of the Pacific. Entering Baker Bay through the West Channel requires hugging the green buoys; straying south pushes boats directly onto the shifting sands of Sand Island."
  },
  "neah-bay-wa": {
    heritage: "Situated at the northwesternmost tip of the contiguous United States on the Makah Indian Reservation, Neah Bay has been a world-class fishing grounds for over 3,800 years. The Makah people are renowned for their traditional open-ocean cedar canoe whaling and halibut longlining. In modern times, Neah Bay serves as the vital frontline refuge and landing port at the entrance to the Strait of Juan de Fuca for salmon trollers, halibut schooners, and coastal trawlers.",
    iconicFishery: "Pacific Halibut, Blackcod (Sablefish), & Ocean Troll Chinook Salmon",
    fleetProfile: "28ft–50ft tribal and commercial longliners, salmon trollers, and bottomfish pot boats.",
    workingDocks: "Makah Marina Commercial Docks, Neah Bay Public Pier, Makah Fisheries Offload Station.",
    established: "Ancient Makah heritage; modern commercial harbor basin established 1944.",
    localLore: "Cape Flattery and Tatoosh Island are surrounded by violent tide rips and blinding fog. Incoming vessels listen for the Tatoosh horn and steer clear of Duncan Rock in heavy ocean swells."
  },

  // ================= OREGON =================
  "newport-or": {
    heritage: "Centering on Yaquina Bay beneath the iconic Yaquina Bay Bridge, Newport is the undisputed commercial fishing capital of Oregon. What began as an oyster station and small salmon saltery in the 1860s grew into the homeport of one of the largest and most resilient coastal fishing fleets on the West Coast. Newport is famous for pioneering the Pacific whiting (hake) fishery and landing tens of millions of pounds of Dungeness crab, pink shrimp, and groundfish.",
    iconicFishery: "Oregon Dungeness Crab, Pacific Whiting (Midwater Trawl), & Pink Shrimp",
    fleetProfile: "50ft–100ft steel combination trawlers/crabbers, 40ft–60ft pink shrimp double-riggers, and ocean salmon trollers.",
    workingDocks: "Port of Newport Commercial Marina (Bayfront Floats 1-12), Newport Shipyard (300T Travelift), Pacific Seafood Processing Docks, Bornstein Seafoods Terminal.",
    established: "1866 (oyster harvesting); 1910s modern harbor jetties.",
    localLore: "The Yaquina Bay bar has claimed many vessels. Local captains watch the South Reef closely: when the swell turns westerly on an ebb tide, the bar breaks all the way across. Wait outside for the slack flood."
  },
  "astoria-or": {
    heritage: "Perched near the mouth of the Columbia River, Astoria is the oldest American settlement west of the Rockies (1811) and the cradle of the Pacific Northwest salmon canning industry. In the 1880s, over 30 canneries operated here, including the famous Columbia River Packers Association (which became Bumble Bee). Thousands of Scandinavian and Finnish gillnetters set drift nets from wooden double-ended butterfly boats, giving birth to Uniontown and an enduring working-class maritime heritage.",
    iconicFishery: "Columbia River Spring/Fall Chinook Salmon (Gillnet), Dungeness Crab, & Albacore Tuna",
    fleetProfile: "26ft–36ft Columbia River bowpicker/sternpicker gillnetters, and 50ft–85ft coastal steel crabbers/trawlers.",
    workingDocks: "Port of Astoria Pier 1 & Pier 2, West End Mooring Basin, Bornstein Seafoods Processing Pier, Bumble Bee Historic Wharves.",
    established: "1811 (fur post); 1866 first salmon cannery on the Columbia River.",
    localLore: "The Columbia River Bar—'The Graveyard of the Pacific'—creates terrifying standing waves when millions of gallons of river current hit oncoming Pacific swells over Peacock Spit. Never cross without checking the bar report."
  },
  "coos-bay-or": {
    heritage: "Located on the largest natural harbor between San Francisco and Puget Sound, Coos Bay's commercial fishing fleet is concentrated at the port village of Charleston, right at the harbor mouth. Established in the late 19th century as a coastal shipping and fishing post, Charleston developed into a premier landing hub for groundfish draggers, Dungeness crabbers, and pink shrimp vessels operating on the continental shelf edge.",
    iconicFishery: "Dungeness Crab, Pacific Ocean Perch/Groundfish (Bottom Trawl), & Pink Shrimp",
    fleetProfile: "45ft–90ft steel bottom draggers, combination crab boats, and ocean albacore trollers.",
    workingDocks: "Charleston Marina Commercial Docks, Hallmark Fisheries Offload Pier, Chuck's Seafood Dock, Charleston Shipyard.",
    established: "1853 (maritime settlement); 1930s Charleston harbor development.",
    localLore: "The Charleston boat basin is protected, but the Coos Bay bar channel can develop severe breakers on the submerged North Spit. Keep vessel speed up when running the channel between the jetties."
  },
  "brookings-or": {
    heritage: "Situated just six miles north of the California border at the mouth of the Chetco River, Brookings-Harbor is Oregon's southernmost commercial port. Founded as a lumber shipping port in 1913, the harbor basin was dredged in the 1950s and quickly attracted commercial fishermen seeking quick access to productive rocky reef groundfish, Dungeness crab grounds, and summer albacore runs.",
    iconicFishery: "Dungeness Crab, Albacore Tuna, & Nearshore Live Rockfish/Lingcod",
    fleetProfile: "32ft–60ft combination crabbers/trollers and specialized live-fish trap/hook-and-line skiffs.",
    workingDocks: "Port of Brookings-Harbor Commercial Basin, Pacific Seafood Offload Hoists, Central Basin Ice Docks.",
    established: "1913 (lumber shipping); 1955 commercial boat basin dredging.",
    localLore: "Brookings enjoys the famous 'Chetco Effect'—warm offshore winds that can bring 75-degree days in mid-winter. But watch the Chetco river bar: heavy winter rains turn the river into a roaring brown torrent that sweeps sand across the entry."
  },
  "winchester-bay-or": {
    heritage: "Positioned at the mouth of the mighty Umpqua River behind the sand dunes of the Oregon Dunes National Recreation Area, Winchester Bay has sheltered commercial fishing vessels since the late 1800s. Originally supporting river salmon gillnetting and sturgeon harvests, the harbor basin at Salmon Harbor grew into a vital refuge for ocean trollers, coastal Dungeness crabbers, and sea urchin dive harvesters.",
    iconicFishery: "Dungeness Crab, Ocean Troll Salmon, & Red Sea Urchin (Dive Harvest)",
    fleetProfile: "28ft–55ft crabbers, salmon trollers, and dive vessels.",
    workingDocks: "Salmon Harbor Commercial Basin, Winchester Bay Seafood Dock, U.S. Coast Guard Basin Wharves.",
    established: "1870s (Umpqua river fisheries); 1950s Salmon Harbor basin construction.",
    localLore: "The Umpqua River bar has an expansive sand spit that shifts seasonally. Running the north jetty requires keeping your eyes peeled for sneaker swells that roll out of the northwest."
  },

  // ================= CALIFORNIA =================
  "san-diego-ca": {
    heritage: "For most of the 20th century, San Diego was celebrated worldwide as the 'Tuna Capital of the World'. Starting with Portuguese and Italian immigrant families in the early 1900s around Little Italy, San Diego revolutionized global fishing with bait-boat pole-and-line tuna fishing and later massive purse seiners with hydraulic power blocks. The fleets roamed the eastern tropical Pacific for yellowfin and skipjack, feeding enormous canneries along San Diego Bay.",
    iconicFishery: "Pacific Swordfish (Deep-Set Buoy Gear & Harpoon), California Spiny Lobster, & Bluefin Tuna",
    fleetProfile: "35ft–75ft modern swordfish buoy gear boats, coastal lobster potters, and deep-sea pelagic hook-and-line vessels.",
    workingDocks: "Tuna Harbor Commercial Pier (Fish Market Pier), Driscoll's Wharf, Point Loma Seafoods Offload Dock.",
    established: "1903 (first albacore canning); 1920s-1970s Tuna Capital golden era.",
    localLore: "The old tuna skippers still talk about the bait grounds off Coronado. Today, the swordfish harpooners climb 40-foot aluminum towers in flat calm swells, spotting 'basking' broadbills by their twin fins slicing the glass."
  },
  "san-francisco-ca": {
    heritage: "Commercial fishing in San Francisco exploded during the 1849 Gold Rush to feed hundreds of thousands of miners. Sicilian, Genoese, and Neapolitan fishermen settled around North Beach, creating Fisherman's Wharf. They designed the iconic Monterey clipper—a double-ended gasoline-powered wooden workboat with a distinctive heart-shaped stern. Generations of Italian fishing families caught Dungeness crab and Pacific salmon, founding traditions like cioppino and open-air crab cauldrons.",
    iconicFishery: "Central Coast Dungeness Crab, King (Chinook) Salmon, & San Francisco Bay Herring",
    fleetProfile: "32ft–60ft classic wooden and fiberglass combination crabbers/trollers and herring gillnet skiffs.",
    workingDocks: "Fisherman's Wharf Inner Basin (Wharf J1-J10), Pier 45 Commercial Seafood Processing Center, Hyde Street Pier.",
    established: "1850s (Gold Rush immigrant fleet); 1884 modern Fisherman's Wharf basin.",
    localLore: "Passing under the Golden Gate Bridge means running the gauntlet of the 'Potato Patch Shoal' outside Point Bonita. When a four-knot ebb tide opposes a heavy northwest swell, 15-foot breakers form across the four-fathom bank."
  },
  "monterey-ca": {
    heritage: "Immortalized in John Steinbeck's 'Cannery Row', Monterey was the sardine capital of the western hemisphere in the 1930s and 1940s. Chinese immigrants established squid drying grounds in the 1850s, followed by Sicilian purse seiners who introduced the 'lampara' net to harvest billions of Pacific sardines. Over 30 canneries processed fish day and night until the sardine stocks collapsed in the late 1940s. Today, Monterey remains a vital hub for market squid, spot prawns, and groundfish.",
    iconicFishery: "California Market Squid (Brailer/Purse Seine) & Spot Prawn (Trap)",
    fleetProfile: "45ft–80ft 'wetfish' purse seiners with high-powered halogen light boats, and 35ft–55ft spot prawn potters.",
    workingDocks: "Monterey Municipal Wharf No. 2 (Commercial Dock), Monterey Harbor Inner Basin, Del Monte Beach Anchoring Ground.",
    established: "1853 (Chinese fishing village); 1900 Sicilian lampara fleet boom.",
    localLore: "Squid boats light up Monterey Bay at night with 50,000 watts of deck lights, turning the dark Pacific into a glowing floating city. Squid spawn in the submarine Monterey Canyon shallows right outside the harbor breakwater."
  },
  "eureka-ca": {
    heritage: "Located on Humboldt Bay in the rugged redwood country of Northern California, Eureka has anchored the North Coast commercial fleet since the 1870s. Originally targeting bay salmon and oysters, Eureka's fleet evolved into deep-water bottom trawlers and high-volume Dungeness crabbers. Generations of Italian and Scandinavian fishermen built docks along Humboldt Bay, battling one of the most treacherous bar entrances on the West Coast.",
    iconicFishery: "Northern California Dungeness Crab, Dover Sole/Rockfish (Trawl), & Blackcod",
    fleetProfile: "45ft–85ft steel and wood combination crabbers/trawlers, and deep-sea sablefish longliners.",
    workingDocks: "Woodley Island Marina (Commercial Dock), Humboldt Bay Commercial Boat Basin (Landing Dock), Caito Fisheries Dock, Pacific Choice Seafood Wharf.",
    established: "1850s (settlement); 1880s commercial bay fisheries.",
    localLore: "The Humboldt Bay Bar is legendary for its deadly power. The Army Corps stone jetties funnel massive swells that break from bottom to top across the bar channel during winter storms. Many crabbers wait hours for slack water before attempting the run."
  },
  "san-pedro-ca": {
    heritage: "Centering on the Port of Los Angeles main channel, San Pedro was once home to the largest commercial fishing fleet in the United States and massive canneries like Star-Kist and Van Camp on Terminal Island. Thousands of Croatian (Dalmatian), Italian, and Japanese fishermen operated purse seiners, catching bluefin tuna, sardines, and Pacific mackerel. Today, San Pedro's historic Fishermen's Slip 73 preserves this working-class maritime heritage.",
    iconicFishery: "California Market Squid, Pacific Mackerel, & Bluefin Tuna",
    fleetProfile: "55ft–90ft purse seiners (the 'wetfish' fleet), coastal gillnetters, and lobster pot boats.",
    workingDocks: "San Pedro Commercial Slip 73 (Fishermen's Wharf), Berth 94 Processing Pier, Fish Harbor on Terminal Island.",
    established: "1893 (first fish cannery); 1930s Terminal Island cannery golden age.",
    localLore: "The San Pedro breakwater lighthouse ('Angels Gate') has guided tired purse seiners home through dense pea-soup fog for over a century. Skippers always keep a watchful eye for massive container ships throwing bow waves in the harbor fairway."
  },
  "morro-bay-ca": {
    heritage: "Sheltered behind the 576-foot volcanic monolith of Morro Rock, Morro Bay began as an abalone and oyster port in the 1920s and 1930s. Commercial abalone divers wearing heavy brass helmets and canvas suits worked the rocky coastline, landing millions of pounds of red abalone. Today, the Embarcadero supports a sustainable commercial fleet of spot prawn trappers, blackcod fishermen, albacore trollers, and Dungeness crabbers.",
    iconicFishery: "California Spot Prawn (Live-Trap), Blackcod, & Albacore Tuna",
    fleetProfile: "32ft–60ft combination trap and hook-and-line vessels, and trollers with live-well tanks.",
    workingDocks: "Morro Bay Commercial T-Piers (North and South T-Pier), Embarcadero Public Offload Hoists, Central Coast Seafood Dock.",
    established: "1870 (shipping wharf); 1940s abalone diving and commercial fishing expansion.",
    localLore: "The entrance channel next to Morro Rock can close out completely when long-period groundswells arrive from the North Pacific. Entering boats line up the range markers and ride the back of the swell to stay clear of the sandy shoals."
  },
  "crescent-city-ca": {
    heritage: "Tucked into the rugged coast just 20 miles south of the Oregon border, Crescent City is one of the most prolific Dungeness crab landing ports on the Pacific Coast. When the winter crab season opens in December, hundreds of boats stack thousands of crab pots on every square foot of dock space. The harbor made maritime history when it rebuilt a world-first tsunami-resistant inner basin with 30-foot steel pilings after devastating tsunamis in 1964 and 2011.",
    iconicFishery: "Northern California Dungeness Crab (Pot) & Ocean Pink Shrimp",
    fleetProfile: "40ft–80ft heavy steel crabbers, combination shrimp trawlers, and bottom draggers.",
    workingDocks: "Crescent City Inner Boat Basin (Tsunami-Resistant Commercial Floats), South Beach Offload Hoists, Caito Fisheries Dock, Pacific Choice Processing.",
    established: "1853 (redwood port); 1950s modern commercial crab fleet.",
    localLore: "Because of Crescent City's unique offshore bathymetry, tsunamis generated anywhere in the Pacific Basin funnel directly into the harbor. The new heavy-duty commercial docks are engineered to rise and fall 25 feet without breaking."
  },

  // ================= HAWAII =================
  "honolulu-hi": {
    heritage: "Centering on Pier 38 in Honolulu Harbor, Hawaii's commercial fishing industry is rooted in centuries of Native Hawaiian traditional offshore canoe fishing (lawai'a) combined with Japanese, Filipino, and Portuguese longline innovations. In the 1950s, the Honolulu Fish Auction was established, modeled after Tokyo's Tsukiji market. Today it is the only fresh tuna auction of its kind in the United States, receiving world-class sashimi-grade bigeye and yellowfin 'ahi landed by the federally regulated pelagic longline fleet.",
    iconicFishery: "Pelagic Longline Bigeye Tuna ('Ahi), Yellowfin Tuna, Broadbill Swordfish, & Mahimahi",
    fleetProfile: "65ft–100ft steel and fiberglass high-seas pelagic longline vessels with monofilament line shooters.",
    workingDocks: "Pier 38 Commercial Fishing Village, Pier 36 & 37 Longline Berth, United Fishing Agency Auction Floor.",
    established: "1952 (Honolulu Fish Auction founded); ancient Hawaiian maritime heritage.",
    localLore: "Auctions start at 5:30 AM sharp at Pier 38. Experienced buyers inspect the core samples of bigeye tuna using handheld flashlights, checking color, clarity, and fat content while the dock still smells of fresh saltwater and brine ice."
  },
  "hilo-hi": {
    heritage: "Nestled along Hilo Bay on the windward side of the Big Island under Mauna Kea, Hilo has supported traditional artisanal and commercial fishermen for generations. The local fleet specializes in the ancient Hawaiian 'ika-shibi' (squid and tuna night handlining) and deep-sea 'bottomfish' hook-and-line fisheries, harvesting prized snappers and groupers from steep volcanic underwater ledges plunging thousands of feet.",
    iconicFishery: "Deep-Sea Bottomfish (Onaga, Opakapaka, Ehu) & Night Handline 'Ahi (Ika-Shibi)",
    fleetProfile: "24ft–45ft custom handline skiffs, fiberglass sampans, and coastal trolling vessels.",
    workingDocks: "Radio Bay Commercial Pier, Wailoa River Small Boat Harbor, Suisan Fish Market Offload Dock.",
    established: "1907 (Suisan Company founded by Japanese and Hawaiian fishermen).",
    localLore: "Ika-shibi fishermen drift off the Hilo coast in pitch-black ocean water with underwater lights, catching small squid for bait and then dropping baited lines down into the thermocline for 200-pound yellowfin 'ahi."
  },

  // ================= GULF COAST =================
  "empire-venice-la": {
    heritage: "Situated near the terminus of the Mississippi River where the river spills into the delta marshlands and the Gulf of Mexico, Empire and Venice are the industrial heartbeat of the Gulf commercial fisheries. Empire was built on the massive menhaden ('pogy') purse seine fishery, producing millions of tons of fish meal and oil. Surrounding bayous harbor generations of Cajun, Croatian, and Vietnamese-American commercial shrimpers and oyster harvesters.",
    iconicFishery: "Gulf Menhaden (Purse Seine), Brown/White Shrimp, & Louisiana Saltwater Oysters",
    fleetProfile: "150ft–200ft steel menhaden steamers, 50ft–85ft double-rigged shrimp trawlers, and wooden/aluminum oyster luggers.",
    workingDocks: "Empire Harbor Canal Docks, Venice Marina Commercial Slips, Daybrook Fisheries Pogy Plant, Omega Protein Processing Docks.",
    established: "1880s (delta oyster camps); 1950s menhaden industrial expansion.",
    localLore: "Navigating Southwest Pass and the Empire Lock requires constant vigilance: the Mississippi River's muddy silt current meets the green Gulf tide, creating swirling boils that can shove a loaded trawler into the rock jetties."
  },
  "cameron-la": {
    heritage: "Located on Calcasieu Pass at the southwest tip of Louisiana, Cameron has been a gritty commercial fishing and shrimping bastion since the late 19th century. Positioned adjacent to fertile marsh estuaries and Calcasieu Lake, the port became famous for massive landings of Gulf brown and white shrimp, blue crab, and menhaden. Despite repeated devastation from major hurricanes (Audrey, Rita, Laura), Cameron's fishing community has continually rebuilt.",
    iconicFishery: "Gulf Brown and White Shrimp (Otter Trawl) & Gulf Blue Crab (Traps)",
    fleetProfile: "45ft–75ft steel shrimp trawlers with outrigger booms, and 24ft–35ft coastal crab pot skiffs.",
    workingDocks: "Cameron Jetties Commercial Pier, Calcasieu Pass Marine Dock, Omega Protein Cameron Wharf.",
    established: "1879 (parish seat); 1930s industrial shrimping and menhaden fleet.",
    localLore: "Calcasieu Pass carries strong tidal currents between the lake and the Gulf. Shrimpers time their runs on incoming night tides when the white shrimp ride the saline currents inshore."
  },
  "dulac-la": {
    heritage: "Located deep in the bayous of Terrebonne Parish along the Houma Navigation Canal, Dulac is an authentic Cajun and United Houma Nation commercial fishing community. The bayou is lined with family-owned shrimp docks, oyster shucking houses, and drying platforms. Generations of fishermen have worked skimmer rigs and butterfly nets in the surrounding marshes, preserving traditional French boatbuilding and maritime folkways.",
    iconicFishery: "Louisiana Estuarine White Shrimp (Skimmer Net) & Coastal Oyster Reefs",
    fleetProfile: "35ft–65ft steel and aluminum bayou skimmer boats, butterfly net luggers, and oyster dredge boats.",
    workingDocks: "Grand Caillou Bayou Docks, Houma Navigational Canal Commercial Wharves, Dulac Community Fish Docks.",
    established: "1850s (Houma Nation & Acadian settlements); 1920s motorized shrimp luggers.",
    localLore: "Skimmer net boats in Dulac run twin aluminum frames dragging in shallow marsh waters at night. Lookouts stand on the bow watching for floating marsh grass that can choke net funnels."
  },
  "port-fourchon-la": {
    heritage: "Positioned at the mouth of Bayou Lafourche directly on the Gulf of Mexico, Port Fourchon is Louisiana's southernmost port. While famed globally as a support base for offshore energy, Fourchon maintains vital commercial docks for offshore reef fish longliners, deep-water shrimp trawlers, and king mackerel hook-and-line boats that supply fresh seafood across the American South.",
    iconicFishery: "Gulf Red Snapper, Yellowedge Grouper (Reef Fish Longline), & Brown Shrimp",
    fleetProfile: "55ft–90ft steel offshore bottom longliners and deep-water freezer shrimp trawlers.",
    workingDocks: "Bayou Lafourche Commercial Basin, Commercial Fishermen's Slip, Martin Terminal Wharf.",
    established: "1960 (port commission creation); 1970s commercial fleet development.",
    localLore: "Belle Pass entrance channel has deep water but gets severe wave chop when southeast squalls blow across Timbalier Bay. Bottom longliners head out 80 miles to the deep submarine canyon drop-offs."
  },
  "galveston-tx": {
    heritage: "Once the largest port in Texas, Galveston's commercial fishing roots date to the mid-19th century when Italian and Greek immigrants began fishing Galveston Bay for oysters and Gulf finfish. In the 1920s, the discovery of offshore brown shrimp grounds sparked a massive shrimp boom, turning Galveston's waterfront into a forest of trawler outriggers. The historic Pier 19 remains one of the few active working commercial fishing wharves on the Texas coast.",
    iconicFishery: "Gulf Brown and White Shrimp, Galveston Bay Oysters, & Red Snapper",
    fleetProfile: "50ft–85ft double-rigged shrimp trawlers, private oyster dredge boats, and commercial snapper bandit-rig boats.",
    workingDocks: "Historic Pier 19 Commercial Docks, Katie's Seafood Market Dock, Pelican Island Shipyard & Marine Basin.",
    established: "1839 (port incorporation); 1920s offshore shrimp trawl boom.",
    localLore: "Galveston Bay oystering relies on private leases and public reefs. At Pier 19, pelicans crowd the pilings while unloading trawlers drop thousand-pound baskets of iced brown shrimp straight onto the docks."
  },
  "port-arthur-tx": {
    heritage: "Located on the shores of Sabine Lake near the Louisiana border, Port Arthur developed into a major commercial shrimping and crabbing port alongside its petrochemical shipping channels. The Sabine Pass connection to the Gulf provided quick access for hundreds of shrimp trawlers, many operated by Vietnamese-American families who relocated to the Gulf Coast in the late 1970s and became the backbone of the Texas shrimp fleet.",
    iconicFishery: "Gulf Shrimp (Brown and White), Blue Crab, & Sabine Lake Oysters",
    fleetProfile: "50ft–80ft steel Gulf shrimp trawlers and 24ft–32ft aluminum crab trap skiffs.",
    workingDocks: "Sabine Pass Commercial Harbor, Pleasure Island Boat Basin, Port Arthur Public Commercial Hoists.",
    established: "1895 (Arthur Stilwell port foundation); 1940s-1980s shrimp industry expansion.",
    localLore: "Sabine Pass can see dense morning sea fog rolling in from the Gulf. Trawlers sound horns and use modern radar to navigate past giant chemical tankers transiting the narrow Sabine-Neches waterway."
  },
  "brownsville-tx": {
    heritage: "Located at the southernmost tip of Texas near the mouth of the Rio Grande, the Port of Brownsville Shrimp Basin is home to the largest single concentration of offshore commercial shrimp trawlers in the United States. Established in the late 1940s, the basin was engineered to shelter hundreds of deep-water trawlers working the rich shrimping grounds off the Texas and Mexican coasts, known for landing premium frozen-at-sea Gulf brown shrimp.",
    iconicFishery: "Gulf Brown Shrimp (Deep-Water Freezer Trawl)",
    fleetProfile: "75ft–95ft steel slab-side freezer trawlers equipped with 40-foot outriggers and blast freezers.",
    workingDocks: "Brownsville Shrimp Basin Docks 1 through 6, Zimco Marine Shipyard, Trico Seafood Ice & Fuel Docks.",
    established: "1936 (deepwater channel); 1948 dedicated shrimp basin dredging.",
    localLore: "Brownsville freezer trawlers stay at sea for 30 to 45 days at a time, heading over 100 miles offshore. When the fleet returns, the basin is filled with millions of pounds of boxed frozen shrimp ready for distribution."
  },
  "pascagoula-ms": {
    heritage: "Positioned where the Pascagoula River ('The Singing River') meets the Mississippi Sound, Pascagoula has been a shipbuilding and commercial seafood center since French colonial times. Famous for its industrial menhaden processing facilities and coastal shrimping fleets, Pascagoula fishermen have harvested shrimp, oysters, and blue crabs from the rich estuarine waters of the Mississippi barrier islands for generations.",
    iconicFishery: "Gulf Menhaden, Mississippi Sound White/Brown Shrimp, & Blue Crab",
    fleetProfile: "150ft+ menhaden purse seiners and 40ft–70ft coastal shrimp trawlers.",
    workingDocks: "Pascagoula River Commercial Docks, Bayou Casotte Harbor, Omega Protein Pascagoula Plant Wharf.",
    established: "1718 (French settlement); 1930s modern commercial seafood canning.",
    localLore: "Legend says the Pascagoula River sings an eerie hum on calm summer nights. Shrimpers know that when the hum is loudest, the white shrimp are migrating through the sound toward Horn Island Pass."
  },
  "bayou-la-batre-al": {
    heritage: "Immortalized in literature and film as the 'Seafood Capital of Alabama', Bayou La Batre was founded in 1786 by French naval officer Joseph Bouzage. Nestled along a winding saltwater bayou leading to Portersville Bay and the Gulf, the town is world-renowned for wooden and steel boatbuilding (producing hundreds of shrimp trawlers and Bering Sea crabbers) and processing millions of pounds of Gulf shrimp, oysters, and crab.",
    iconicFishery: "Gulf Shrimp, Saltwater Oysters (Portersville Bay Off-Bottom Culture & Wild Reefs), & Blue Crab",
    fleetProfile: "55ft–85ft steel shrimp trawlers, oyster skiffs, and Master Boat Builders / Steiner Shipyard builds.",
    workingDocks: "Bayou La Batre City Docks, Lightning Point Commercial Harbor, Graham Seafood Docks, Deep Sea Foods Wharves.",
    established: "1786 by Joseph Bouzage.",
    localLore: "The bayou is so narrow that shrimp boats dock three and four abreast along the muddy banks. Passing vessels must keep wake to zero so as not to snap moorings or swing outriggers into overhanging live oak trees."
  },
  "apalachicola-fl": {
    heritage: "Set on Apalachicola Bay along the Florida Panhandle, Apalachicola was for over a century the source of more than 90% of Florida's wild oysters and 10% of the entire nation's supply. Traditional oystermen ('tongers') worked small wooden skiffs called 'batteaux', using long wooden scissor-tongs to cull oysters by hand from shallow reefs without damaging the fragile bay bottom, preserving a 19th-century way of life.",
    iconicFishery: "Apalachicola Bay Wild Oysters (Hand-Tonging), Blue Crab, & White Shrimp",
    fleetProfile: "18ft–24ft wooden and fiberglass oyster tonging skiffs and 35ft–55ft coastal shrimp trawlers.",
    workingDocks: "Water Street Commercial Wharves, Scipio Creek Boat Basin, 13th Street Seafood Docks, Miller's Marine Basin.",
    established: "1831 (incorporated); 1850s oyster harvesting industry.",
    localLore: "Tonging oysters takes immense shoulder power: oystermen stand balanced on the gunwales in winter winds, working 14-foot ash tongs through twelve feet of tea-colored bay water to feel for live oyster clusters."
  },
  "madeira-beach-fl": {
    heritage: "Centered around John's Pass on the Gulf barrier islands outside Tampa Bay, Madeira Beach is famously hailed as the 'Grouper Capital of the World'. Following WWII, commercial hook-and-line and bottom longline fishermen discovered prolific red grouper, gag grouper, and snapper grounds across the vast offshore limestone bottom of the Florida Middle Grounds, turning Madeira Beach into the premier reef fish port on the West Coast of Florida.",
    iconicFishery: "Gulf Red Grouper, Gag Grouper, & Yellowtail/Red Snapper (Bottom Longline/Bandit Rig)",
    fleetProfile: "40ft–65ft commercial fiberglass and steel bottom longliners with bandit reels and ice holds.",
    workingDocks: "John's Pass Boardwalk Commercial Docks, Madeira Beach Marina Commercial Slips, Don's Dock.",
    established: "1947 (incorporation); 1950s commercial reef fish longline boom.",
    localLore: "John's Pass was created by a hurricane in 1848, named after pirate John Levique. Today's grouper skippers head 100 miles northwest into the Gulf to drop baited bottom longlines along the jagged limestone breaks of the Florida Middle Grounds."
  },

  // ================= FLORIDA & SOUTH ATLANTIC =================
  "key-west-fl": {
    heritage: "At the southern terminus of the Florida Keys, Key West has a rich maritime history spanning wreck salvage, sea turtle fisheries, and sponge diving in the 19th century. In 1949, the discovery of rich pink shrimp grounds off the Dry Tortugas sparked the 'Pink Gold Rush', bringing hundreds of shrimp trawlers to Key West. Today, Key West is America's primary port for Caribbean spiny lobster caught in wooden slat traps, stone crab claws, and offshore yellowtail snapper.",
    iconicFishery: "Caribbean Spiny Lobster (Trap), Florida Stone Crab, & Pink Shrimp (Tortugas)",
    fleetProfile: "35ft–55ft fiberglass lobster/stone crab pot boats with hydraulic trap pullers, and Tortugas shrimp trawlers.",
    workingDocks: "Key West Historic Seaport (Bight Marina), Safe Harbor Commercial Docks (Stock Island), Fish House Basin.",
    established: "1822 (naval post & wrecking); 1949 Tortugas pink shrimp boom.",
    localLore: "Stock Island's Safe Harbor is the true working heart of the Key West fleet. Lobstermen head out into the turquoise shallows of Florida Bay and Hawk Channel, pulling 200 traps a day under blistering tropical sun."
  },
  "darien-ga": {
    heritage: "Situated on the Altamaha River in coastal Georgia's marsh country, Darien is the second-oldest planned city in Georgia (1736, founded by Scottish Highlanders). In the early 20th century, Darien emerged as a premier shrimp port, renowned for its fleet of wooden shrimp boats built by master local shipwrights. The historic Darien riverfront is famous for the annual 'Blessing of the Fleet', celebrating the coastal wild Georgia white shrimp.",
    iconicFishery: "Wild Georgia White and Brown Shrimp (Otter Trawl) & Blue Crab",
    fleetProfile: "45ft–75ft wood and steel shrimp trawlers with distinctive twin trawl rigs and wooden cabin houses.",
    workingDocks: "Darien Riverfront Commercial Docks, Broad Street Marina, Sapelo Sound Seafood Offload.",
    established: "1736 (Highland Scots settlement); 1910s commercial shrimp fishery.",
    localLore: "Darien trawlers must navigate the winding, serpentine bends of the Altamaha River out through Doboy Sound to the Atlantic. Low tide exposes broad mud banks where wild raccoons and eagles feed on discarded bait."
  },
  "charleston-sc": {
    heritage: "While Charleston Harbor has been a vital deepwater port since colonial times, its commercial shrimping heart beats along Shem Creek in nearby Mount Pleasant. In the 1930s, commercial shrimping expanded as diesel-powered trawlers brought in sweet Atlantic white and brown shrimp. The sight of shrimp boats tying up at Shem Creek against the marsh sunset remains one of the iconic maritime vistas of the American South.",
    iconicFishery: "Atlantic White and Brown Shrimp, Blue Crab, & Offshore Wreckfish",
    fleetProfile: "45ft–75ft wooden and steel double-rigged shrimp trawlers, and offshore deep-water bottom longliners.",
    workingDocks: "Shem Creek Commercial Docks, Geechie Seafood Dock, Mt. Pleasant Seafood Pier, Charleston Maritime Center.",
    established: "1670 (colonial seaport); 1930s Shem Creek commercial shrimping era.",
    localLore: "Charleston is the homeport for America's unique wreckfish fishery: specialized longliners run 100 miles offshore to the Charleston Bump, dropping heavy lines 1,500 feet into the Gulf Stream to harvest 40-pound deep-sea wreckfish."
  },
  "beaufort-sc": {
    heritage: "Surrounded by the Sea Islands and deep tidal channels of Port Royal Sound, Beaufort has relied on saltwater harvests since Native American shell-ring builders inhabited the marshes. Following the Civil War, freed Gullah-Geechee fishermen established subsistence and commercial fisheries for oysters, blue crab, and marsh shrimp. The Beaufort riverfront has supported family-owned packing houses and wooden trawlers for over a century.",
    iconicFishery: "Sea Island White Shrimp, Intertidal Cluster Oysters, & Blue Crab",
    fleetProfile: "35ft–60ft coastal shrimp trawlers and small aluminum bateaux for marsh oyster harvesting.",
    workingDocks: "Port Royal Commercial Seafood Docks, Beaufort Downtown Marina Commercial Slips, Factory Creek Docks.",
    established: "1711 (chartered town); 1900s commercial seafood canning.",
    localLore: "South Carolina cluster oysters grow on vertical marsh mudbanks submerged at high tide. Harvesters work at dead low water, picking clusters with small oyster axes before the six-foot tide rushes back in."
  },
  "wanchese-nc": {
    heritage: "Located at the southern tip of Roanoke Island on Pamlico Sound, Wanchese is the premier commercial fishing village on North Carolina's Outer Banks. Named after the last Werowance of the Roanoke tribe, Wanchese was settled by independent families who fished gillnets, pound nets, and haul seines in the sounds. In 1981, the state established the Wanchese Seafood Industrial Park, making it an East Coast hub for offshore trawlers, scallop boats, and longliners.",
    iconicFishery: "Summer Flounder, Blue Crab, Atlantic Croaker, & Sea Scallops",
    fleetProfile: "55ft–95ft steel offshore stern trawlers, scallop dredgers, and coastal crab shedding skiffs.",
    workingDocks: "Wanchese Seafood Industrial Park, O'Neal's Sea Harvest Docks, Moon Marine Basin, Wanchese Marina.",
    established: "1880s (fishing village); 1981 Seafood Industrial Park.",
    localLore: "Oregon Inlet is notorious as the graveyard of the Outer Banks: shifting sandbars and massive ocean breakers make running through the Bonner Bridge channel a white-knuckle test of courage in heavy northeast winds."
  },
  "beaufort-nc": {
    heritage: "Nestled along Beaufort Inlet on Core Sound, Beaufort is North Carolina's third-oldest town (1709). Long before becoming a seaside retreat, it was a major whaling station in the 18th and 19th centuries (using lookout towers on Shackleford Banks) and later the epicenter of the Atlantic menhaden reduction industry, operating massive rendering factories along the waterfront that processed billions of fish.",
    iconicFishery: "Atlantic Menhaden, Core Sound Blue Crab, & White/Brown Shrimp",
    fleetProfile: "40ft–70ft shrimp trawlers, wooden sound crab boats, and offshore charter/commercial hook-and-line vessels.",
    workingDocks: "Taylor's Creek Commercial Basin, Beaufort Marine Docks, Town Creek Marina Commercial Pier.",
    established: "1709 (town founded); 1880s menhaden processing boom.",
    localLore: "Taylor's Creek runs right in front of historic Beaufort, facing the wild horses of Rachel Carson Reserve. Commercial skippers always check the tidal rip at Fort Macon before heading out Beaufort Inlet into Onslow Bay."
  },

  // ================= MID-ATLANTIC =================
  "reedville-va": {
    heritage: "Located on the Northern Neck of Virginia where Cockrell's Creek enters the Chesapeake Bay, Reedville was founded in 1874 by Captain Elijah Reed, a Maine fisherman who recognized the incredible abundance of Atlantic menhaden. Reedville grew into one of the wealthiest towns in America per capita during the early 1900s, lining its main street with Victorian 'Millionaires' Row' mansions built by menhaden purse-seine fleet captains and factory owners.",
    iconicFishery: "Atlantic Menhaden (Purse Seine - Omega Protein) & Chesapeake Blue Crab",
    fleetProfile: "160ft–180ft steel menhaden purse-seine steamers carrying twin 40-foot aluminum purse boats, and Chesapeake crab workboats.",
    workingDocks: "Cockrell's Creek Processing Terminal, Omega Protein Processing Plant Wharf, Reedville Marine Railway.",
    established: "1874 by Capt. Elijah Reed.",
    localLore: "Menhaden fishing is a visual team sport: spotter pilots in Cessna aircraft fly low over the Chesapeake Bay, radioing school locations and surface ripples down to the steamer captains below."
  },
  "hampton-roads-va": {
    heritage: "Encompassing the confluence of the James, Nansemond, and Elizabeth Rivers with the Chesapeake Bay, Hampton Roads has been a maritime hub since 1607. Hampton's commercial seafood industry gained prominence in the late 19th century as canneries along the Hampton River packed blue crab meat and oysters. Today, it serves as a major landing center for winter crab dredgers, Atlantic sea scallop vessels, and offshore bottom trawlers.",
    iconicFishery: "Chesapeake Blue Crab (Winter Dredge & Summer Pot), Atlantic Sea Scallops, & Croaker",
    fleetProfile: "40ft–50ft traditional Chesapeake deadrise workboats and 70ft–95ft steel offshore scallop dredgers.",
    workingDocks: "Hampton River Commercial Seafood Docks, Newport News Seafood Industrial Park, Graham & Rollins Dock.",
    established: "1610 (Hampton settlement); 1880s industrial seafood canning.",
    localLore: "The classic Chesapeake 'deadrise' workboat was invented here—a wooden or fiberglass vessel with a sharp, knife-like entry at the bow flattening into a shallow V-bottom aft, perfectly designed to skim across shallow bay chop."
  },
  "ocean-city-md": {
    heritage: "While famous as a resort town, Ocean City's commercial fishing harbor is located in West Ocean City inside the sheltered basin of Isle of Wight Bay. Formed by the August 1933 Chesapeake-Potomac hurricane that punched an inlet through the barrier island, Ocean City gained instant access to the Atlantic. The commercial basin became home to a hardy fleet of bottom trawlers, black sea bass potters, and conch dredge boats.",
    iconicFishery: "Black Sea Bass (Pot), Channeled Whelk/Conch, Summer Flounder, & Horseshoe Crab",
    fleetProfile: "45ft–75ft steel and fiberglass offshore draggers and specialized commercial sea bass potters.",
    workingDocks: "West Ocean City Commercial Boat Harbor, Martin Fish Company Offload Pier, Ocean City Seafood Docks.",
    established: "1933 (Inlet created by hurricane); 1935 harbor basin development.",
    localLore: "Ocean City Inlet features a fierce five-knot ebb current that clashes with Atlantic ocean swells. Entering between the stone jetties requires keeping full engine power on the wheel to maintain steerage."
  },
  "crisfield-md": {
    heritage: "Perched on the Tangier Sound on Maryland's Eastern Shore, Crisfield proudly calls itself the 'Seafood Capital of the World'. In the late 19th century, the extension of the railroad right out over the water on timber pilings turned this tiny village into an oyster and soft-shell blue crab colossus. Crisfield is globally famous for inventing the commercial soft-shell crab shedding industry, where peeling crabs are monitored in saltwater floats until they shed their hard shells.",
    iconicFishery: "Chesapeake Blue Crab (Soft-Shell Peeler Shedding & Hard Crab Potting) & Wild Oysters",
    fleetProfile: "35ft–45ft Chesapeake deadrise workboats, crab scrapes, and shallow-draft oyster patent tongers.",
    workingDocks: "Crisfield City Dock, Somers Cove Commercial Floats, Metompkin Seafood Processing Docks, Tangier Sound Wharves.",
    established: "1866 (railroad completion); 1872 incorporated.",
    localLore: "During shedding season, crab shed floats are checked every two hours through the night. The moment a blue crab 'busts' out of its old shell, it must be removed from the water immediately before the new shell begins to harden."
  },
  "cape-may-nj": {
    heritage: "Positioned at the southern tip of the Cape May peninsula where the Atlantic Ocean meets Delaware Bay, Cape May-Wildwood is one of the largest and most valuable commercial fishing ports on the entire Atlantic seaboard. Originally a whaling station in the 1600s, the modern commercial port at Schellenger's Landing and along the harbor canal handles enormous landings of Atlantic sea scallops, loligo and illex squid, and summer flounder.",
    iconicFishery: "Atlantic Sea Scallops (Dredge), Illex & Loligo Squid, & Summer Flounder (Otter Trawl)",
    fleetProfile: "75ft–110ft steel offshore scallop vessels with double New Bedford dredges, and offshore squid freezer trawlers.",
    workingDocks: "Cape May Harbor Commercial Harbor, Lund's Fisheries Docks, Atlantic Capes Fisheries Terminal, Schellenger's Landing Pier.",
    established: "1685 (whaling settlement); 1940s modern harbor canal and cold storage.",
    localLore: "Cape May is the home of Lund's and Atlantic Capes, who run multi-day trips to Hudson Canyon 80 miles off the continental shelf edge, catching millions of pounds of squid in deep ocean waters."
  },
  "barnegat-light-nj": {
    heritage: "Located on the northern tip of Long Beach Island under the shadow of the historic 1859 'Old Barney' lighthouse, Barnegat Light has been a commercial fishing bastion for over a century. Centering on the world-renowned Viking Village commercial dock, the port is home to one of the cleanest, most decorated fleets of offshore pelagic longliners, scallop dredgers, and tilefish boats on the East Coast.",
    iconicFishery: "Pelagic Longline Swordfish/Tuna, Atlantic Sea Scallops, & Golden Tilefish",
    fleetProfile: "65ft–95ft steel and fiberglass longliners, scallopers with outrigger booms, and offshore gillnetters.",
    workingDocks: "Viking Village Commercial Fishing Dock, Barnegat Light Yacht Basin, 18th Street Commercial Wharf.",
    established: "1920s (commercial fishing village); 1970s Viking Village cooperative expansion.",
    localLore: "Barnegat Inlet was historically known as the 'Inlet of Danger' (originally named Barendegat by Dutch explorers). Even with modern south jetty rock groins, incoming vessels watch the breaker shoals along the North Bar."
  },

  // ================= NEW YORK & SOUTHERN NEW ENGLAND =================
  "montauk-ny": {
    heritage: "Situated at the eastern tip of Long Island ('The End'), Montauk evolved from an indigenous Montaukett and colonial cattle grazing outpost into a legendary offshore fishing village. In the 1920s, real estate mogul Carl Fisher dredged Lake Montauk and blasted an inlet to Block Island Sound, creating a world-class protected harbor. Montauk's commercial fleet targets deep-water golden tilefish, winter flounder, and pelagic swordfish.",
    iconicFishery: "Golden Tilefish (Bandit/Longline), Atlantic Swordfish, & Inshore Market Squid",
    fleetProfile: "40ft–75ft steel offshore trawlers, tilefish longliners, and lobster/conch trap boats.",
    workingDocks: "Lake Montauk Commercial Dock, Montauk Marine Basin Commercial Floats, Inlet Seafood Commercial Pier.",
    established: "1927 (Lake Montauk inlet cut); 1930s commercial fleet boom.",
    localLore: "Inlet Seafood at the mouth of the harbor was founded by a cooperative of six commercial fishermen. When winter gales whip Block Island Sound into a froth, tilefish boats run 90 miles south to the edge of the Atlantic shelf drop-offs."
  },
  "hampton-bays-ny": {
    heritage: "Located between the Atlantic Ocean and Shinnecock Bay on the South Shore of Long Island, Hampton Bays is home to the Shinnecock commercial fishing fleet. Created in 1931 when a storm breached the barrier beach, the Shinnecock Inlet was fortified with rock jetties, providing deep-water ocean access. The commercial docks along the inlet support a versatile fleet of sea scallopers, inshore trawlers, and lobster trap vessels.",
    iconicFishery: "Atlantic Sea Scallops, Winter Flounder, Black Sea Bass, & American Lobster",
    fleetProfile: "45ft–80ft steel and wood scallopers, coastal draggers, and lobster boats.",
    workingDocks: "Shinnecock Commercial Fishing Dock (Town of Southampton), Oakland's Commercial Pier, Inlet Ice Facility.",
    established: "1931 (Inlet creation); 1940s Shinnecock commercial basin expansion.",
    localLore: "Shinnecock Inlet is notorious for heavy breaking seas when a southerly swell pushes against an outgoing bay tide. Commercial draggers line up the jetty lights and maintain continuous throttle through the gap."
  },
  "stonington-ct": {
    heritage: "Dating to the 1650s, Stonington Borough is Connecticut's last remaining commercial fishing port. In the 19th century, Stonington was a major sealing and whaling capital, sending schooners on multi-year voyages to the South Shetlands and Antarctic waters. Today, its small but fiercely determined fleet of otter trawlers and lobstermen berths right along the historic village waterfront, fishing Fishers Island Sound and the open Atlantic.",
    iconicFishery: "Summer Flounder, Sea Scallops, American Lobster, & Squid",
    fleetProfile: "45ft–70ft wooden and steel eastern-rig and stern draggers, and lobster pot boats.",
    workingDocks: "Stonington Town Dock, Southern New England Fishermen's Association (SNEFA) Wharf, Bindloss Dock.",
    established: "1649 (town settled); 1800s whaling and sealing era.",
    localLore: "The Stonington fleet is the sole survivor of Connecticut's commercial fishing past. Every July, the town celebrates the Blessing of the Fleet, laying floral anchors on the water to honor fishermen lost at sea."
  },
  "point-judith-ri": {
    heritage: "Located in the sheltered village of Galilee within the town of Narragansett, Point Judith is celebrated as the 'Squid Capital of the East Coast'. Sheltered behind the massive stone breakwaters of the Harbor of Refuge built by the Army Corps of Engineers in the 1890s, Point Judith grew into one of the top ten commercial ports on the Atlantic, landing tens of millions of pounds of loligo squid, whiting, and groundfish.",
    iconicFishery: "Rhode Island Loligo Squid (Otter Trawl), Silver Hake (Whiting), & American Lobster",
    fleetProfile: "50ft–85ft modern steel stern trawlers, combination squid draggers, and offshore lobster potters.",
    workingDocks: "Galilee State Pier Docks 1-4, Town Dock Commercial Offload, Handrigan Seafood Pier, Point Judith Ice House.",
    established: "1890s (Harbor of Refuge breakwater construction); 1930s Galilee port development.",
    localLore: "Point Judith squid is famous worldwide for its tender texture. The squid fleet works the canyons and sounds, with boats unloading at Galilee's state piers within hours of the catch."
  },

  // ================= MASSACHUSETTS, NH & MAINE =================
  "new-bedford-ma": {
    heritage: "Once the 'Whaling Capital of the World' and the wealthiest city in America during the 19th-century heyday of Herman Melville's 'Moby-Dick', New Bedford transformed itself in the 20th century into the most lucrative commercial fishing port in the United States. Driven by the rich sea scallop grounds of Georges Bank and the Mid-Atlantic Bight, New Bedford has held the title of America's #1 commercial fishing port by value for over twenty-five consecutive years, generating over $400 million annually.",
    iconicFishery: "Atlantic Sea Scallops (Dredge) & Georges Bank Groundfish (Cod, Haddock, Yellowtail)",
    fleetProfile: "75ft–115ft heavy steel offshore scallop vessels equipped with double 15-foot dredges, and groundfish stern trawlers.",
    workingDocks: "New Bedford State Pier, Steamship Wharf, Homer's Wharf, Leonard's Wharf, Fisherman's Wharf, Fairhaven Shipyard.",
    established: "1765 (whaling boom); 1930s modern scallop and groundfish fleet.",
    localLore: "New Bedford's fleet is deeply shaped by Portuguese, Cape Verdean, and Norwegian heritage. The annual Feast of the Blessed Sacrament in New Bedford is the largest Portuguese festival in the world, celebrating the faith and bravery of the fishermen."
  },
  "gloucester-ma": {
    heritage: "Settled in 1623, Gloucester is officially America's oldest seaport. For four centuries, Gloucester was the spiritual and economic epicenter of the North Atlantic salt cod fishery. Historic wooden schooners set sail from Gloucester harbor to the perilous Grand Banks of Newfoundland and Georges Bank, with dory fishermen rowing into icy fog with handlines. Gloucester's sacrifices are immortalized by the iconic 'Man at the Wheel' statue overlooking Gloucester Harbor.",
    iconicFishery: "North Atlantic Groundfish (Haddock, Atlantic Cod, Pollock) & Northern Shrimp",
    fleetProfile: "45ft–85ft steel stern trawlers, wooden and fiberglass gillnetters, and lobster boats.",
    workingDocks: "Gloucester State Fish Pier, St. Peter's Square Commercial Basin, Jodrey State Fish Pier, Ocean Crest Seafood Dock.",
    established: "1623 (America's oldest seaport).",
    localLore: "Over 5,300 Gloucester fishermen have lost their lives at sea since 1716. Gloucester holds the St. Peter's Fiesta every June, where fishermen carry the statue of their patron saint through the cobblestone streets and compete in the Greasy Pole contest."
  },
  "chatham-ma": {
    heritage: "Positioned at the elbow of Cape Cod where Nantucket Sound meets the open Atlantic, Chatham has supported small-boat hook-and-line fishermen since colonial days. In the 1980s and 1990s, when large offshore draggers depleted groundfish stocks, Chatham's fishermen pioneered community-based fisheries management, forming the Cape Cod Commercial Fishermen's Alliance to preserve small-scale hook-and-line, dogfish, and lobster traditions.",
    iconicFishery: "Hook-and-Line Haddock and Cod, Spiny Dogfish, & American Lobster",
    fleetProfile: "32ft–45ft fiberglass small-boat hook-and-line vessels, gillnetters, and lobster pot boats.",
    workingDocks: "Chatham Fish Pier (Aunt Lydia's Cove), Stage Harbor Commercial Basin, Old Harbor Dock.",
    established: "1712 (town incorporation); 1950s Chatham Fish Pier development.",
    localLore: "Chatham Fish Pier is famous for hundreds of gray seals that congregate beneath the offload hoists, waiting for discarded fish scraps as the hook-and-line boats land their catch."
  },
  "provincetown-ma": {
    heritage: "Perched at the extreme sandy spiral tip of Cape Cod, Provincetown was the historic first landing site of the Mayflower in 1620. By the mid-19th century, Portuguese fishermen from the Azores and Lisbon settled here, transforming Provincetown into a bustling whaling and coastal drag fishery base. Provincetown's MacMillan Pier has berth space for generations of draggers, lobster boats, and day-boat scallopers.",
    iconicFishery: "Day-Boat Sea Scallops, Flounder, Haddock, & American Lobster",
    fleetProfile: "40ft–65ft steel and wood stern draggers, day scallopers, and inshore lobster boats.",
    workingDocks: "MacMillan Pier Commercial Wharf, Provincetown Harbor Basin, Fisherman's Cooperative Floats.",
    established: "1620 (Pilgrim landing); 1840s Portuguese commercial fishing boom.",
    localLore: "Provincetown's fishermen created the Portuguese Blessing of the Fleet in 1947. Decorated with hundreds of colorful flags, the entire fishing fleet parades past MacMillan Pier while the Bishop blesses each vessel for safety and good catches."
  },
  "portsmouth-nh": {
    heritage: "Located on the fast-flowing tidal waters of the Piscataqua River, Portsmouth has been a saltwater fishing and shipbuilding capital since the 1630s. The Isles of Shoals, just six miles offshore, were once the most famous cod curing station in the New World. Today, the Portsmouth commercial fishing fleet operates out of the Piscataqua River, delivering groundfish, Atlantic lobster, and bluefin tuna.",
    iconicFishery: "American Lobster, Gulf of Maine Groundfish, & Giant Bluefin Tuna (Harpoon/Rod-and-Reel)",
    fleetProfile: "35ft–55ft fiberglass Down East lobster boats and offshore groundfish gillnetters.",
    workingDocks: "Portsmouth Commercial Fish Pier, Prescott Park Commercial Slips, New Hampshire Commercial Fishing Pier.",
    established: "1630 (settlement); historic Isles of Shoals cod fisheries.",
    localLore: "The Piscataqua River has the second-fastest tidal current in North America (up to 4.5 knots). Skippers leaving the pier must navigate strong eddy lines and bridge pilings before clearing the mouth at Fort Constitution."
  },
  "portland-me": {
    heritage: "Set along Casco Bay, Portland is the commercial hub and cultural capital of Maine's maritime trade. In 1986, the city established the Portland Fish Exchange—the first display auction for whole groundfish in the United States—ensuring transparent pricing for fishermen across the Gulf of Maine. Portland's historic working waterfront along Commercial Street remains home to active lobster wharves, groundfish draggers, and processing plants.",
    iconicFishery: "Maine Lobster, Groundfish (Cod, Haddock, Pollock), & Atlantic Herring",
    fleetProfile: "35ft–50ft Downeast lobster boats, 50ft–80ft groundfish trawlers, and herring pair trawlers.",
    workingDocks: "Portland Fish Exchange Pier, Union Wharf, Widgery Wharf, Custom House Wharf, Merrill's Marine Terminal.",
    established: "1632 (settlement); 1986 Portland Fish Exchange founded.",
    localLore: "Custom House Wharf is one of the last authentic wooden-piled working wharves in New England: lobster traps are stacked ten high, bait barrels line the creosote planks, and gulls swoop over the offload scales."
  },
  "stonington-me": {
    heritage: "Located on Deer Isle in Penobscot Bay, Stonington is universally recognized as the 'Lobster Capital of the World'. Stonington consistently lands more lobster than any other single port in the United States—often exceeding 15 million pounds annually. What began as a granite quarrying town in the 19th century became an unrivaled lobstering powerhouse, home to generations of fiercely independent island fishing families.",
    iconicFishery: "American Lobster (Traditional Wire/Wood Trap)",
    fleetProfile: "36ft–46ft custom-built Downeast fiberglass lobster boats (Calvin Beal, Mitchell Cove, Duffy) powered by 800+ HP diesels.",
    workingDocks: "Stonington Municipal Fish Pier, Stonington Lobster Co-op Wharf, Greenhead Lobster Processing Dock, Island Fishermen's Wives Floats.",
    established: "1897 (town incorporation); 1900s granite and lobstering era.",
    localLore: "Stonington lobstermen are masters of fog navigation: Penobscot Bay is blanketed in pea-soup fog for weeks in summer, and skippers navigate between granite ledges and buoy strings by radar and the sound of bell buoys."
  },
  "rockland-me": {
    heritage: "Positioned on the western shore of Penobscot Bay, Rockland has been a center of coastal shipping, lime export, and seafood processing since the 1800s. In the 20th century, Rockland became famous for its sardine canneries and offshore herring seiners. Today, Rockland's deepwater harbor supports one of Maine's largest lobster fleets and hosts the annual Maine Lobster Festival, drawing seafood lovers from around the globe.",
    iconicFishery: "Maine Lobster, Atlantic Herring (Seining), & Sea Scallops",
    fleetProfile: "35ft–50ft Downeast lobster boats, herring purse seiners, and coastal scallop draggers.",
    workingDocks: "Rockland Public Commercial Landing, North End Shipyard, O'Hara Corporation Marine Pier, Joubert Lobster Dock.",
    established: "1854 (city charter); 1900s sardine canning capital.",
    localLore: "Rockland's nearly mile-long granite breakwater protects the harbor from Atlantic southeasters. Lobstermen running out past the breakwater light watch for whale spouts as minke and finback whales chase schools of herring into the bay."
  },
  "vinalhaven-me": {
    heritage: "Located on Fox Islands in the center of Penobscot Bay, fifteen miles off the Maine mainland, Vinalhaven is one of the most storied island fishing communities in the nation. Originally known for its 19th-century granite quarries that supplied stone for the Brooklyn Bridge and Cathedral of St. John the Divine, Vinalhaven transitioned entirely to lobstering. The island's Carver's Harbor supports one of the densest and most productive lobster fleets in the world.",
    iconicFishery: "Maine Lobster (Island Trap Fishery)",
    fleetProfile: "38ft–46ft heavy Downeast lobster hulls engineered for rough offshore island waters.",
    workingDocks: "Carver's Harbor Commercial Floats, Vinalhaven Fishermen's Co-op Dock, Town Wharf.",
    established: "1789 (incorporated); late 1800s granite and lobster expansion.",
    localLore: "Carver's Harbor is packed gunwale-to-gunwale with hundreds of lobster boats swinging on moorings. Island lobstermen defend their traditional 'territory lines' offshore with fierce pride."
  },
  "bar-harbor-me": {
    heritage: "Situated on the eastern shore of Mount Desert Island facing Frenchman Bay, Bar Harbor is best known as the gateway to Acadia National Park. Beneath its tourist veneer lies an authentic Downeast commercial lobster and sea urchin fleet. In the 1980s and 1990s, Bar Harbor was a hotspot for the 'Green Gold' rush—hard-hat commercial divers braving near-freezing winter waters to hand-harvest green sea urchins for Japanese sashimi markets.",
    iconicFishery: "Maine Lobster & Green Sea Urchin (Dive Harvest/Drag)",
    fleetProfile: "34ft–42ft Downeast lobster boats and sea urchin dive vessels.",
    workingDocks: "Bar Harbor Town Commercial Pier, Frenchman Bay Seafood Wharf, West Street Marina Commercial Floats.",
    established: "1796 (town founded); 1900s coastal fishing and lobstering.",
    localLore: "Frenchman Bay is dotted with granite islands and extreme tidal currents. In sub-zero winter temperatures, sea smoke rises off the bay like dry ice, and lobster crews work on iced-over decks with safety lines."
  },
  "jonesport-me": {
    heritage: "Located along Moosabec Reach on the rugged Down East coast of Washington County, Jonesport and neighboring Beals Island are revered as the birthplace of the modern Downeast lobster boat. Legendary master boatbuilders like Will Frost designed the low-slung, sleek wooden lobster hulls that could outrun any other craft in rough Atlantic seas. Today, Jonesport remains home to generations of lobstermen and the famous annual Moosabec World's Fastest Lobster Boat Races.",
    iconicFishery: "Downeast Maine Lobster & Softshell Clams",
    fleetProfile: "35ft–45ft custom Downeast lobster race-boats and working pot boats (Beals Island builds, Osmond Beal, Jonesport hulls).",
    workingDocks: "Moosabec Reach Commercial Docks, Jonesport Municipal Pier, Beals Island Co-op Pier, Look's Seafood Wharf.",
    established: "1832 (town incorporation); 1910s invention of the modern lobster boat.",
    localLore: "Every Fourth of July weekend, Jonesport transforms for the lobster boat races: working fishermen strip off trap cages, hook up 1,200 HP racing engines, and race down Moosabec Reach at over 50 knots to claim bragging rights."
  },

  // ================= GREAT LAKES =================
  "traverse-city-mi": {
    heritage: "Set at the foot of Grand Traverse Bay on northern Lake Michigan, Traverse City has a commercial freshwater fishing tradition dating to the Ottawa and Chippewa (Anishinaabe) tribes who harvested whitefish with spear and birchbark canoe. In the late 19th century, commercial gillnetters and trap-netters supplied fresh lake whitefish and trout to Chicago and Detroit by schooner and rail, a legacy carried on by tribal and multi-generational family commercial fishers.",
    iconicFishery: "Lake Michigan Lake Whitefish (Trap Net & Gillnet) & Lake Trout",
    fleetProfile: "36ft–50ft steel commercial trap net tugs with enclosed cabins, and open aluminum lifting skiffs.",
    workingDocks: "Clinch Park Commercial Basin, Grand Traverse Bay Tribal Commercial Docks, Carlson's Fishery Wharf.",
    established: "1852 (settlement); 1870s commercial whitefish tug fleet.",
    localLore: "Lake Michigan's trap-net tugs feature unique enclosed steel turtleback houses that protect the crew from sub-zero winter spray and pack ice while hauling nets through winter openings."
  },
  "green-bay-wi": {
    heritage: "Positioned at the mouth of the Fox River where it flows into the bay of Green Bay on Lake Michigan, this port is the cradle of Wisconsin's commercial fishing history. Established as a French trading post in the 1600s, commercial fishing flourished in the 19th century, targeting lake sturgeon, yellow perch, and lake whitefish. Family-owned smokehouses and commercial trap netters have maintained this freshwater heritage through changing ecological regimes.",
    iconicFishery: "Lake Whitefish & Yellow Perch (Commercial Trap Net)",
    fleetProfile: "40ft–55ft enclosed Great Lakes fish tugs and aluminum open trap net skiffs.",
    workingDocks: "Fox River Commercial Harbor, Green Bay Yachting Club Commercial Slips, Suamico River Fish Docks.",
    established: "1634 (Jean Nicolet post); 1860s commercial Great Lakes fishing.",
    localLore: "Commercial tugs in Green Bay often work through winter ice, using reinforced steel bows to break paths out into the frozen bay where whitefish school beneath the shelf ice."
  }
};

const output = `// Commercial Fishing Harbor History & Fleet Profiles
// Curated maritime history, signature fisheries, active fleet classifications, and working docks for US commercial fishing harbors.

export interface HarborHistoryDetail {
  heritage: string;
  iconicFishery: string;
  fleetProfile: string;
  workingDocks: string;
  established: string;
  localLore: string;
}

export const harborHistories: Record<string, HarborHistoryDetail> = ${JSON.stringify(harborData, null, 2)};

/**
 * Returns the rich commercial fishing history for a given harbor ID.
 * If unkeyed, provides an authentic synthesized fallback profile.
 */
export function getHarborHistory(harborId: string): HarborHistoryDetail {
  if (harborHistories[harborId]) {
    return harborHistories[harborId];
  }

  // Synthesized fallback for custom or unkeyed harbors
  return {
    heritage: "A working American commercial fishing harbor steeped in multi-generational maritime traditions, where local family vessels brave coastal waters to land fresh seafood for domestic and international markets.",
    iconicFishery: "Regional Groundfish, Coastal Crustaceans, & Seasonal Pelagics",
    fleetProfile: "Commercial trawlers, combination pot boats, longliners, and hook-and-line skiffs.",
    workingDocks: "Municipal commercial piers, public hoist wharves, flake ice stations, and offload elevators.",
    established: "Historic coastal commercial fishing era.",
    localLore: "Local captains navigate by coastal depth soundings, keeping a sharp eye on changing tides and offshore bar reports before clearing the harbor breakwater."
  };
}
`;

fs.writeFileSync('src/harborHistories.ts', output, 'utf8');
console.log('src/harborHistories.ts generated successfully with ' + Object.keys(harborData).length + ' harbors.');
