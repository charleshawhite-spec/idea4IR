// Reads the RSS/Atom feeds in src/data/feeds.json and writes public/news/articles.json:
// real headlines with their links, the outlet's own image, and the countries each one names.
// Runs every five minutes in the live workflow, and in the hourly Pages workflow for the per-country feeds.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { countries, escape, readFeed } from "./lib/feeds.mjs";

const FEEDS = JSON.parse(readFileSync(new URL("../src/data/feeds.json", import.meta.url), "utf8"));
const TOPICS = JSON.parse(readFileSync(new URL("../src/data/topics.json", import.meta.url), "utf8"));
const OUT = new URL("../public/news/", import.meta.url);
const MAX_AGE_DAYS = 3;

const results = await Promise.allSettled(FEEDS.map(readFeed));
const failures = results.map((r, i) => (r.status === "rejected" ? `${FEEDS[i].url}: ${r.reason.message ?? r.reason}` : null)).filter(Boolean);
results.forEach((r, i) => console.log(`${r.status === "fulfilled" ? r.value.length + " items" : "FAILED"}  ${FEEDS[i].url}`));
// Single feeds go down now and then: publish what was read unless many feeds failed.
const MAX_FAILED_SHARE = 0.25;
if (failures.length > FEEDS.length * MAX_FAILED_SHARE) throw new Error(`${failures.length} of ${FEEDS.length} feeds failed:\n${failures.join("\n")}`);
if (failures.length) console.warn(`::warning::${failures.length} feed(s) skipped this run:\n${failures.join("\n")}`);

const cutoff = Date.now() - MAX_AGE_DAYS * 86400000;
const byUrl = new Map();
for (const a of results.flatMap((r) => (r.status === "fulfilled" ? r.value : []))) {
  if (!a.title || !a.url || !a.published || Date.parse(a.published) < cutoff || a.countries.length === 0) continue;
  if (!byUrl.has(a.url)) byUrl.set(a.url, a);
}
const articles = [...byUrl.values()].sort((a, b) => b.published.localeCompare(a.published));

// ---- Stories: per country, an article joins the first group whose headlines share two significant words.
const STOP = new Set("the and for but not its has was are new who how why out off says after with from that this have said will over into about amid more than they their been were what when where which while would could should there these those under against again also just still first year years week news live update latest report reports".split(" "));
const wordsOf = (title, exclude) =>
  new Set((title.toLowerCase().match(/[\p{L}\d]+/gu) ?? []).filter((w) => w.length >= 3 && !STOP.has(w) && !exclude.has(w)).map((w) => w.slice(0, 6)));
const overlap = (a, b) => [...a].filter((w) => b.has(w)).length;
const stem = (word) => { const w = word.toLowerCase(); const s = w.replace(/(ing|ed|es|s)$/, ""); return s.length >= 4 ? s : w; };
const TOPIC_RES = TOPICS.map((t) => ({ name: t.name, res: t.words.map((w) => new RegExp(`(^|[^\\p{L}])${escape(stem(w))}`, "iu")) }));
const topicOf = (list) => {
  const text = list.map((a) => `${a.title} ${a.summary}`).join(" ");
  return TOPIC_RES.find((t) => t.res.some((re) => re.test(text)))?.name ?? null;
};
const stories = [];
for (const c of countries) {
  const nameWords = new Set(c.name.toLowerCase().split(/\s+/));
  const groups = [];
  for (const a of articles.filter((x) => x.countries.includes(c.code))) {
    const words = wordsOf(a.title, nameWords);
    const g = groups.find((x) => overlap(x.words, words) >= 2);
    // Compare with the group's first headline only: adding every member's words let unrelated stories chain together.
    if (g) g.list.push(a);
    else groups.push({ words, list: [a] });
  }
  for (const g of groups) stories.push({ id: `${c.code}-${g.list[0].id}`, country: c.code, topic: topicOf(g.list), articles: g.list.map((a) => a.id) });
}

mkdirSync(OUT, { recursive: true });
writeFileSync(new URL("articles.json", OUT), JSON.stringify({ fetchedAt: new Date().toISOString(), feeds: FEEDS.length - failures.length, articles, stories }));
const counts = {};
for (const a of articles) for (const c of a.countries) counts[c] = (counts[c] ?? 0) + 1;
const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([c, n]) => `${c} ${n}`).join(", ");
console.log(`Wrote ${articles.length} articles naming at least one country, in ${stories.length} stories, from ${FEEDS.length} feeds`);
console.log(`With an image: ${articles.filter((a) => a.image).length}. Most named: ${top}`);
for (const a of articles.slice(0, 5)) console.log(`  [${a.outlet}] [${a.countries.join(" ")}] ${a.title}`);
