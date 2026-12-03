// Unit tests that need no emulator or network. Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseFeed, isFeedId, FEEDS } from '../server/feeds';
import { settle, splitCents, parseMoney, parseNumber, money } from '../src/lib/settlement';
import { facilityMapsUrl, facilityQuery, mapsSearchUrl } from '../src/lib/maps';
import { withSamples, jobs, crewProfiles, loopPosts, preloadedRegulations, harbors } from '../src/data';
import { verifiedCrewLicensing } from '../src/crewLicensing';
import { harborTideStations } from '../src/harborTideStations';
import { seasonOutlook, validDate, licenseUrgency, todayUtc } from '../server/reminders';
import { createCurrents, parseEvents, readNow, interpolateNow, summarize } from '../server/currents';
import { harborCurrentStations } from '../src/harborCurrentStations';
import { sunTimes, moon, localDay } from '../src/lib/sun';
import { distanceNm, bearingDeg, formatDM, formatPosition, parseCoordinates, nearestTo, niceScaleNm, formatHours, compassPoint } from '../src/lib/geo';
import { createMarine, parseAlerts, parseLatestObs, parseStations, nearestBuoys, ringPoints } from '../server/marine';
import { createAis, parseAisMessage, REGIONS, FISHING_TYPE } from '../server/ais';
import { openDb } from '../server/db';
import { OFFSHORE_FISHING_GROUNDS } from '../src/fishingGrounds';
import { alaskaFisheries } from '../src/alaskaFisheries';
import { washingtonFisheries } from '../src/washingtonFisheries';
import { oregonFisheries } from '../src/oregonFisheries';
import { californiaFisheries } from '../src/californiaFisheries';
import { hawaiiFisheries } from '../src/hawaiiFisheries';
import { texasFisheries } from '../src/texasFisheries';
import { louisianaFisheries } from '../src/louisianaFisheries';
import { mississippiFisheries } from '../src/mississippiFisheries';
import { alabamaFisheries } from '../src/alabamaFisheries';
import { floridaFisheries } from '../src/floridaFisheries';
import { georgiaFisheries } from '../src/georgiaFisheries';
import { southCarolinaFisheries } from '../src/southCarolinaFisheries';
import { northCarolinaFisheries } from '../src/northCarolinaFisheries';
import { virginiaFisheries } from '../src/virginiaFisheries';
import { marylandFisheries } from '../src/marylandFisheries';
import { delawareFisheries } from '../src/delawareFisheries';
import { newJerseyFisheries } from '../src/newJerseyFisheries';
import { newYorkFisheries } from '../src/newYorkFisheries';
import { connecticutFisheries } from '../src/connecticutFisheries';
import { rhodeIslandFisheries } from '../src/rhodeIslandFisheries';
import { massachusettsFisheries } from '../src/massachusettsFisheries';
import { newHampshireFisheries } from '../src/newHampshireFisheries';
import { maineFisheries } from '../src/maineFisheries';
import { coastPilots } from '../src/coastPilots';
import { lockerContent } from '../src/lockerContent';
import { normalizeHttpUrl } from '../src/lib/utils';
import { friendlyError } from '../src/lib/errors';
import { ApiError } from '../src/lib/api';

// ---------------------------------------------------------------- feed parsing (real feed shapes)
const ADFG = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:dc="http://purl.org/dc/elements/1.1/" version="2.0"><channel><title>ADFG</title>
  <item>
    <title>Southeast Alaska Commercial Dungeness Crab Fall Season Closure</title>
    <link>http://www.adfg.alaska.gov/static/applications/dcfnewsrelease/1843172767.pdf</link>
    <description>Commercial Fisheries News - Southeast Alaska Commercial Dungeness Crab Fall Season Closure</description>
    <pubDate>Tue, 27 Oct 2026 17:00:00 GMT</pubDate>
  </item>
  <item><title></title><link>http://x.test/empty-title</link></item>
</channel></rss>`;

const GNEWS = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel>
  <item><title>Teen rescued from overturned boat - ABC News</title>
  <link>https://news.google.com/rss/articles/abc?oc=5</link>
  <pubDate>Tue, 27 Oct 2026 11:19:27 GMT</pubDate>
  <description>&lt;a href="x"&gt;Teen rescued&lt;/a&gt;</description>
  <source url="https://abcnews.go.com">ABC News</source></item></channel></rss>`;

const BLOG = `<?xml version="1.0"?><rss xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:content="http://purl.org/rss/1.0/modules/content/" version="2.0"><channel>
  <item><title>Gear talk</title><link>https://blog.test/gear</link><dc:creator><![CDATA[Pat Cooney]]></dc:creator>
  <pubDate>Mon, 18 Mar 2024 21:56:18 +0000</pubDate>
  <description><![CDATA[<p>short</p>]]></description>
  <content:encoded><![CDATA[<p>Hi</p><img src="https://img.test/a.jpg" alt="">]]></content:encoded></item>
  <item><title>With media</title><link>https://blog.test/m</link>
  <enclosure url="https://img.test/enc.png" type="image/png" length="1"/></item></channel></rss>`;

test('feeds: ADFG items parse, dates become ISO, empty titles are skipped', () => {
  const items = parseFeed(ADFG);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'Southeast Alaska Commercial Dungeness Crab Fall Season Closure');
  assert.equal(items[0].pubDate, '2026-10-27T17:00:00.000Z');
  assert.match(items[0].link, /1843172767\.pdf$/);
  assert.equal(items[0].author, null);
});

test('feeds: Google News keeps the publisher in `source`', () => {
  const [item] = parseFeed(GNEWS);
  assert.equal(item.source, 'ABC News');
  assert.equal(item.title, 'Teen rescued from overturned boat - ABC News');
});

test('feeds: author comes from dc:creator and the thumbnail from the body or an image enclosure', () => {
  const [a, b] = parseFeed(BLOG);
  assert.equal(a.author, 'Pat Cooney');
  assert.equal(a.thumbnail, 'https://img.test/a.jpg');
  assert.equal(b.thumbnail, 'https://img.test/enc.png');
});

test('feeds: only allowlisted ids are accepted (no open proxy, no prototype keys)', () => {
  for (const id of Object.keys(FEEDS)) assert.ok(isFeedId(id));
  for (const bad of ['', 'nope', 'http://example.com', '__proto__', 'constructor', 'toString', 'hasOwnProperty']) {
    assert.equal(isFeedId(bad), false, bad);
  }
  assert.ok(Object.values(FEEDS).every((u) => u.startsWith('https://')));
});

test('feeds: garbage input yields no items instead of throwing', () => {
  assert.deepEqual(parseFeed('not xml at all'), []);
  assert.deepEqual(parseFeed(''), []);
});

