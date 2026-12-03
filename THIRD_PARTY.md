# Third-party services, data and licences

Dockline's own code is [MIT licensed](LICENSE). This page covers what is **not** ours: services the site talks
to, information shipped inside the code, and the licences of the libraries it uses. If you run your own copy,
you are responsible for following these terms.

## Services the site contacts

| Service | Used for | Where |
| --- | --- | --- |
| Esri (ArcGIS Online) | Map tiles (street and satellite) | The visitor's browser |
| National Weather Service (api.weather.gov) | Active weather alerts at a harbor, on the Docks Map | Fetched and cached by the server |
| NOAA National Data Buoy Center | Latest wind and wave readings from nearby buoys, on the Docks Map | Fetched and cached by the server |
| NOAA CO-OPS and NOAA charts | Tide predictions and the nautical chart overlay | The visitor's browser |
| NOAA CO-OPS tidal currents | Predicted current speed and turning times at the nearest stations | Fetched and cached by the server |
| Open-Meteo | Weather and wave data | The visitor's browser |
| Google Fonts | Fonts | The visitor's browser |
| cdnjs (Cloudflare) | Map marker images | The visitor's browser |
| Unsplash | Photos on built-in example listings only | The visitor's browser |
| ADF&G, Google News RSS | News and alert cards | Fetched and cached by the server |
| Google Maps | Only when someone clicks an "open in Google Maps" link | A link |
| AISStream.io | Live vessel positions on the Docks Map. Optional: needs a free key, and is off without one | Fetched and relayed by the server (the key never reaches the browser) |
| MarineTraffic | Links only, from the Docks Map's vessel traffic view | A link |
| NOAA Office of Coast Survey | The Locker's Coast Pilot downloads (links to NOAA's own PDF files, never copied here) | A link |

Each has its own terms, rate limits and rules about commercial use and attribution. Open-Meteo's free service,
for example, is for non-commercial use, and Esri's free basemap tiles have usage conditions. **Check them before
running a commercial or high-traffic site**, and swap in a provider you have a licence for if needed. The
visitor's browser contacts these directly, so they can see visitors' IP addresses. The Privacy page says so.

Nothing needs an API key to run. The one optional key is `AISSTREAM_API_KEY` for live vessel positions. AISStream is a free beta service with no uptime guarantee, a limit on connections per account and, from September 2026, per-user bandwidth limits, so `AIS_REGIONS` can narrow what the server listens to. No usage data is sent to anyone by the server except the news fetches, and the AISStream connection when a key is set (the server sends only the key and the areas it listens to).

## Information that ships with the code

- **Crew licensing** (`src/crewLicensing.ts`): who needs a license to work as a deckhand, state by state. This is the
  part that has been **checked against each agency's own pages**, on the date shown in each entry. Where the agency's
  pages did not make the answer clear, the entry says "not clear, ask the agency" instead of guessing. Fee amounts are
  not stored (they change yearly, and some agencies publish two different numbers); each entry links to the fee page.
- **Alaska fisheries** (`src/alaskaFisheries.ts`, 17 entries): **checked** against ADF&G's current regulation booklets and
  the federal groundfish rules (50 CFR 679.23), on the date and with the section shown on each entry. The check found many
  errors in the earlier text (for example Chignik seine length, Kodiak season start, Southeast sea cucumber season, Cook Inlet
  net depth, and the Bering Sea pollock A season end date), and those entries were rewritten. Anything the sources did
  not say was removed rather than kept. Seasons that ADF&G sets each year show no dates.
- **Washington fisheries** (`src/washingtonFisheries.ts`, 14 entries): **checked** against the Washington Administrative Code
  (Title 220, published by the Legislature, sections cited on each entry) and, for halibut, whiting and albacore, the federal rules
  at 50 CFR 300 and 660. The check found errors in the earlier text: for example the herring dates were closures, not an
  open season, the Puget Sound spot shrimp pulling hours were wrong, and several fixed seasons are really set by emergency
  rule each year. Open-period tables in the salmon rules are replaced every season, so those entries give no dates.
