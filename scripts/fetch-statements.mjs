// Writes public/news/statements.json: statements by foreign ministries, kept over time. Each run adds the newest
// items to the previously published file (downloaded by the workflow), so the history grows to a year.
// The ministries are in src/data/ministries.json: an RSS/Atom feed where the ministry has one, otherwise its news
// page, from which the links matching the ministry's link pattern are taken. A page item's date comes from its link
// when the link holds one (2026/12/03 or 20261203); otherwise it is the time the item was first seen.
// Tried and left out (December 2026): from GitHub's servers the US State Department and US Mission to the UN,
// India, Japan answer 403; Brazil's feed is 404; Pakistan, South Korea, Iran do not answer; Australia times out;
// South Africa's feed is too deeply nested to parse; Germany's newsroom has no plain links.
// A ministry that cannot be read this hour keeps what was read before, and the file names it.
import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { countriesIn, plain, readFeed } from "./lib/feeds.mjs";
import { get, writeNews } from "./lib/http.mjs";

const PREVIOUS = new URL("../public/news/statements.json", import.meta.url);
const MINISTRIES = JSON.parse(readFileSync(new URL("../src/data/ministries.json", import.meta.url), "utf8"));
const KEEP_DAYS = 366;
const PER_PAGE = 30;
const now = new Date().toISOString();

const item = (ministry, title, summary, url, published) => ({
  id: createHash("sha1").update(url).digest("hex").slice(0, 12), ministry, title, summary: summary.slice(0, 400), url, published,
  countries: countriesIn(`${title} ${summary}`).filter((c) => c !== ministry),
});

async function feed(m) {
  return (await readFeed({ outlet: m.code, url: m.feed })).filter((a) => a.published).map((a) => item(m.code, a.title, a.summary, a.url, a.published));
}

const dateIn = (url) => url.match(/(20\d{2})[/-]?(0[1-9]|1[0-2])[/-]?(0[1-9]|[12]\d|3[01])(?!\d)/);

async function page(m) {
  const html = await (await get(m.page)).text();
  const pattern = new RegExp(`<a[^>]+href="([^"]*?(?:${m.link}))"[^>]*>([\\s\\S]*?)</a>`, "g");
  const seen = new Set();
  const found = [...html.matchAll(pattern)].flatMap((x) => {
    const url = new URL(x[1].replace(/&amp;/g, "&"), m.page).href;
    const title = plain(x[2]);
    if (title.length < 20 || seen.has(url)) return [];
    seen.add(url);
    const d = dateIn(url);
    return [item(m.code, title, "", url, d ? `${d[1]}-${d[2]}-${d[3]}T12:00:00.000Z` : now)];
  });
  if (found.length === 0) throw new Error(`no links matching ${m.link}`);
  return found.slice(0, PER_PAGE);
}

// Sites are read one after another, so no site gets a burst of requests.
const results = [];
for (const m of MINISTRIES) results.push(await (m.feed ? feed(m) : page(m)).then((value) => ({ value }), (error) => ({ error })));
const failed = MINISTRIES.filter((_, i) => results[i].error).map((m) => m.code);
MINISTRIES.forEach((m, i) => console.log(`${m.code} ${m.name}: ${results[i].error ? `FAILED ${results[i].error.message}` : `${results[i].value.length} items`}`));
if (failed.length === MINISTRIES.length) throw new Error("No ministry could be read");
const latest = results.flatMap((r) => r.value ?? []);
const previous = existsSync(PREVIOUS) ? JSON.parse(readFileSync(PREVIOUS, "utf8")).statements : [];
const cutoff = new Date(Date.now() - KEEP_DAYS * 86400000).toISOString();
// An item seen before keeps its earlier record, so a first-seen date does not move.
const merged = new Map([...latest, ...previous].map((s) => [s.id, s]));
const statements = [...merged.values()].filter((s) => s.published >= cutoff).sort((a, b) => b.published.localeCompare(a.published));
writeNews("statements.json", { failed, ministries: Object.fromEntries(MINISTRIES.map((m) => [m.code, { name: m.name, source: m.feed ?? m.page }])), statements });
console.log(`Read ${latest.length} statements, ${statements.length} kept${failed.length ? `; could not read ${failed.join(", ")}` : ""}`);
