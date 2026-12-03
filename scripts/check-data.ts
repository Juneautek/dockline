// Checks that every agency link shipped in the data still answers. Run it now and then (and before a release):
//
//   npm run check:data
//
// A 404 means a page moved and the entry needs a new link. Some agency sites refuse scripts (403/405 or no answer);
// those are listed separately so you can open them by hand. Exits with an error if any link is plainly dead.
import { preloadedRegulations } from '../src/data';
import { COAST_PILOT_INDEX, coastPilots } from '../src/coastPilots';
import { lockerContent } from '../src/lockerContent';

const urls = new Map<string, string>(); // url -> where it is used
const add = (url: string | undefined, where: string) => { if (url && /^https?:/.test(url) && !urls.has(url)) urls.set(url, where); };

for (const [state, r] of Object.entries(preloadedRegulations)) {
  add(r.department.websiteUrl, `${state} agency`);
  add(r.department.licensingUrl, `${state} licensing`);
  add(r.crewLicensing?.howToApplyUrl, `${state} crew license`);
  add(r.crewLicensing?.feesUrl, `${state} fees`);
  for (const f of r.fisheries) add(f.source?.url, `${state} / ${f.species}`);
}

add(COAST_PILOT_INDEX, 'Coast Pilot page');
for (const p of coastPilots) add(p.url, `Coast Pilot ${p.volume}`);
for (const m of lockerContent.modules) for (const it of m.items) add(it.source.url, `Locker / ${m.title}`);
for (const g of lockerContent.glossary) add(g.source.url, `Locker word / ${g.term}`);
for (const r of lockerContent.resources) add(r.url, `Locker resource / ${r.name}`);

const UA = 'Mozilla/5.0 (compatible; dockline-data-check/1.0; +https://github.com/Juneautek/dockline)';
const dead: string[] = [];
const blocked: string[] = [];

async function check(url: string, where: string) {
  try {
    const res = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(25_000) });
    if (res.status === 404 || res.status === 410) dead.push(`${res.status}  ${where}  ${url}`);
    else if (res.status >= 400) blocked.push(`${res.status}  ${where}  ${url}`);
  } catch (e: any) {
    blocked.push(`no answer (${e?.cause?.code ?? e?.name ?? 'error'})  ${where}  ${url}`);
  }
}

const queue = [...urls.keys()];
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let item = queue.shift(); item; item = queue.shift()) await check(item, urls.get(item)!);
}));

console.log(`${urls.size} links checked.`);
if (blocked.length) console.log(`\nCould not confirm (the site may block scripts; open these by hand):\n${blocked.join('\n')}`);
if (dead.length) {
  console.error(`\nDead links, please fix:\n${dead.join('\n')}`);
  process.exit(1);
}
console.log('\nNo dead links.');
