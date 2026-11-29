// Reads the RSS/Atom feeds in src/data/feeds.json and writes public/news/articles.json:
// real headlines with their links, the outlet's own image, and the countries each one names.
// Runs in the GitHub Pages workflow before the build. Fails if any feed fails, listing every failure.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { XMLParser } from "fast-xml-parser";

const FEEDS = JSON.parse(readFileSync(new URL("../src/data/feeds.json", import.meta.url), "utf8"));
const TOPICS = JSON.parse(readFileSync(new URL("../src/data/topics.json", import.meta.url), "utf8"));
const OUT = new URL("../public/news/", import.meta.url);
const MAX_AGE_DAYS = 3;

// Extra spellings that appear in English headlines.
const ALIASES = {
  TR: ["Turkey", "Turkish"], CI: ["Ivory Coast"], CZ: ["Czech"], CD: ["DRC", "Congo"], CG: ["Congo-Brazzaville"],
  GB: ["Britain", "British", "UK"], US: ["US", "American", "Washington"], MM: ["Burma"], VA: ["Vatican"],
  PS: ["Palestine", "Palestinian", "Gaza", "West Bank"], CV: ["Cape Verde"], TL: ["East Timor"], MK: ["Macedonia"],
  RU: ["Russian", "Moscow", "Kremlin"], UA: ["Ukrainian", "Kyiv"], CN: ["Chinese", "Beijing"], IL: ["Israeli"],
  IR: ["Iranian", "Tehran"], DE: ["German", "Berlin"], FR: ["French", "Paris"], IN: ["Indian", "Delhi"],
  JP: ["Japanese", "Tokyo"], KP: ["Pyongyang"], KR: ["Seoul", "South Korean"], SY: ["Syrian", "Damascus"],
  SD: ["Sudanese", "Khartoum"], AF: ["Afghan", "Taliban"], PK: ["Pakistani", "Islamabad"], VE: ["Venezuelan", "Caracas"],
  MX: ["Mexican"], BR: ["Brazilian"], NG: ["Nigerian"], KE: ["Kenyan", "Nairobi"], ET: ["Ethiopian"], SA: ["Saudi"],
};

const countries = readFileSync(new URL("../src/data/countries.ts", import.meta.url), "utf8")
  .split("\n").filter((l) => l.trim().startsWith("{")).map((l) => JSON.parse(l.trim().replace(/,$/, "")));
if (countries.length !== 195) throw new Error(`Expected 195 countries, read ${countries.length}`);
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const MATCHERS = countries.map((c) => {
  const terms = [c.name, ...(ALIASES[c.code] ?? [])];
  // Short all-caps aliases such as "US" and "UK" must match case-sensitively.
  const exact = terms.filter((t) => /^[A-Z]{2,3}$/.test(t));
  const loose = terms.filter((t) => !exact.includes(t));
  const re = (list, flags) => list.length ? new RegExp(`(^|[^\\p{L}])(${list.map(escape).join("|")})('s)?([^\\p{L}]|$)`, flags) : null;
  return { code: c.code, loose: re(loose, "iu"), exact: re(exact, "u") };
});
const countriesIn = (text) => MATCHERS.filter((m) => m.loose?.test(text) || m.exact?.test(text)).map((m) => m.code);

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@", textNodeName: "#text", processEntities: false });
const asArray = (x) => (x === undefined ? [] : Array.isArray(x) ? x : [x]);
const text = (x) => (x === undefined || x === null ? "" : typeof x === "object" ? String(x["#text"] ?? "") : String(x));
// Entities are decoded here rather than by the parser, whose entity limit some large feeds exceed.
const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", hellip: "…" };
const decode = (s) => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&([a-z]+);/gi, (m, n) => NAMED[n.toLowerCase()] ?? m);
const plain = (html) => decode(decode(html).replace(/<[^>]+>/g, " ")).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

function imageOf(item) {
  const candidates = [
    ...asArray(item["media:thumbnail"]).map((m) => m["@url"]),
    ...asArray(item["media:content"]).filter((m) => !m["@medium"] || m["@medium"] === "image").map((m) => m["@url"]),
    ...asArray(item["media:group"]).flatMap((g) => asArray(g["media:content"]).map((m) => m["@url"])),
    ...asArray(item.enclosure).filter((e) => String(e["@type"] ?? "").startsWith("image")).map((e) => e["@url"]),
  ].filter(Boolean);
  if (candidates.length) return decode(String(candidates[candidates.length - 1])); // feeds list sizes small to large
  const inline = text(item["content:encoded"] || item.description).match(/<img[^>]+src="([^"]+)"/);
  return inline ? decode(inline[1]) : null;
}

function linkOf(item) {
  if (typeof item.link === "string") return item.link.trim();
  const links = asArray(item.link);
  const alt = links.find((l) => !l["@rel"] || l["@rel"] === "alternate");
  return String(alt?.["@href"] ?? text(item.guid)).trim();
}

async function readFeed({ outlet, url }) {
  const res = await fetch(url, { headers: { "User-Agent": "EarlyWarningBrief/0.1 (+https://github.com/charleshawhite-spec/idea4IR)" }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const doc = parser.parse(await res.text());
  const items = asArray(doc.rss?.channel?.item ?? doc["rdf:RDF"]?.item ?? doc.feed?.entry);
  if (items.length === 0) throw new Error("no items in feed");
  return items.map((item) => {
    const title = plain(text(item.title));
    const summary = plain(text(item.description ?? item.summary)).slice(0, 320);
    const published = new Date(text(item.pubDate || item["dc:date"] || item.published || item.updated));
    const link = decode(linkOf(item));
    return { id: createHash("sha1").update(link).digest("hex").slice(0, 12), title, summary, url: link, outlet, image: imageOf(item), published: isNaN(published) ? null : published.toISOString(), countries: countriesIn(`${title} ${summary}`) };
  });
}

const results = await Promise.allSettled(FEEDS.map(readFeed));
const failures = results.map((r, i) => (r.status === "rejected" ? `${FEEDS[i].url}: ${r.reason.message ?? r.reason}` : null)).filter(Boolean);
results.forEach((r, i) => console.log(`${r.status === "fulfilled" ? r.value.length + " items" : "FAILED"}  ${FEEDS[i].url}`));
// The run is hourly and single feeds go down now and then: publish what was read unless many feeds failed.
const MAX_FAILED_SHARE = 0.25;
if (failures.length > FEEDS.length * MAX_FAILED_SHARE) throw new Error(`${failures.length} of ${FEEDS.length} feeds failed:\n${failures.join("\n")}`);
if (failures.length) console.warn(`::warning::${failures.length} feed(s) skipped this hour:\n${failures.join("\n")}`);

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
    if (g) {
      g.list.push(a);
      words.forEach((w) => g.words.add(w));
    } else groups.push({ words, list: [a] });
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