// ---------------------------------------------------------------- built-in example content
test('samples: shown only while there are fewer than `min` real items, never duplicated', () => {
  const real = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `real-${i}` }));
  const samples = [{ id: 's1' }, { id: 's2' }];
  assert.deepEqual(withSamples(real(0), samples).map((x) => x.id), ['s1', 's2']);
  assert.deepEqual(withSamples(real(2), samples).map((x) => x.id), ['real-0', 'real-1', 's1', 's2']);
  assert.deepEqual(withSamples(real(3), samples).map((x) => x.id), ['real-0', 'real-1', 'real-2']);
  assert.deepEqual(withSamples([{ id: 's1' }], samples).map((x) => x.id), ['s1', 's2']);
});

test('samples: every built-in listing, profile and post is flagged as an example', () => {
  for (const list of [jobs, crewProfiles, loopPosts] as { id: string; isSample?: boolean }[][]) {
    assert.ok(list.length > 0);
    assert.ok(list.every((x) => x.isSample === true), 'unflagged example found');
  }
});

test('samples: examples do not name real people or organisations', () => {
  const text = JSON.stringify([jobs, crewProfiles, loopPosts]);
  for (const real of ['Sig Hansen', 'Northwestern', 'Phil Harris', 'Cornelia Marie', 'Port Authority']) {
    assert.ok(!text.includes(real), `${real} should not appear in example data`);
  }
});

// ---------------------------------------------------------------- links
test('links: only http(s) survive normalisation', () => {
  assert.equal(normalizeHttpUrl('example.com/x'), 'https://example.com/x');
  assert.equal(normalizeHttpUrl('javascript:alert(1)'), null);
  assert.equal(normalizeHttpUrl('data:text/html,hi'), null);
});

// ---------------------------------------------------------------- error messages
test('errors: messages from our own server pass through, with safe wording for the generic cases', () => {
  assert.equal(friendlyError(new ApiError(409, 'email_taken', 'That email already has an account. Sign in instead.')), 'That email already has an account. Sign in instead.');
  assert.match(friendlyError(new ApiError(401, 'sign_in_required', 'Please sign in.')), /sign in/i);
  assert.match(friendlyError(new ApiError(429, 'rate_limited', 'Too many requests.')), /wait a few minutes/i);
  assert.match(friendlyError(new ApiError(500, 'server_error', 'raw internals')), /our side/);
});

test('errors: unknown failures never leak raw text', () => {
  const generic = friendlyError(new Error('TypeError: x is not a function at Object.<anonymous>'));
  assert.equal(generic, 'Something went wrong. Please try again.');
  assert.equal(friendlyError(null), 'Something went wrong. Please try again.');
});

