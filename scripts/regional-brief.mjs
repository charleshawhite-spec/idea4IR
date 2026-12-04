// Writes public/news/regions.json: a short summary of the day for each world region, written once a day by Google
// Gemini (free tier) from the headlines and feed summaries of the region's most-reported stories only.
// Runs in the hourly Pages workflow; the published file is downloaded first, and when it is already from today
// nothing is sent. GEMINI_API_KEY comes from the repository secret and is sent only in a request header.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { countries } from "./lib/feeds.mjs";

const NEWS = new URL("../public/news/", import.meta.url);
const OUT = new URL("regions.json", NEWS);
const MODEL = "gemini-3.5-flash-lite";
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
const STORIES = 12; // per region sent to the model
const SOURCES = 5; // per region linked on the page
const today = new Date().toISOString().slice(0, 10);

if (existsSync(OUT) && JSON.parse(readFileSync(OUT, "utf8")).date === today) {
  console.log(`The regional summaries for ${today} are already written`);
  process.exit(0);
}
const key = process.env.GEMINI_API_KEY;
if (!key) throw new Error("GEMINI_API_KEY is not set. Add it as a repository secret and pass it to this step.");

const REGIONS = {
  Africa: (c) => c.region === "Africa",
  Americas: (c) => c.region === "Americas",
  Europe: (c) => c.region === "Europe",
  "Middle East": (c) => c.subregion === "Western Asia",
  "Asia and the Pacific": (c) => (c.region === "Asia" && c.subregion !== "Western Asia") || c.region === "Oceania",
};
const regionOf = Object.fromEntries(countries.map((c) => [c.code, Object.keys(REGIONS).find((r) => REGIONS[r](c))]));
const nameOf = Object.fromEntries(countries.map((c) => [c.code, c.name]));

const { articles, stories } = JSON.parse(readFileSync(new URL("articles.json", NEWS), "utf8"));
const byId = new Map(articles.map((a) => [a.id, a]));
// Most-reported first; a story filed under several countries counts once.
const seen = new Set();
const ranked = stories
  .map((s) => ({ ...s, list: s.articles.map((id) => byId.get(id)), outlets: new Set(s.articles.map((id) => byId.get(id).outlet)).size }))
  .filter((s) => s.outlets >= 2)
  .sort((a, b) => b.outlets - a.outlets || b.list[0].published.localeCompare(a.list[0].published))
  .filter((s) => (seen.has(s.articles[0]) ? false : seen.add(s.articles[0])));
const input = Object.keys(REGIONS).map((region) => ({
  region,
  stories: ranked.filter((s) => regionOf[s.country] === region).slice(0, STORIES),
}));
if (input.some((r) => r.stories.length === 0)) throw new Error(`No stories for ${input.filter((r) => r.stories.length === 0).map((r) => r.region).join(", ")}`);

const SYSTEM = `You write the daily regional summary of a political early-warning brief.
Rules:
- Use ONLY the headlines and article summaries given. Do not add any fact, name, number, date, quote or background that is not in them.
- For each region, write at most four sentences on the most important developments, most-reported first.
- Neutral tone. No opinions, no predictions, no advice.
- Plain words; name the countries.
Answer with one summary per region given, using the region names exactly as given.`;
const SCHEMA = {
  type: "OBJECT",
  properties: { regions: { type: "ARRAY", items: { type: "OBJECT", properties: { region: { type: "STRING" }, summary: { type: "STRING" } }, required: ["region", "summary"] } } },
  required: ["regions"],
};
const prompt = input.map((r) => ({
  region: r.region,
  stories: r.stories.map((s) => ({ country: nameOf[s.country], outlets: s.outlets, articles: s.list.slice(0, 5).map((a) => ({ headline: a.title, summary: a.summary.slice(0, 300) })) })),
}));

// Gemini answers 503 when busy and 429 at the free-tier rate limit; both pass within a minute or so.
async function post(body, tries = 4) {
  const res = await fetch(ENDPOINT, { method: "POST", headers: { "x-goog-api-key": key, "Content-Type": "application/json" }, body });
  if ((res.status === 503 || res.status === 429) && tries > 1) {
    console.log(`Gemini returned ${res.status}; retrying in 30 s`);
    await new Promise((r) => setTimeout(r, 30000));
    return post(body, tries - 1);
  }
  return res;
}
const res = await post(JSON.stringify({
  systemInstruction: { parts: [{ text: SYSTEM }] },
  contents: [{ role: "user", parts: [{ text: JSON.stringify(prompt) }] }],
  generationConfig: { temperature: 0.2, responseMimeType: "application/json", responseSchema: SCHEMA },
}));
const body = await res.text();
if (!res.ok) throw new Error(`Gemini returned ${res.status}: ${body.slice(0, 300)}`);
const out = JSON.parse(JSON.parse(body).candidates[0].content.parts[0].text).regions;

const regions = input.map((r) => {
  const summary = out.find((o) => o.region === r.region)?.summary;
  if (typeof summary !== "string" || !summary.trim()) throw new Error(`Gemini's answer has no summary for ${r.region}: ${JSON.stringify(out)}`);
  return { name: r.region, summary, stories: r.stories.slice(0, SOURCES).map((s) => ({ title: s.list[0].title, url: s.list[0].url, country: s.country, outlets: s.outlets })) };
});
writeFileSync(OUT, JSON.stringify({ date: today, model: MODEL, generatedAt: new Date().toISOString(), regions }));
console.log(`Wrote regional summaries for ${today}`);
for (const r of regions) console.log(`  ${r.name}: ${r.summary}`);
