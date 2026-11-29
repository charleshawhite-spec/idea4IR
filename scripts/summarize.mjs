// Writes public/news/summaries.json: short AI summaries of the most-reported stories, written by Google Gemini
// (free tier) from the headlines and feed summaries of each story's linked articles only.
// Runs in the hourly Pages workflow after `npm run news`. The key comes from the repository secret GEMINI_API_KEY
// and is sent in a request header, never in a URL, a file or a log line.
// A story whose articles have not changed since the last run keeps its previous summary (no new request).
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const NEWS = new URL("../public/news/", import.meta.url);
const OUT = new URL("summaries.json", NEWS);
const MODEL = "gemini-3.5-flash-lite";
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
const TOP = 24; // global top stories summarised per run
const PER_COUNTRY_MAX = 60; // countries whose top story is summarised as well
const BATCH = 6; // stories per request; 4 requests an hour stays far inside the free limits
const MAX_ARTICLES = 10; // per story sent to the model
// Gemini must answer in exactly this shape.
const SCHEMA = {
  type: "OBJECT",
  properties: { stories: { type: "ARRAY", items: { type: "OBJECT", properties: { id: { type: "STRING" }, bluf: { type: "STRING" }, summary: { type: "STRING" }, watch: { type: "STRING" } }, required: ["id", "bluf", "summary", "watch"] } } },
  required: ["stories"],
};

const key = process.env.GEMINI_API_KEY;
if (!key) throw new Error("GEMINI_API_KEY is not set. Add it as a repository secret and pass it to this step.");

const { articles, stories } = JSON.parse(readFileSync(new URL("articles.json", NEWS), "utf8"));
const byId = new Map(articles.map((a) => [a.id, a]));
// The workflow downloads the published file first, so unchanged stories are not summarised again.
const previous = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")).items : [];
const cacheKey = (ids) => [...ids].sort().join(" ");
const cached = new Map(previous.filter((p) => typeof p.bluf === "string").map((p) => [cacheKey(p.articles), p]));

// The same story can appear under several countries; take each lead article once, most outlets first.
const seen = new Set();
const ranked = stories
  .map((s) => ({ ...s, list: s.articles.map((id) => byId.get(id)), outlets: new Set(s.articles.map((id) => byId.get(id).outlet)).size }))
  .filter((s) => s.outlets >= 2)
  .sort((a, b) => b.outlets - a.outlets || b.list[0].published.localeCompare(a.list[0].published))
  .filter((s) => (seen.has(s.articles[0]) ? false : seen.add(s.articles[0])));
// The global top stories, plus each country's most-reported story with three or more outlets (for the Business brief).
const perCountry = new Map();
for (const s of ranked) if (s.outlets >= 3 && !perCountry.has(s.country)) perCountry.set(s.country, s);
const top = [...new Set([...ranked.slice(0, TOP), ...[...perCountry.values()].slice(0, PER_COUNTRY_MAX)])];

const SYSTEM = `You summarise news stories for a political early-warning brief.
Rules:
- Use ONLY the headlines and article summaries given for each story. Do not add any fact, name, number, date, quote or background that is not in them.
- Where the articles disagree, say so and name the outlets.
- If the material is too thin to say more than the headline, say only what it supports.
- Neutral tone. No opinions, no predictions.
- "bluf": the bottom line in one short sentence.
- "summary": the key facts in at most three sentences.
- "watch": one sentence on what comes next, but only an event or decision the articles themselves say is expected (a vote, a deadline, talks, a court date). If they mention none, return an empty string.
Answer with one summary per story id given; never repeat the input.`;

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

async function summarise(batch) {
  const input = batch.map((s) => ({ id: s.id, articles: s.list.slice(0, MAX_ARTICLES).map((a) => ({ outlet: a.outlet, headline: a.title, summary: a.summary.slice(0, 400) })) }));
  const res = await post(
    JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ role: "user", parts: [{ text: JSON.stringify(input) }] }],
      generationConfig: { temperature: 0.2, responseMimeType: "application/json", responseSchema: SCHEMA },
    }),
  );
  const body = await res.text();
  if (!res.ok) throw new Error(`Gemini returned ${res.status}: ${body.slice(0, 300)}`);
  const out = JSON.parse(JSON.parse(body).candidates[0].content.parts[0].text).stories;
  return batch.map((s) => {
    const item = out.find((o) => o.id === s.id);
    if (typeof item?.summary !== "string" || typeof item.bluf !== "string" || typeof item.watch !== "string") throw new Error(`Gemini's answer is incomplete for story ${s.id}: ${JSON.stringify(item)}`);
    return { articles: s.articles, read: Math.min(s.articles.length, MAX_ARTICLES), bluf: item.bluf, summary: item.summary, watch: item.watch, generatedAt: new Date().toISOString() };
  });
}

const items = [];
const todo = [];
for (const s of top) {
  const hit = cached.get(cacheKey(s.articles));
  if (hit) items.push(hit);
  else todo.push(s);
}
for (let i = 0; i < todo.length; i += BATCH) {
  if (i > 0) await new Promise((r) => setTimeout(r, 5000)); // stay under the free tier's requests per minute
  items.push(...(await summarise(todo.slice(i, i + BATCH))));
}

writeFileSync(OUT, JSON.stringify({ model: MODEL, items }));
console.log(`${items.length} story summaries: ${todo.length} new from ${MODEL}, ${items.length - todo.length} unchanged`);
for (const item of items.slice(0, 3)) console.log(`  ${byId.get(item.articles[0]).title}\n    -> ${item.summary}`);
