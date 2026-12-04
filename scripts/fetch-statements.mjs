// Writes public/news/statements.json: statements by foreign ministries, kept over time. Each run adds the newest
// items to the previously published file (downloaded by the workflow), so the history grows to a year.
// US State Department and UK FCDO: their own RSS/Atom feeds. China's foreign ministry has no feed, so its
// spokesperson page (fmprc.gov.cn) is read.
import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { countriesIn, plain, readFeed } from "./lib/feeds.mjs";
import { get, writeNews } from "./lib/http.mjs";

const PREVIOUS = new URL("../public/news/statements.json", import.meta.url);
const KEEP_DAYS = 366;
const MINISTRIES = {
  US: { name: "US State Department", feed: "https://www.state.gov/rss-feed/press-releases/feed/" },
  GB: { name: "UK Foreign Office (FCDO)", feed: "https://www.gov.uk/search/news-and-communications.atom?organisations%5B%5D=foreign-commonwealth-development-office" },
  CN: { name: "China's Foreign Ministry", page: "https://www.fmprc.gov.cn/eng/xw/fyrbt/" },
};

const item = (ministry, title, summary, url, published) => ({
  id: createHash("sha1").update(url).digest("hex").slice(0, 12), ministry, title, summary: summary.slice(0, 400), url, published,
  countries: countriesIn(`${title} ${summary}`).filter((c) => c !== ministry),
});

async function feed(code, url) {
  return (await readFeed({ outlet: code, url })).filter((a) => a.published).map((a) => item(code, a.title, a.summary, a.url, a.published));
}

// Links look like <a href=".../202612/t20261203_12072713.html">Title</a> December 03, 2026
async function china(code, url) {
  const html = await (await get(url)).text();
  const found = [...html.matchAll(/<a[^>]+href="([^"]*\/t(\d{8})_\d+\.html)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => {
    const d = m[2];
    return item(code, plain(m[3]), "", new URL(m[1], url).href, `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}T12:00:00.000Z`);
  });
  if (found.length === 0) throw new Error(`No statements found on ${url}`);
  return found;
}

const latest = (await Promise.all(Object.entries(MINISTRIES).map(([code, m]) => (m.feed ? feed(code, m.feed) : china(code, m.page))))).flat();
const previous = existsSync(PREVIOUS) ? JSON.parse(readFileSync(PREVIOUS, "utf8")).statements : [];
const cutoff = new Date(Date.now() - KEEP_DAYS * 86400000).toISOString();
const merged = new Map([...previous, ...latest].map((s) => [s.id, s]));
const statements = [...merged.values()].filter((s) => s.published >= cutoff).sort((a, b) => b.published.localeCompare(a.published));
writeNews("statements.json", { ministries: Object.fromEntries(Object.entries(MINISTRIES).map(([c, m]) => [c, { name: m.name, source: m.feed ?? m.page }])), statements });
console.log(`Read ${latest.length} statements, ${statements.length} kept`);
