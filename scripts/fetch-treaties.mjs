// Writes public/news/treaties.json: the latest signatures, ratifications, accessions and other treaty actions
// deposited with the UN Secretary-General, from the "Latest depositary notifications" list of the UN Treaty
// Collection (treaties.un.org). The page shows only the newest notifications, so each run adds them to the
// previously published file (downloaded by the workflow) and the history builds up.
import { existsSync, readFileSync } from "node:fs";
import { countries, plain } from "./lib/feeds.mjs";
import { get, writeNews } from "./lib/http.mjs";

const BASE = "https://treaties.un.org";
const KEEP = 600;
const PREVIOUS = new URL("../public/news/treaties.json", import.meta.url);
const BY_NAME = new Map(countries.map((c) => [c.name.toLowerCase(), c.code]));
// Participant names the UN uses that differ from ours.
const UN_NAMES = { "united kingdom of great britain and northern ireland": "GB", "united states of america": "US", "russian federation": "RU", "republic of korea": "KR", "democratic people's republic of korea": "KP", "iran (islamic republic of)": "IR", "syrian arab republic": "SY", "viet nam": "VN", "lao people's democratic republic": "LA", "republic of moldova": "MD", "united republic of tanzania": "TZ", "bolivia (plurinational state of)": "BO", "venezuela (bolivarian republic of)": "VE", "democratic republic of the congo": "CD", congo: "CG", "côte d'ivoire": "CI", "türkiye": "TR", "brunei darussalam": "BN", "cabo verde": "CV", "state of palestine": "PS", "holy see": "VA", "netherlands (kingdom of the)": "NL", "micronesia (federated states of)": "FM" };

const html = await (await get(`${BASE}/pages/CNs.aspx?cnTab=tab1&clang=_en`)).text();
// The grid holds a pager row with its own nested table, so rows are read from the grid's start onwards and the
// header is the row that names the columns.
const start = html.search(/<table[^>]*dgLatestCNs/);
if (start < 0) throw new Error("No dgLatestCNs table on the UN Treaty Collection page");
const rows = [...html.slice(start).matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((r) => [...r[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((c) => c[1]));
const head = rows.map((r) => r.map(plain)).find((r) => r.includes("Date of Issuance"));
if (!head) throw new Error("No header row naming \"Date of Issuance\" in the dgLatestCNs table");
const col = (name) => {
  const i = head.indexOf(name);
  if (i < 0) throw new Error(`Column "${name}" not found; columns: ${head.join(" | ")}`);
  return i;
};
const [cDate, cNumber, cWho, cAction, cRef, cTreaty] = ["Date of Issuance", "CN Number", "Participant", "Action", "Treaty Reference", "Treaty in English"].map(col);

const latest = rows.filter((r) => r.length === head.length && /^\d{2}\/\d{2}\/\d{4}$/.test(plain(r[cDate]))).map((r) => {
  const [d, m, y] = plain(r[cDate]).split("/");
  const who = plain(r[cWho]);
  const pdf = r.join(" ").match(/href="([^"]*-Eng\.pdf)"/i)?.[1];
  return {
    id: pdf ? pdf.split("/").pop().replace(/-Eng\.pdf$/i, "") : `CN.${plain(r[cNumber])}.${y}`,
    date: `${y}-${m}-${d}`,
    participant: who,
    country: UN_NAMES[who.toLowerCase()] ?? BY_NAME.get(who.toLowerCase()) ?? null,
    action: plain(r[cAction]),
    ref: plain(r[cRef]),
    treaty: plain(r[cTreaty]),
    url: pdf ? new URL(pdf.replace(/^\/Publication/, "/doc/Publication"), BASE).href : `${BASE}/Pages/CNs.aspx?cnTab=tab1&clang=_en`,
  };
});
if (latest.length === 0 || latest.some((n) => !/^\d{4}-\d{2}-\d{2}$/.test(n.date) || !n.treaty)) throw new Error("Unexpected rows in the depositary notifications table");

const previous = existsSync(PREVIOUS) ? JSON.parse(readFileSync(PREVIOUS, "utf8")).notifications : [];
const merged = new Map([...previous, ...latest].map((n) => [n.id, n]));
const notifications = [...merged.values()].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, KEEP);
writeNews("treaties.json", { notifications });
console.log(`Read ${latest.length} notifications, ${notifications.length} kept`);