- **Oregon fisheries** (`src/oregonFisheries.ts`, 10 entries): **checked** against the Oregon Administrative Rules, chapter 635
  (Secretary of State's site, divisions 3 to 6, rule numbers cited on each entry) and, for whiting and albacore, the federal rules at
  50 CFR 660. Nearshore trip limits and the halibut rule are temporary rules replaced each year, and ocean salmon seasons come
  from the Pacific Fishery Management Council each April, so those entries give no dates or limits. The earlier ghost shrimp
  entry was dropped because no commercial rule for it was found.
- **California fisheries** (`src/californiaFisheries.ts`, 16 entries): **checked** against Title 14 of the California Code of
  Regulations (chapter 6, read in the Legal Information Institute's copy, because the state's own copy refuses automated
  requests) and CDFW's own "Calendar of Commercial Fishing Open Seasons". Dungeness crab season dates come from that calendar,
  because the Fish and Game Code could not be read; the crab size and sex limits are therefore left out. The coonstripe shrimp
  entry is left out because the regulation text and the calendar give different dates. The earlier swordfish season dates, the
  market squid tonnage and the halibut gillnet claim were not supported and were removed.
- **Hawaii fisheries** (`src/hawaiiFisheries.ts`, 9 entries): **checked** against DAR's own PDFs of the Hawaii Administrative Rules,
  Title 13 (marked "unofficial copy" by DAR, so confirm before relying on a number) and, for the longline fishery, 50 CFR 665.
  The check found the Kona crab season was a month off (the rule closes May through September), and the bottomfish season dates
  and the monchong entry were not supported and were removed.
- **Gulf states** (`src/texasFisheries.ts`, `louisianaFisheries.ts`, `mississippiFisheries.ts`, `alabamaFisheries.ts`,
  `floridaFisheries.ts`; 9, 7, 9, 7 and 9 entries): **checked** against each state's administrative code (Texas Administrative
  Code Title 31, chapters 57 and 58; Louisiana Administrative Code Title 76, Part VII; Mississippi Administrative Code Title 22;
  Alabama Administrative Code Chapter 220-3; Florida Administrative Code Division 68B) and the federal rules where the states
  adopt them. The code was read in the Legal Information Institute's copies, because the states' own sites refuse automated
  requests. Shrimp seasons in Louisiana, Mississippi and Alabama, and oyster seasons in Louisiana and Mississippi, are set
  by statute or announcement rather than in the code, so those entries say so. The earlier stone crab entries for Texas,
  Louisiana, Mississippi and Alabama, and several menhaden, crawfish and flounder gigging entries, were dropped because no
  rule supports them. Texas's summer Gulf shrimp closure and Florida's regional shrimp closures are in the entries.
- **Atlantic states** (`georgiaFisheries.ts`, `southCarolinaFisheries.ts`, `northCarolinaFisheries.ts`, `virginiaFisheries.ts`,
  `marylandFisheries.ts`, `delawareFisheries.ts`, `newJerseyFisheries.ts`, `newYorkFisheries.ts`, `connecticutFisheries.ts`,
  `rhodeIslandFisheries.ts`, `massachusettsFisheries.ts`, `newHampshireFisheries.ts`, `maineFisheries.ts`; 5 to 8 entries each):
  **checked** against each state's administrative code, read in the Legal Information Institute's copies, and for South Carolina
  and Connecticut also the state statutes on the legislature's sites, because those states keep most of their rules in statute.
  North Carolina, Maryland, New York and New Jersey leave many seasons and limits to proclamations or notices, so those
  entries say so and give only what the rule fixes. The crab pot season end in New Jersey (the old text said December 15, the rule
  says December 4), the Connecticut lobster closure, and the Maine shrimp closure are among the things the check settled.
  Several earlier entries (for example sea scallop fleets, groundfish, bluefin tuna and some menhaden seasons) were dropped
  because no state rule supports them; they are governed by federal rules that this app does not summarize.
- **All 23 states are now checked.** None of the fishery text is an unverified overview any more.

If you find an error, open an issue or a pull request that names the source (an agency page or notice).

## Dependency licences

All libraries are installed from npm and are not copied into this repository. Direct runtime dependencies and their
licences, as published:

- MIT: React, React DOM, React Router, Express, Vite, Tailwind CSS, Framer Motion, better-sqlite3, cheerio, date-fns,
  clsx, tailwind-merge, react-markdown, tsx
- BSD-2-Clause: Leaflet, dotenv
- ISC: lucide-react
- MIT-0: nodemailer

The maps use Leaflet directly (BSD-2-Clause), through a small set of React wrappers in `src/components/leaflet.tsx`.
The app used to depend on `react-leaflet`, which is under the Hippocratic License 2.1 (an "ethical source" licence that is not
on the Open Source Initiative's approved list), and it was removed for that reason.

Build tools such as TypeScript (Apache-2.0) and lightningcss (MPL-2.0) are used to build the app and are not part of
what visitors download.

To check the full list yourself: `npx license-checker --production --summary`.

## Logo

`public/logo.png` is the Dockline logo.
