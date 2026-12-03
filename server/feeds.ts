import * as cheerio from "cheerio";

// News feeds are fetched here, server-side, and cached. The browser can't read these feeds
// directly (CORS), and the third-party RSS-to-JSON service the app used now sits behind a bot
// challenge and answers 403. Only the feeds below can be requested, so this is not an open proxy.
export const FEEDS = {
  adfg: "https://www.adfg.alaska.gov/static/applications/web/rss/allCommercialFishingNews.xml",
  uscg: "https://news.google.com/rss/search?q=%22Coast+Guard%22+%22Alaska%22+when:14d&hl=en-US&gl=US&ceid=US:en",
  // Aggregates trade outlets (National Fisherman, SeafoodSource, ...) that block direct RSS access.
  "fishing-news": "https://news.google.com/rss/search?q=commercial+fishing+(Alaska+OR+salmon+OR+crab+OR+halibut+OR+cod)+when:14d&hl=en-US&gl=US&ceid=US:en",
} as const;

export type FeedId = keyof typeof FEEDS;
export const isFeedId = (id: string): id is FeedId => Object.prototype.hasOwnProperty.call(FEEDS, id);

export interface FeedItem {
  title: string;
  link: string;
  pubDate: string | null;
  author: string | null;
  source: string | null;
  description: string;
  thumbnail: string | null;
}

const FRESH_MS = 15 * 60 * 1000;      // serve from cache without asking upstream
const STALE_MS = 6 * 60 * 60 * 1000;  // if upstream is down, still serve this old
const MAX_ITEMS = 25;                 // the ADFG feed alone has ~900 items

const cache = new Map<FeedId, { items: FeedItem[]; at: number }>();
const inflight = new Map<FeedId, Promise<FeedItem[]>>();

export function parseFeed(xml: string): FeedItem[] {
  const $ = cheerio.load(xml, { xmlMode: true });
  const items: FeedItem[] = [];

  $("item").each((_, el) => {
    if (items.length >= MAX_ITEMS) return false;
    const node = $(el);
    const child = (name: string) =>
      node.children().filter((_i, c) => (c as { name?: string }).name === name).first();
    const text = (name: string) => child(name).text().trim();

    const title = text("title");
    if (!title) return;

    const rawDate = text("pubDate");
    const parsed = rawDate ? new Date(rawDate) : null;
    const html = text("content:encoded") || text("description");

    // Thumbnail: enclosure/media tag first, then the first <img> in the body.
    const media = child("media:content").attr("url") || child("media:thumbnail").attr("url");
    const enclosure = child("enclosure");
    const enclosureImage = (enclosure.attr("type") || "").startsWith("image/") ? enclosure.attr("url") : undefined;
    const inlineImage = html.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1];

    items.push({
      title,
      link: text("link"),
      pubDate: parsed && !Number.isNaN(parsed.getTime()) ? parsed.toISOString() : rawDate || null,
      author: text("dc:creator") || null,
      source: child("source").text().trim() || null,
      description: html.slice(0, 4000),
      thumbnail: media || enclosureImage || inlineImage || null,
    });
  });

  return items;
}

async function fetchFeed(id: FeedId): Promise<FeedItem[]> {
  const res = await fetch(FEEDS[id], {
    headers: {
      "User-Agent": `Mozilla/5.0 (compatible; Dockline/1.0${process.env.APP_URL ? `; +${process.env.APP_URL}` : ""})`,
      Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.5",
    },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`${id} feed answered ${res.status}`);
  const items = parseFeed(await res.text());
  if (items.length === 0) throw new Error(`${id} feed had no items`);
  return items;
}

// Fresh cache -> serve it. Otherwise fetch (one request shared by concurrent callers); if that
// fails, fall back to an older cached copy before giving up.
export async function getFeed(id: FeedId): Promise<{ items: FeedItem[]; stale: boolean }> {
  const cached = cache.get(id);
  if (cached && Date.now() - cached.at < FRESH_MS) return { items: cached.items, stale: false };

  let pending = inflight.get(id);
  if (!pending) {
    pending = fetchFeed(id).finally(() => inflight.delete(id));
    inflight.set(id, pending);
  }
  try {
    const items = await pending;
    cache.set(id, { items, at: Date.now() });
    return { items, stale: false };
  } catch (err) {
    if (cached && Date.now() - cached.at < STALE_MS) return { items: cached.items, stale: true };
    throw err;
  }
}
