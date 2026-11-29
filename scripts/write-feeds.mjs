// Writes public/feeds/<ISO code>.xml: an RSS feed per country with its stories from the last three days.
// Readers can turn a feed into email alerts with a free RSS-to-email service, or read it in any feed reader.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const SITE = "https://charleshawhite-spec.github.io/idea4IR/";
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const { articles, stories } = JSON.parse(read("../public/news/articles.json"));
const countries = read("../src/data/countries.ts").split("\n").filter((l) => l.trim().startsWith("{")).map((l) => JSON.parse(l.trim().replace(/,$/, "")));
const outletName = Object.fromEntries([...read("../src/data/outlets.ts").matchAll(/id: "([^"]+)", name: "([^"]+)"/g)].map((m) => [m[1], m[2]]));
const byId = new Map(articles.map((a) => [a.id, a]));
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]);

const out = new URL("../public/feeds/", import.meta.url);
mkdirSync(out, { recursive: true });
let written = 0;
for (const c of countries) {
  const items = stories
    .filter((s) => s.country === c.code)
    .map((s) => ({ ...s, list: s.articles.map((id) => byId.get(id)) }))
    .sort((a, b) => b.list[0].published.localeCompare(a.list[0].published))
    .slice(0, 30)
    .map((s) => {
      const lead = s.list[0];
      const outlets = [...new Set(s.list.map((a) => outletName[a.outlet] ?? a.outlet))];
      const text = `${lead.summary ? `${lead.summary} ` : ""}Reported by ${outlets.join(", ")}.`;
      return `<item><title>${esc(lead.title)}</title><link>${esc(lead.url)}</link><guid isPermaLink="false">${esc(s.id)}</guid><pubDate>${new Date(lead.published).toUTCString()}</pubDate><description>${esc(text)}</description></item>`;
    });
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(c.name)}, Early Warning Brief</title><link>${SITE}</link><description>News stories naming ${esc(c.name)}, grouped from international and regional outlets every hour.</description>${items.join("")}</channel></rss>`;
  writeFileSync(new URL(`${c.code}.xml`, out), xml);
  written++;
}
console.log(`Wrote ${written} country feeds`);
