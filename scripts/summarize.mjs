// Writes public/news/summaries.json: short AI summaries for today's most-reported stories, based only on
// the headlines and summaries of their linked articles. Uses GitHub Models, which is free within its rate
// limits and needs no extra account: in GitHub Actions the built-in GITHUB_TOKEN (permission models: read) is enough.
import { readFileSync, writeFileSync } from "node:fs";

const NEWS = new URL("../public/news/", import.meta.url);
const ENDPOINT = "https://models.github.ai/inference/chat/completions";
const MODEL = "openai/gpt-4o-mini";
const TOP = 30; // stories summarised per run
const BATCH = 6; // stories per request

const token = process.env.GITHUB_TOKEN;
if (!token) throw new Error("GITHUB_TOKEN is not set. In GitHub Actions, pass secrets.GITHUB_TOKEN with permission models: read.");

const { articles, stories } = JSON.parse(readFileSync(new URL("articles.json", NEWS), "utf8"));
const byId = new Map(articles.map((a) => [a.id, a]));

// The same story can appear under several countries; summarise each lead article once.
const seen = new Set();
const top = stories
  .map((s) => ({ ...s, list: s.articles.map((id) => byId.get(id)), outlets: new Set(s.articles.map((id) => byId.get(id).outlet)).size }))
  .sort((a, b) => b.outlets - a.outlets || b.list[0].published.localeCompare(a.list[0].published))
  .filter((s) => (seen.has(s.articles[0]) ? false : seen.add(s.articles[0])))
  .slice(0, TOP);

const SYSTEM = `You write short notes for a political early-warning brief read by diplomats, NGOs, international organisations and companies.
Rules:
- Use ONLY the headlines and article summaries given for each story. Do not add any fact, name, number, date or quote that is not in them.
- If the material is too thin to say more than the headline, say only what it supports.
- Neutral tone. No opinions about who is right.
- "implications" describe what a reader of each type might want to watch. Frame them as possibilities ("may", "could"), never as facts.
Return JSON exactly like: {"stories":[{"id":"...","summary":"At most two sentences.","implications":{"country":"One sentence for a foreign ministry.","ngo":"One sentence for an NGO.","igo":"One sentence for an international organisation.","mnc":"One sentence for a multinational company."}}]}`;

async function summarise(batch) {
  const input = batch.map((s) => ({ id: s.articles[0], country: s.country, articles: s.list.map((a) => ({ outlet: a.outlet, headline: a.title, summary: a.summary })) }));
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json" },
    body: JSON.stringify({ model: MODEL, temperature: 0.2, response_format: { type: "json_object" }, messages: [{ role: "system", content: SYSTEM }, { role: "user", content: JSON.stringify(input) }] }),
  });
  const body = await res.text();
  if (!res.ok || !body.startsWith("{")) throw new Error(`GitHub Models returned ${res.status} ${res.url} ${JSON.stringify([...res.headers])}: ${body.slice(0, 300)}`);
  const out = JSON.parse(JSON.parse(body).choices[0].message.content).stories;
  for (const s of batch) {
    const item = out.find((o) => o.id === s.articles[0]);
    const ok = item && typeof item.summary === "string" && ["country", "ngo", "igo", "mnc"].every((k) => typeof item.implications?.[k] === "string");
    if (!ok) throw new Error(`Model answer is missing or malformed for story ${s.articles[0]}: ${JSON.stringify(item)}`);
  }
  return out;
}

const items = {};
for (let i = 0; i < top.length; i += BATCH) {
  for (const o of await summarise(top.slice(i, i + BATCH))) items[o.id] = { summary: o.summary, implications: o.implications };
}
writeFileSync(new URL("summaries.json", NEWS), JSON.stringify({ model: MODEL, generatedAt: new Date().toISOString(), items }));
console.log(`Summarised ${Object.keys(items).length} stories with ${MODEL}`);
const first = Object.values(items)[0];
if (first) console.log(`  e.g. ${first.summary}`);
