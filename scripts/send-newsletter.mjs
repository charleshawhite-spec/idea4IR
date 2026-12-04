// Emails the day's most-reported stories to the Buttondown newsletter's subscribers.
// Needs BUTTONDOWN_API_KEY (a repository secret). Sends only when SEND=yes; otherwise it prints the email.
// Buttondown keeps the subscriber list and handles unsubscribing, so the site never stores an address.
import { existsSync, readFileSync } from "node:fs";

const API = "https://api.buttondown.com/v1";
const SITE = "https://charleshawhite-spec.github.io/idea4IR/";
const TOP = 10;

const key = process.env.BUTTONDOWN_API_KEY;
if (!key) throw new Error("BUTTONDOWN_API_KEY is not set. Add it under the repository's Settings > Secrets and variables > Actions.");
const headers = { Authorization: `Token ${key}`, "Content-Type": "application/json", "X-API-Version": "2026-04-01" };

async function call(method, path, body) {
  const res = await fetch(`${API}${path}`, { method, headers: { ...headers, ...(method === "POST" ? { "X-Buttondown-Live-Dangerously": "true" } : {}) }, body: body && JSON.stringify(body) });
  const text = await res.text();
  if (!res.ok) throw new Error(`Buttondown ${method} ${path} returned ${res.status}: ${text.slice(0, 300)}`);
  return JSON.parse(text);
}

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const { articles, stories } = JSON.parse(read("../public/news/articles.json"));
const countryName = Object.fromEntries(read("../src/data/countries.ts").split("\n").filter((l) => l.trim().startsWith("{")).map((l) => JSON.parse(l.trim().replace(/,$/, ""))).map((c) => [c.code, c.name]));
const outletName = Object.fromEntries([...read("../src/data/outlets.ts").matchAll(/id: "([^"]+)", name: "([^"]+)"/g)].map((m) => [m[1], m[2]]));
const byId = new Map(articles.map((a) => [a.id, a]));

// Most-reported first; a story filed under several countries is listed once.
const seen = new Set();
const top = stories
  .map((s) => ({ ...s, list: s.articles.map((id) => byId.get(id)) }))
  .map((s) => ({ ...s, outlets: [...new Set(s.list.map((a) => a.outlet))] }))
  .sort((a, b) => b.outlets.length - a.outlets.length || b.list[0].published.localeCompare(a.list[0].published))
  .filter((s) => (seen.has(s.articles[0]) ? false : seen.add(s.articles[0])))
  .slice(0, TOP);
if (top.length === 0) throw new Error("No stories to send");

// Today's regional summaries, when the site run has written them (the workflow downloads the published file).
const REGIONS = new URL("../public/news/regions.json", import.meta.url);
const regionsFile = existsSync(REGIONS) ? JSON.parse(readFileSync(REGIONS, "utf8")) : null;
const regions = regionsFile?.date === new Date().toISOString().slice(0, 10) ? regionsFile.regions : [];
console.log(regions.length ? `Including ${regions.length} regional summaries` : "No regional summaries from today; leaving them out");

const day = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const subject = `${day}: ${top[0].list[0].title}`;
const body = [
  `The ${top.length} stories reported by the most outlets in the last three days. Every headline links to the original article.`,
  "",
  ...top.flatMap((s, i) => [
    `**${i + 1}. ${countryName[s.country]}${s.topic ? ` · ${s.topic}` : ""}**  `,
    `[${s.list[0].title}](${s.list[0].url})  `,
    `Reported by ${s.outlets.map((o) => outletName[o] ?? o).join(", ")}`,
    "",
  ]),
  ...(regions.length ? ["**The day by region**", "", ...regions.flatMap((r) => [`*${r.name}.* ${r.summary}`, ""]), `More on the [regions page](${SITE}#regions).`, ""] : []),
  `Rank stories by your own countries and topics at [Early Warning Brief](${SITE}). Headlines are grouped automatically and not checked by an editor.`,
].join("\n");

const { results } = await call("GET", "/newsletters");
console.log(`Newsletter: ${results.map((n) => `${n.name} (username ${n.username})`).join(", ")}`);
console.log(`Subject: ${subject}\n\n${body}\n`);
if (process.env.SEND !== "yes") {
  console.log("Not sent: set SEND=yes to send.");
} else {
  const email = await call("POST", "/emails", { subject, body, status: "about_to_send" });
  console.log(`Queued email ${email.id} to all subscribers`);
}