// ---------------------------------------------------------------- shipped fishing information
// The app must not state things it has not checked. These tests keep the checked parts checked and the rest free of
// the kinds of claims that go stale: fees, fines, year-stamped seasons and quotas.
test('crew licensing: every state is covered, cites its agency page, and says when it was checked', () => {
  assert.deepEqual(Object.keys(verifiedCrewLicensing).sort(), Object.keys(preloadedRegulations).sort());
  for (const [state, c] of Object.entries(verifiedCrewLicensing)) {
    assert.match(c.howToApplyUrl, /^https:\/\//, `${state} needs an https agency page`);
    assert.match(c.checkedOn, /^\d{4}-\d{2}-\d{2}$/, `${state} needs a checkedOn date`);
    assert.ok(c.coverageRules.length > 60, `${state} needs a real summary`);
    if (c.licenseType === 'Varies - Confirm With Agency') assert.equal(c.required, null, `${state}: unclear means we claim nothing`);
    assert.ok(!/\$\s?\d/.test(c.coverageRules), `${state}: fees go behind a link, not in the text`);
  }
});

test('regulations: no year-stamped seasons, quotas, fees or fines baked into the data', () => {
  for (const [state, r] of Object.entries(preloadedRegulations)) {
    assert.ok(r.department.websiteUrl.startsWith('https://'), `${state} agency link`);
    for (const f of r.fisheries) {
      assert.ok(!/20\d\d/.test(f.season), `${state} / ${f.species}: season has a year in it (${f.season})`);
      assert.ok(!/\bTAC\b|\d\.\d+M lb/.test(`${f.description} ${f.limitations ?? ''}`), `${state} / ${f.species}: quotas change every season`);
    }
    for (const n of r.department.importantNotices) assert.ok(!/\bTAC\b|\$\d/.test(n), `${state}: notices must not carry quotas or prices`);
  }
});

test('harbors: coordinates are on the US coast and nothing unverifiable (buyers, capacities) is listed', () => {
  assert.equal(new Set(harbors.map((h) => h.id)).size, harbors.length, 'unique ids');
  for (const h of harbors) {
    const [lat, lon] = h.coordinates;
    assert.ok(lat > 18 && lat < 72 && lon < -60 && lon > -180, `${h.id} coordinates look wrong`);
    assert.equal((h as { processors?: unknown }).processors, undefined, `${h.id}: company names go stale; leave them out`);
    for (const f of Object.values(h.facilities ?? {}).flat()) assert.ok(!/\(\d+\s?t(\/day)?\)/i.test(f), `${h.id}: capacities are not checked (${f})`);
  }
});

for (const [state, list, min] of [['Alaska', alaskaFisheries, 15], ['Washington', washingtonFisheries, 12], ['Oregon', oregonFisheries, 9], ['California', californiaFisheries, 14], ['Hawaii', hawaiiFisheries, 8], ['Texas', texasFisheries, 8], ['Louisiana', louisianaFisheries, 7], ['Mississippi', mississippiFisheries, 8], ['Alabama', alabamaFisheries, 7], ['Florida', floridaFisheries, 9], ['Georgia', georgiaFisheries, 5], ['South Carolina', southCarolinaFisheries, 6], ['North Carolina', northCarolinaFisheries, 6], ['Virginia', virginiaFisheries, 6], ['Maryland', marylandFisheries, 7], ['Delaware', delawareFisheries, 8], ['New Jersey', newJerseyFisheries, 7], ['New York', newYorkFisheries, 7], ['Connecticut', connecticutFisheries, 6], ['Rhode Island', rhodeIslandFisheries, 6], ['Massachusetts', massachusettsFisheries, 7], ['New Hampshire', newHampshireFisheries, 7], ['Maine', maineFisheries, 7]] as const) {
  test(`${state} fisheries: each entry cites the rule it was read from, and nothing is left half-written`, () => {
    assert.ok(list.length >= min);
    for (const f of list) {
      assert.match(f.source?.url ?? '', /^https:\/\//, `${f.species} needs a source link`);
      assert.match(f.checkedOn ?? '', /^\d{4}-\d{2}-\d{2}$/, `${f.species} needs a checkedOn date`);
      for (const text of [f.season, f.description, f.limitations ?? '', f.reportingRequirements ?? '']) {
        assert.ok(!/xxx|TODO|\?\?/i.test(text), `${f.species} has placeholder text`);
      }
      assert.equal(f.peakMonths, undefined, `${f.species}: peak months have no source, so none are claimed`);
      assert.ok(!/\b20[2-9]\d\b/.test(f.season), `${f.species}: a year-stamped season goes stale`);
    }
  });
}

test('fisheries: every state in the app has only sourced, dated entries', () => {
  assert.equal(Object.keys(preloadedRegulations).length, 23);
  for (const [state, r] of Object.entries(preloadedRegulations)) {
    assert.ok(r.fisheries.length >= 5, `${state}: too few fisheries`);
    for (const f of r.fisheries) {
      assert.match(f.source?.url ?? '', /^https:\/\//, `${state} / ${f.species}: needs a source link`);
      assert.match(f.checkedOn ?? '', /^\d{4}-\d{2}-\d{2}$/, `${state} / ${f.species}: needs a checkedOn date`);
    }
  }
});

test('Coast Pilots: ten volumes, each linking straight to NOAA', () => {
  assert.deepEqual(coastPilots.map((p) => p.volume).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  for (const p of coastPilots) {
    assert.match(p.url, new RegExp(`^https://nauticalcharts\\.noaa\\.gov/publications/coast-pilot/files/cp${p.volume}/CPB${p.volume}_WEB\\.pdf$`));
    assert.ok(p.title.length > 8);
  }
});

test('The Locker: every point, word and resource names an https source', () => {
  const sources = [
    ...lockerContent.modules.flatMap((m) => m.items.map((i) => i.source.url)),
    ...lockerContent.glossary.map((g) => g.source.url),
    ...lockerContent.resources.map((r) => r.url),
  ];
  for (const url of sources) assert.match(url, /^https:\/\//);
  for (const m of lockerContent.modules) for (const i of m.items) {
    assert.ok(i.heading.length > 2 && i.body.length > 20, `${m.id}: empty item`);
    assert.ok(!/TODO|xxx/i.test(i.body), `${m.id}: placeholder text`);
  }
});

test('map: every harbor has a NOAA tide station within 30 nm or is a Great Lakes harbor, and the station ids are real-looking', () => {
  const lakes = new Set(['MI', 'WI']);
  for (const h of harbors) {
    const st = harborTideStations[h.id];
    if (!st) { assert.ok(lakes.has(h.state), `${h.id} has no tide station and is not on the Great Lakes`); continue; }
    assert.match(st.id, /^\d{7}$/, `${h.id} station id`);
    assert.ok(st.distanceNm >= 0 && st.distanceNm <= 30, `${h.id} station is ${st.distanceNm} nm away`);
    assert.ok(st.name.length > 2);
  }
  for (const id of Object.keys(harborTideStations)) assert.ok(harbors.some((h) => h.id === id), `${id} is not a harbor`);
});

test('map: fishing areas carry a place and a species line only, with sane coordinates', () => {
  assert.ok(OFFSHORE_FISHING_GROUNDS.length >= 5);
  const ids = new Set<string>();
  for (const g of OFFSHORE_FISHING_GROUNDS) {
    assert.ok(!ids.has(g.id), `duplicate ${g.id}`); ids.add(g.id);
    assert.ok(g.lat > 15 && g.lat < 72 && g.lon < -60 && g.lon > -180, `${g.id} coordinates`);
    assert.ok(g.targetSpecies.length > 3);
    assert.deepEqual(Object.keys(g).sort(), ['id', 'lat', 'lon', 'name', 'region', 'targetSpecies', 'zoom'], 'no unsourced season, fleet or hazard fields');
  }
});

test('map: markers are never the stock Leaflet pin', async () => {
  const fs = await import('node:fs');
  const map = fs.readFileSync(new URL('../src/pages/Map.tsx', import.meta.url), 'utf8');
  for (const m of map.matchAll(/<Marker\b/g)) assert.ok(map.slice(m.index, m.index! + 250).includes('icon='), 'every Marker passes an icon');
  assert.ok(!map.includes('wikipedia.org'), 'no lookup of images that can show the wrong place');
});

// ======================================================================== AIS feed
const position = (mmsi: string, lat: number, lon: number, extra: Record<string, unknown> = {}) => ({
  MessageType: 'PositionReport', MetaData: { MMSI: Number(mmsi), ShipName: 'F/V TEST@@@' },
  Message: { PositionReport: { UserID: Number(mmsi), Latitude: lat, Longitude: lon, Sog: 6.2, Cog: 123.4, TrueHeading: 511, ...extra } },
});
const staticData = (mmsi: string, type: number, name = 'ARCTIC DAWN') => ({
  MessageType: 'ShipStaticData', MetaData: { MMSI: Number(mmsi), ShipName: name }, Message: { ShipStaticData: { UserID: Number(mmsi), Name: name, Type: type } },
});

test('ais: messages are parsed, and "not available" values are dropped', () => {
  const p = parseAisMessage(position('366123456', 57.79, -152.41));
  assert.deepEqual(p && p.kind === 'position' && [p.mmsi, p.lat, p.lon, p.sog, p.cog, p.heading, p.name], ['366123456', 57.79, -152.41, 6.2, 123.4, null, 'F/V TEST']);
  assert.equal(parseAisMessage(position('366123456', 91, 181)), null, 'AIS uses 91 and 181 for "no position"');
  assert.equal(parseAisMessage(position('123', 57, -152)), null, 'a MMSI has nine digits');
  const st = parseAisMessage(staticData('366123456', 30));
  assert.deepEqual(st && st.kind === 'static' && [st.mmsi, st.shipType, st.name], ['366123456', 30, 'ARCTIC DAWN']);
  const b = parseAisMessage({ MessageType: 'StaticDataReport', MetaData: { MMSI: 366000111 }, Message: { StaticDataReport: { ReportA: { Name: 'SEA ROVER' }, ReportB: { ShipType: 30 } } } });
  assert.deepEqual(b && b.kind === 'static' && [b.shipType, b.name], [30, 'SEA ROVER']);
  assert.equal(parseAisMessage(null), null);
  assert.equal(parseAisMessage({ MessageType: 'BaseStationReport', MetaData: { MMSI: 366000111 }, Message: { BaseStationReport: {} } }), null);
});

test('ais: only fishing vessels in view are returned, stale ones expire, and boat types survive a restart', () => {
  const db = openDb(':memory:');
  let t = 1_000_000;
  const mk = () => createAis({ db, apiKey: 'k', now: () => t });
  const ais = mk();
  ais.ingest(position('366000001', 57.8, -152.4)); ais.ingest(staticData('366000001', FISHING_TYPE));
  ais.ingest(position('366000002', 57.9, -152.5)); ais.ingest(staticData('366000002', 70));   // a cargo ship
  ais.ingest(position('366000003', 57.7, -152.3));                                           // type not heard yet
  ais.ingest(position('366000004', 40.0, -124.0)); ais.ingest(staticData('366000004', FISHING_TYPE)); // fishing, elsewhere
  const view = ais.query(55, -155, 60, -150);
  assert.deepEqual(view.vessels.map((v) => v.mmsi), ['366000001']);
  assert.equal(ais.query(-90, -180, 90, 180).total, 2);
  assert.equal(ais.status().vessels, 4);
  assert.equal(ais.status().fishing, 2);

  t += 31 * 60_000; // half an hour of silence
  assert.equal(ais.query(-90, -180, 90, 180).total, 0, 'old positions are not shown');

  const again = mk();                       // restart: the types come back from the database
  again.ingest(position('366000001', 57.8, -152.4));
  assert.equal(again.query(55, -155, 60, -150).vessels.length, 1, 'known fishing vessel is shown again at once');
});

test('ais: off without a key; with one it subscribes lat-first, never repeats the key, and reports a refusal', async () => {
  const db = openDb(':memory:');
  const off = createAis({ db });
  off.start();
  assert.equal(off.status().status, 'disabled');
  assert.equal(off.enabled, false);

  const sockets: any[] = [];
  class FakeSocket {
    sent: string[] = []; onopen: any; onmessage: any; onerror: any; onclose: any; url: string;
    constructor(url: string) { this.url = url; sockets.push(this); }
    send(m: string) { this.sent.push(m); }
    close() {}
  }
  const ais = createAis({ db, apiKey: 'SECRET-KEY-123', regions: ['alaska', 'hawaii'], WebSocketImpl: FakeSocket as any });
  ais.start();
  assert.equal(sockets.length, 1);
  assert.equal(sockets[0].url, 'wss://stream.aisstream.io/v0/stream');
  sockets[0].onopen();
  const sub = JSON.parse(sockets[0].sent[0]);
  assert.equal(sub.APIKey, 'SECRET-KEY-123');
  assert.deepEqual(sub.BoundingBoxes, [[[REGIONS.alaska[0], REGIONS.alaska[1]], [REGIONS.alaska[2], REGIONS.alaska[3]]], [[REGIONS.hawaii[0], REGIONS.hawaii[1]], [REGIONS.hawaii[2], REGIONS.hawaii[3]]]]);
  assert.ok(sub.FilterMessageTypes.includes('ShipStaticData') && sub.FilterMessageTypes.includes('PositionReport'));

  await sockets[0].onmessage({ data: JSON.stringify({ error: 'Api Key Is Not Valid' }) });
  assert.equal(ais.status().status, 'error');
  assert.ok(!JSON.stringify(ais.status()).includes('SECRET-KEY-123'), 'the key is never put in a status');

  await sockets[0].onmessage({ data: JSON.stringify(position('366000009', 57.8, -152.4)) });
  assert.equal(ais.status().status, 'live');
  ais.stop();
});

test('forms: every label that sits directly above a field is tied to it, so screen readers and tap-to-focus work', async () => {
  const fs = await import('node:fs');
  const dir = new URL('../src/pages/', import.meta.url);
  const loose: string[] = [];
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.tsx'))) {
    const src = fs.readFileSync(new URL(file, dir), 'utf8');
    for (const m of src.matchAll(/<label(?![^>]*htmlFor)[^>]*>([^<{]+)<\/label>\s*<(input|select|textarea)\b/g)) loose.push(`${file}: ${m[1].trim()}`);
  }
  assert.deepEqual(loose, []);
});

test('maps: the app uses plain Leaflet, not react-leaflet (its Hippocratic licence does not fit an MIT project)', async () => {
  const fs = await import('node:fs');
  const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.ok(!('react-leaflet' in { ...pkg.dependencies, ...pkg.devDependencies }), 'react-leaflet is still a dependency');
  const walk = (dir: URL): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(new URL(`${e.name}/`, dir)) : /\.tsx?$/.test(e.name) ? [fs.readFileSync(new URL(e.name, dir), 'utf8')] : []);
  const offenders = walk(new URL('../src/', import.meta.url)).filter((src) => /from ['"]react-leaflet['"]|@react-leaflet\//.test(src));
  assert.equal(offenders.length, 0, 'a file still imports react-leaflet');
});

// ======================================================================== reminders
test('reminders: a season is counted down only when the rule fixes its months', () => {
  const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
  const winter = [10, 11, 12, 1, 2, 3];
  assert.deepEqual(seasonOutlook(winter, day('2026-07-15')), { kind: 'fixed', openNow: false, closesAfter: null, opensOn: '2026-10-01', opensMonth: 10, daysUntilOpen: 78 });
  const inSeason = seasonOutlook(winter, day('2026-11-20'));
  assert.deepEqual(inSeason.kind === 'fixed' && [inSeason.openNow, inSeason.closesAfter, inSeason.opensOn], [true, 3, '2027-10-01'], 'closes after March, next opens the following October');
  const onTheDay = seasonOutlook(winter, day('2026-10-01'));
  assert.deepEqual(onTheDay.kind === 'fixed' && [onTheDay.openNow, onTheDay.opensOn], [true, '2027-10-01']);
  const wrap = seasonOutlook([11, 12, 1, 2], day('2026-12-15'));
  assert.deepEqual(wrap.kind === 'fixed' && [wrap.openNow, wrap.closesAfter], [true, 2], 'a season that runs over New Year');
  const nextYear = seasonOutlook([5, 6, 7], day('2026-12-31'));
  assert.deepEqual(nextYear.kind === 'fixed' && [nextYear.opensOn, nextYear.daysUntilOpen], ['2027-05-01', 121]);
  assert.deepEqual(seasonOutlook([], day('2026-07-15')), { kind: 'announcement' }, 'no months on file means no date to count to');
  assert.deepEqual(seasonOutlook(undefined, day('2026-07-15')), { kind: 'announcement' });
  assert.deepEqual(seasonOutlook([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], day('2026-07-15')), { kind: 'year-round' });
});

test('reminders: dates are checked and urgency is plain', () => {
  assert.equal(validDate('2026-02-29'), false);
  assert.equal(validDate('2028-02-29'), true);
  assert.equal(validDate('2026-13-01'), false);
  assert.equal(validDate('26-01-01'), false);
  assert.equal(validDate(20260101), false);
  assert.deepEqual([-1, 0, 30, 31].map(licenseUrgency), ['overdue', 'soon', 'soon', 'later']);
  assert.equal(todayUtc(Date.UTC(2026, 9, 29, 23, 59)).toISOString(), '2026-10-29T00:00:00.000Z');
});

// ======================================================================== marine alerts and buoys
const alertFeature = (over: Record<string, unknown> = {}, id = 'a1') => ({ id, properties: { id, event: 'Small Craft Advisory', severity: 'Minor', status: 'Actual', messageType: 'Alert', headline: 'Small Craft Advisory until 5 PM', areaDesc: 'Unalaska Bay', ends: new Date(Date.now() + 3600_000).toISOString(), senderName: 'NWS Anchorage AK', ...over } });

test('marine: the alert lookup covers the water around a harbor, not only the dock', () => {
  const pts = ringPoints(47.6, -122.3);
  assert.equal(pts.length, 5);
  assert.deepEqual(pts[0], [47.6, -122.3], 'the harbor itself first');
  const north = pts[1][0] - 47.6, east = pts[3][1] + 122.3;
  assert.ok(Math.abs(north - 0.1) < 0.001, '6 nautical miles is 0.1 degree of latitude');
  assert.ok(east > north, 'a degree of longitude is shorter, so the east-west step is wider');
});

test('marine: alerts are de-duplicated, current, real, and most serious first', () => {
  const body = (features: any[]) => ({ features });
  const out = parseAlerts([
    body([alertFeature({}, 'a1'), alertFeature({ event: 'Gale Warning', severity: 'Severe', headline: 'Gale Warning' }, 'a2')]),
    body([alertFeature({}, 'a1'), alertFeature({ event: 'Old', ends: new Date(Date.now() - 60_000).toISOString() }, 'a3')]),
    body([alertFeature({ status: 'Test' }, 'a4'), alertFeature({ messageType: 'Cancel' }, 'a5'), { id: 'x', properties: {} }]),
  ]);
  assert.deepEqual(out.map((a) => [a.id, a.event]), [['a2', 'Gale Warning'], ['a1', 'Small Craft Advisory']], 'duplicates, expired, tests, cancellations and junk are dropped');
  const many = parseAlerts([{ features: Array.from({ length: 20 }, (_, i) => alertFeature({}, `m${i}`)) }]);
  assert.equal(many.length, 8, 'a long list is capped');
});

test('marine: buoy readings are converted to what a boat uses and "MM" means missing', () => {
  const nowT = Date.UTC(2026, 9, 30, 21, 30);
  const text = [
    '#STN       LAT      LON  YYYY MM DD hh mm WDIR WSPD   GST WVHT  DPD APD MWD   PRES  PTDY  ATMP  WTMP  DEWP  VIS   TIDE',
    '#text      deg      deg   yr mo day hr mn degT  m/s   m/s   m   sec sec degT   hPa   hPa  degC  degC  degC  nmi     ft',
    '44085    41.387   -71.032 2026 10 30 21 10  MM    MM    MM  1.0    6  MM  MM     MM    MM  17.2  15.0    MM   MM     MM',
    'WIND1    41.500   -71.100 2026 10 30 21 10 340   7.2   9.0   MM   MM  MM  MM 1008.0    MM  17.8    MM    MM   MM     MM',
    'OLD01    41.450   -71.050 2026 10 30 09 00 340   7.2   9.0   MM   MM  MM  MM 1008.0    MM  17.8    MM    MM   MM     MM',
    'EMPTY    41.460   -71.060 2026 10 30 21 10  MM    MM    MM   MM   MM  MM  MM     MM    MM  17.8  15.0    MM   MM     MM',
    'FAR01    45.000   -60.000 2026 10 30 21 10 100   5.0   7.0  2.0    8  MM  MM 1010.0    MM  10.0  10.0    MM   MM     MM',
  ].join('\n');
  const stations = parseStations('<stations><station id="44085" lat="41.387" lon="-71.032" name="Buzzards Bay, MA (260)" type="buoy" met="y"/><station id="wind1" lat="41.5" lon="-71.1" name="Test &amp; Pier" type="fixed" met="y"/></stations>');
  assert.equal(stations[1].id, 'WIND1', 'station ids match whatever the case they are listed in');
  const obs = parseLatestObs(text);
  assert.equal(obs.get('44085')!.windMs, null);
  const rows = nearestBuoys(41.6, -70.9, obs, stations, nowT);
  assert.deepEqual(rows.map((r) => r.id), ['44085', 'WIND1'], 'wave readings come first even from a bit further away; a stale reading, one with nothing a boat can use, and one 600 miles away are left out');
  const wind = rows[1];
  assert.deepEqual([wind.windKt, wind.gustKt, wind.windFrom, wind.airF, wind.wavesFt, wind.name], [14, 17, 'NNW', 64, null, 'Test & Pier']);
  const waves = rows[0];
  assert.deepEqual([waves.wavesFt, waves.periodSec, waves.waterF, waves.windKt], [3.3, 6, 59, null]);
  assert.equal(waves.ageMinutes, 20);
});

test('marine: one failing source does not hide the other, and answers are cached', async () => {
  let calls = 0, breakAlerts = false;
  const sample = '#h\n#u\n44085 41.387 -71.032 2026 10 30 21 10 MM MM MM 1.0 6 MM MM MM MM 17.2 15.0 MM MM MM\n';
  const fake = (async (url: string) => {
    calls++;
    if (url.includes('weather.gov')) { if (breakAlerts) return new Response('no', { status: 503 }); return new Response(JSON.stringify({ features: [alertFeature({}, 'z')] }), { status: 200 }); }
    if (url.includes('latest_obs')) return new Response(sample, { status: 200 });
    return new Response('<stations><station id="44085" lat="41.387" lon="-71.032" name="Buzzards Bay" type="buoy" met="y"/></stations>', { status: 200 });
  }) as unknown as typeof fetch;
  const origNow = Date.now; Date.now = () => Date.UTC(2026, 9, 30, 21, 30);
  try {
    const marine = createMarine(fake);
    const first = await marine.forPoint(41.6, -70.9);
    assert.deepEqual([first.alertsOk, first.buoysOk, first.alerts.length, first.buoys.length], [true, true, 1, 1]);
    assert.equal(calls, 5 + 2, 'five alert lookups around the harbor, plus the buoy list and observations');
    await marine.forPoint(41.6, -70.9);
    assert.equal(calls, 7, 'the second visitor is served from the cache');
    breakAlerts = true;
    const other = await marine.forPoint(30.0, -90.0);
    assert.deepEqual([other.alertsOk, other.buoysOk, other.alerts.length], [false, true, 0], 'alerts down, buoys still answered');
  } finally { Date.now = origNow; }
});

// ======================================================================== map helpers
test('geo: distance and bearing match known figures', () => {
  assert.equal(Math.round(distanceNm(53.8967, -166.5399, 57.79, -152.4072)), 529, 'Dutch Harbor to Kodiak, the figure the Map already shows');
  assert.ok(Math.abs(distanceNm(0, 0, 0, 1) - 60.04) < 0.05, 'a degree of longitude at the equator is about 60 nm');
  assert.equal(distanceNm(10, 20, 10, 20), 0);
  assert.equal(Math.round(bearingDeg(0, 0, 1, 0)), 0);
  assert.equal(Math.round(bearingDeg(0, 0, 0, 1)), 90);
  assert.equal(Math.round(bearingDeg(0, 0, -1, 0)), 180);
  assert.equal(Math.round(bearingDeg(0, 0, 0, -1)), 270);
  assert.equal(compassPoint(58), 'ENE');
  assert.equal(compassPoint(359), 'N');
});

test('geo: positions are written the way boats write them', () => {
  assert.equal(formatDM(57.79, 'lat'), "57°47.40'N");
  assert.equal(formatDM(-152.4072, 'lon'), "152°24.43'W");
  assert.equal(formatDM(0.5, 'lat'), "0°30.00'N");
  assert.equal(formatDM(-0.0001, 'lat'), "0°00.01'S");
  assert.equal(formatDM(10.99999, 'lat'), "11°00.00'N", 'minutes that round up to 60 carry into the degrees');
  assert.equal(formatPosition(57.79, -152.4072), "57°47.40'N 152°24.43'W");
});

test('geo: typed positions are understood, and place names are not mistaken for them', () => {
  const near = (v: { lat: number; lon: number } | null, lat: number, lon: number) => !!v && Math.abs(v.lat - lat) < 0.0005 && Math.abs(v.lon - lon) < 0.0005;
  assert.ok(near(parseCoordinates('57.79 -152.40'), 57.79, -152.4));
  assert.ok(near(parseCoordinates('57.79, -152.4'), 57.79, -152.4));
  assert.ok(near(parseCoordinates('57.79N 152.40W'), 57.79, -152.4));
  assert.ok(near(parseCoordinates("57°47.4'N 152°24.4'W"), 57.79, -152.40667));
  assert.ok(near(parseCoordinates('57 47.4 N 152 24.4 W'), 57.79, -152.40667));
  assert.ok(near(parseCoordinates('57 47.4 152 24.4'), 57.79, 152.40667), 'no letters: first is latitude');
  assert.ok(near(parseCoordinates('152°24.4\'W 57°47.4\'N'), 57.79, -152.40667), 'a letter beats the order');
  assert.ok(near(parseCoordinates('S 33.9 E 151.2'), -33.9, 151.2));
  assert.ok(near(parseCoordinates("57°47'24\"N 152°24'W"), 57.79, -152.4));
  assert.equal(parseCoordinates('Kodiak'), null);
  assert.equal(parseCoordinates('crab 2026'), null);
  assert.equal(parseCoordinates('91 10'), null, 'latitude cannot pass 90');
  assert.equal(parseCoordinates('57.79'), null, 'one number is not a position');
  assert.equal(parseCoordinates('57.79N 40N'), null, 'two latitudes');
  assert.equal(parseCoordinates('57 70 N 152 W'), null, 'minutes cannot be 70');
  assert.equal(parseCoordinates(''), null);
});

test('geo: nearest harbors, scale bar lengths and trip times', () => {
  const list = [{ name: 'A', coordinates: [57.79, -152.4] as [number, number] }, { name: 'B', coordinates: [53.9, -166.5] as [number, number] }, { name: 'C', coordinates: [58.3, -134.4] as [number, number] }];
  const near = nearestTo(57.5, -152.0, list, 2);
  assert.deepEqual(near.map((n) => n.item.name), ['A', 'B']);
  assert.ok(near[0].nm < 25 && near[0].bearing > 270 && near[0].bearing < 360, 'A is a little to the north-west');
  assert.equal(niceScaleNm(1852 * 7.3), 5);
  assert.equal(niceScaleNm(1852 * 1.2), 1);
  assert.equal(niceScaleNm(1852 * 0.04), 0.05);
  assert.equal(niceScaleNm(1852 * 5000), 1000);
  assert.equal(formatHours(2.5), '2 h 30 min');
  assert.equal(formatHours(0.25), '15 min');
  assert.equal(formatHours(0), '0 min');
});

test('sun and moon: sunrise and sunset land where an almanac puts them, and the poles behave', () => {
  const eq = sunTimes({ year: 2026, month: 3, day: 20 }, 0, 0);
  const minutes = (d: Date | null) => d!.getUTCHours() * 60 + d!.getUTCMinutes();
  assert.ok(Math.abs(minutes(eq.sunrise) - (6 * 60 + 6)) <= 4, `equator sunrise near 06:06 UTC, got ${eq.sunrise?.toISOString()}`);
  assert.ok(Math.abs(minutes(eq.sunset) - (18 * 60 + 9)) <= 4, `equator sunset near 18:09 UTC, got ${eq.sunset?.toISOString()}`);
  assert.ok(Math.abs(eq.dayLengthHours! - 12.1) < 0.1);
  assert.ok(eq.firstLight! < eq.sunrise! && eq.lastLight! > eq.sunset!, 'twilight brackets the sun');
  const kodiakJune = sunTimes({ year: 2026, month: 6, day: 21 }, 57.79, -152.4);
  const kodiakDec = sunTimes({ year: 2026, month: 12, day: 21 }, 57.79, -152.4);
  assert.ok(kodiakJune.dayLengthHours! > 17.9 && kodiakJune.dayLengthHours! < 18.4, `Kodiak midsummer ${kodiakJune.dayLengthHours}`);
  assert.ok(kodiakDec.dayLengthHours! > 6.2 && kodiakDec.dayLengthHours! < 6.8, `Kodiak midwinter ${kodiakDec.dayLengthHours}`);
  assert.equal(sunTimes({ year: 2026, month: 6, day: 21 }, 80, 0).polar, 'day');
  assert.equal(sunTimes({ year: 2026, month: 12, day: 21 }, 80, 0).polar, 'night');
  assert.equal(sunTimes({ year: 2026, month: 12, day: 21 }, 80, 0).sunrise, null);
});

test('sun and moon: the phase is right to within about a day', () => {
  const full = moon(new Date('2026-10-26T12:00:00Z'));
  const newer = moon(new Date('2026-10-10T12:00:00Z'));
  assert.ok(full.illumination > 0.93, `full moon ${full.illumination}`);
  assert.ok(newer.illumination < 0.07, `new moon ${newer.illumination}`);
  assert.equal(full.phase.includes('moon') || full.phase.includes('gibbous'), true);
  const now = new Date('2026-10-29T12:00:00Z');
  const m = moon(now);
  assert.ok(m.nextNew > now && m.nextFull > now);
  assert.ok(m.nextNew.getTime() - now.getTime() < 29.6 * 86400_000);
  assert.deepEqual(localDay(new Date('2026-10-30T03:00:00Z'), 'America/Anchorage'), { year: 2026, month: 10, day: 29 }, 'it is still the 29th in Alaska');
});

// ======================================================================== tidal currents
const cp = (Type: string | undefined, Time: string, v: number) => ({ Type, Time, Velocity_Major: v, meanFloodDir: 44, meanEbbDir: 220 });

test('currents: turning points are read in order, signs become flood and ebb, and junk is skipped', () => {
  const now = Date.UTC(2026, 9, 30, 10, 0);
  const out = parseEvents([
    cp('ebb', '2026-10-30 09:05', -0.54), cp('slack', '2026-10-30 06:41', -0), cp('flood', '2026-10-30 14:35', 0.33),
    cp('slack', 'not a time', 0), cp('mystery', '2026-10-30 15:00', 1), cp(undefined, '2026-10-30 16:00', 1),
  ] as any, now);
  assert.deepEqual(out.events.map((e) => [e.type, e.speedKt]), [['slack', 0], ['ebb', 0.5], ['flood', 0.3]], 'sorted by time, speeds unsigned, bad rows dropped');
  assert.deepEqual([out.floodDir, out.ebbDir], [44, 220]);
  const s = summarize(out.events, now);
  assert.deepEqual(s.events.map((e) => e.type), ['flood'], 'only what is still ahead');
  assert.equal(s.strongestNext24h?.type, 'flood');
});

test('currents: "now" comes from the 6-minute samples, or is worked out between turning points, and says which', () => {
  const now = Date.UTC(2026, 9, 30, 12, 0);
  const sample = readNow([cp(undefined, '2026-10-30 11:54', -1.43), cp(undefined, '2026-10-30 12:00', -1.5), cp(undefined, '2026-10-30 12:06', -1.55)] as any, now, 44, 220);
  assert.deepEqual([sample?.phase, sample?.speedKt, sample?.setDeg, sample?.estimated], ['ebb', 1.5, 220, false]);
  assert.equal(readNow([cp(undefined, '2026-10-30 12:00', 0.1)] as any, now, 44, 220)?.phase, 'slack', 'under 0.2 kt counts as slack');
  assert.equal(readNow([cp(undefined, '2026-10-30 04:00', 1)] as any, now, 44, 220), null, 'samples that do not reach now are not used');

  const events = parseEvents([cp('slack', '2026-10-30 09:00', 0), cp('flood', '2026-10-30 12:00', 2.0), cp('slack', '2026-10-30 15:00', 0)] as any, now).events;
  const at = (iso: string) => interpolateNow(events, Date.parse(iso), 44, 220)!;
  assert.deepEqual([at('2026-10-30T12:00:00Z').speedKt, at('2026-10-30T12:00:00Z').phase], [2, 'flood'], 'at the peak');
  assert.equal(at('2026-10-30T09:30:00Z').phase, 'slack', 'just after slack it is still weak');
  const mid = at('2026-10-30T10:30:00Z');
  assert.ok(mid.speedKt > 0.9 && mid.speedKt < 1.1 && mid.estimated, `halfway up is about half: ${mid.speedKt}`);
  const turnEbb = interpolateNow(parseEvents([cp('flood', '2026-10-30 12:00', 1.0), cp('slack', '2026-10-30 15:00', 0), cp('ebb', '2026-10-30 18:00', -2)] as any, now).events, Date.parse('2026-10-30T16:30:00Z'), 44, 220)!;
  assert.deepEqual([turnEbb.phase, turnEbb.setDeg], ['ebb', 220], 'past slack the water turns and the set swaps');
  assert.equal(interpolateNow(events, Date.parse('2026-10-31T20:00:00Z'), 44, 220), null, 'beyond the data');
});

test('currents: stations are found for most harbors, never weak-and-variable ones, nearest first', () => {
  const ids = Object.keys(harborCurrentStations);
  assert.ok(ids.length >= 55, `${ids.length} harbors have a station`);
  for (const [id, list] of Object.entries(harborCurrentStations)) {
    assert.ok(harbors.some((h) => h.id === id), `${id} is a harbor`);
    assert.ok(list.length >= 1 && list.length <= 2);
    assert.ok(list.every((s) => s.distanceNm <= 25 && ['H', 'S'].includes(s.type) && s.bin >= 1), `${id} entries`);
    assert.ok(list.every((s, i) => i === 0 || s.distanceNm >= list[i - 1].distanceNm), `${id} nearest first`);
  }
  assert.equal(harborCurrentStations['kodiak-ak'][0].id, 'KOD0903');
});

test('currents: one failed request still gives an answer, answers are cached, and a refused 6-minute request is fine', async () => {
  let calls = 0, down = false;
  const now = Date.now();
  const stamp = (ms: number) => new Date(ms).toISOString().slice(0, 16).replace('T', ' ');
  const slackBody = { current_predictions: { cp: [cp('slack', stamp(now + 3600_000), 0), cp('flood', stamp(now + 3 * 3600_000), 1.2), cp('slack', stamp(now + 6 * 3600_000), 0), cp('slack', stamp(now - 3 * 3600_000), 0), cp('ebb', stamp(now - 1.5 * 3600_000), -0.8)] } };
  const fake = (async (url: string) => {
    calls++;
    if (down) return new Response('x', { status: 503 });
    if (url.includes('interval=6')) return new Response(JSON.stringify({ error: { message: 'Currents predictions are not available from the requested station.' } }), { status: 200 });
    return new Response(JSON.stringify(slackBody), { status: 200 });
  }) as unknown as typeof fetch;
  const c = createCurrents(fake);
  const st = { id: 'TST0001', bin: 1, name: 'Test Narrows', type: 'S', depthFt: null, distanceNm: 0.5 };
  const first = await c.forStation(st);
  assert.ok(first && first.now?.estimated, 'a subordinate station falls back to the estimate');
  assert.equal(first!.station.name, 'Test Narrows');
  assert.equal(calls, 2);
  await c.forStation(st);
  assert.equal(calls, 2, 'cached');
  down = true;
  await assert.rejects(createCurrents(fake).forStation(st), /503/, 'with nothing cached a NOAA outage is an error the route can report');
});


// ------------------------------------------------------------------ settlement calculator
test('settlement: money and numbers are read strictly, and cents split without losing a penny', () => {
  assert.equal(parseMoney('$1,234.50'), 123450);
  assert.equal(parseMoney(''), 0);
  assert.equal(parseMoney('12.5'), 1250);
  for (const bad of ['abc', '-5', '1.234', '1e3', '.']) assert.ok(Number.isNaN(parseMoney(bad)), bad);
  assert.equal(parseNumber('1.25'), 1.25);
  assert.equal(parseNumber('50%'), 50);
  assert.ok(Number.isNaN(parseNumber('-1')) && Number.isNaN(parseNumber('x')));
  assert.deepEqual(splitCents(100, [1, 1, 1]), [34, 33, 33]);
  assert.deepEqual(splitCents(100, [0, 0]), [0, 0]);
  assert.deepEqual(splitCents(-5, [1, 1]), [0, 0]);
  assert.equal(money(-123456), '-$1,234.56');
});

test('settlement: a percent split, a skipper cut and charges add up to the net', () => {
  const crew = [1, 1, 1].map((shares, i) => ({ id: `c${i}`, shares, chargesCents: i === 0 ? 20000 : 0 }));
  const r = settle({ grossCents: 1_000_000, expenseCents: [100_000, 50_000], method: 'percent', boatPct: 50, boatShares: 1, skipperPct: 0, crew });
  assert.equal(r.netCents, 850_000);
  assert.equal(r.boatCents, 425_000);
  assert.deepEqual(r.crew.map((c) => c.cutCents), [141_667, 141_667, 141_666]);
  assert.equal(r.crew[0].takeHomeCents, 121_667, 'charges come out of that person only');
  assert.equal(r.boatCents + r.skipperCents + r.crew.reduce((a, c) => a + c.cutCents, 0), r.netCents);
  const withSkipper = settle({ grossCents: 1_000_000, expenseCents: [150_000], method: 'percent', boatPct: 50, boatShares: 1, skipperPct: 10, crew });
  assert.equal(withSkipper.skipperCents, 85_000, 'the skipper % is taken from the net first');
  assert.equal(withSkipper.boatCents, 382_500);
  assert.equal(withSkipper.crew.reduce((a, c) => a + c.cutCents, 0), 382_500);
});

test('settlement: with the boat counted as shares, every share is worth the same, and a skiff share is 1.25', () => {
  const crew = [{ id: 'a', shares: 1, chargesCents: 0 }, { id: 'b', shares: 1, chargesCents: 0 }, { id: 'skiff', shares: 1.25, chargesCents: 0 }];
  const r = settle({ grossCents: 1_000_000, expenseCents: [], method: 'shares', boatPct: 0, boatShares: 2, skipperPct: 0, crew });
  assert.ok(Math.abs(r.boatCents - (2 * 1_000_000) / 5.25) < 1, 'the boat is within a cent of 2 of 5.25 shares');
  assert.equal(r.crew[2].cutCents > r.crew[0].cutCents, true);
  assert.ok(Math.abs(r.crew[2].cutCents / r.crew[0].cutCents - 1.25) < 0.001);
  assert.equal(r.boatCents + r.crew.reduce((a, c) => a + c.cutCents, 0), 1_000_000);
});

test('settlement: a losing trip pays nothing out, charges still show, and odd inputs warn instead of inventing money', () => {
  const crew = [{ id: 'a', shares: 1, chargesCents: 5_000 }];
  const lost = settle({ grossCents: 100_000, expenseCents: [150_000], method: 'percent', boatPct: 50, boatShares: 1, skipperPct: 0, crew });
  assert.equal(lost.netCents, 0);
  assert.equal(lost.crew[0].cutCents, 0);
  assert.equal(lost.crew[0].takeHomeCents, -5_000);
  assert.match(lost.warnings[0], /nothing to share/);
  const over = settle({ grossCents: 100_000, expenseCents: [], method: 'percent', boatPct: 80, boatShares: 1, skipperPct: 30, crew });
  assert.ok(over.warnings.some((w) => /more than 100%/.test(w)));
  assert.ok(over.boatCents + over.skipperCents + over.crew[0].cutCents <= over.netCents, 'never pays out more than the net');
  const nobody = settle({ grossCents: 100_000, expenseCents: [], method: 'percent', boatPct: 50, boatShares: 1, skipperPct: 0, crew: [] });
  assert.ok(nobody.warnings.some((w) => /Nobody has a share/.test(w)));
});

test('settlement: whatever the numbers, the parts never add up to more or less than the net', () => {
  let seed = 7;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let n = 0; n < 300; n++) {
    const crew = Array.from({ length: 1 + Math.floor(rnd() * 6) }, (_, i) => ({ id: `c${i}`, shares: Math.round(rnd() * 8) / 4 + 0.25, chargesCents: 0 }));
    const method = rnd() < 0.5 ? 'percent' : 'shares';
    const r = settle({ grossCents: Math.floor(rnd() * 5_000_000), expenseCents: [Math.floor(rnd() * 500_000)], method, boatPct: Math.floor(rnd() * 70), boatShares: Math.round(rnd() * 8) / 4, skipperPct: Math.floor(rnd() * 25), crew });
    assert.equal(r.boatCents + r.skipperCents + r.crew.reduce((a, c) => a + c.cutCents, 0), r.netCents, JSON.stringify({ method, r }));
  }
});

// ------------------------------------------------------------------ Google Maps links
test('maps links: open on the harbor, ask for the right kind of business, and let a named place win', () => {
  const kodiak = { name: 'Kodiak', state: 'AK', coordinates: [57.79, -152.4072] as [number, number] };
  const u = mapsSearchUrl('marine fuel dock', kodiak);
  assert.equal(u, 'https://www.google.com/maps/search/marine%20fuel%20dock%20Kodiak%20AK/@57.79,-152.4072,15z');
  // Built-in items name a service, not a business: fuel lines all go to the fuel dock, trades keep their name.
  assert.equal(facilityQuery('fuel', 'Diesel (High Volume)', { builtIn: true }), 'marine fuel dock');
  assert.equal(facilityQuery('fuel', 'Aviation Fuel', { builtIn: true }), 'aviation fuel');
  assert.equal(facilityQuery('repair', 'Engine Rebuilds (CAT/Cummins)', { builtIn: true }), 'Engine Rebuilds boat repair');
  assert.equal(facilityQuery('haulOut', 'Travelift', { builtIn: true }), 'Travelift boat haul out boatyard');
  assert.equal(facilityQuery('haulOut', 'Gravel Ramps', { builtIn: true }), 'boat launch ramp');
  assert.equal(facilityQuery('other', 'Chandlery', { builtIn: true }), 'marine supply store');
  // A community note is a sentence, so it picks the kind; a place name overrides that.
  assert.equal(facilityQuery('showers', 'Coin showers by the harbormaster office'), 'public showers harbor');
  assert.equal(facilityQuery('fuel', 'Diesel at the city dock, 7 to 5', { place: ' Petro Marine ' }), 'Petro Marine');
  assert.match(facilityMapsUrl(kodiak, 'fuel', 'Diesel', { place: 'Petro Marine' }), /\/search\/Petro%20Marine%20Kodiak%20AK\/@57\.79,-152\.4072,15z$/);
  assert.match(mapsSearchUrl('Petro Marine Kodiak', kodiak), /search\/Petro%20Marine%20Kodiak%20AK\//, 'the town is not said twice');
  assert.ok(!/[&?]api=1/.test(u), 'no query string: the viewport form is what keeps the search on the harbor');
});
