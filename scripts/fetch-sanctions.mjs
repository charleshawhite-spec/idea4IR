// Writes public/news/sanctions.json: the people, companies and ships on the US (OFAC), UN, EU and UK sanctions
// lists whose names appear in this hour's news, and everyone the EU, UK and UN listed in the last 30 days.
// Runs hourly in the Pages workflow after `npm run news`. All four lists are free public downloads.
//
// Matching is by full name only, so it can be wrong: a common name can belong to someone else.
// To keep false matches down, a name must have at least two words that are not company suffixes,
// an entity name cannot be made only of generic words such as "ministry" or "defence",
// a ship must be named right after a word such as "tanker", and each match carries a confidence:
// high for a person's name of three or more words or a company name of three or more words, medium otherwise.
import { readFileSync, writeFileSync } from "node:fs";
import { XMLParser } from "fast-xml-parser";

const LISTS = {
  ofac: { name: "US Treasury OFAC SDN list", url: "https://sanctionslistservice.ofac.treas.gov/api/PublicationPreview/exports/SDN.CSV", page: "https://sanctionssearch.ofac.treas.gov/" },
  ofacAlt: { url: "https://sanctionslistservice.ofac.treas.gov/api/PublicationPreview/exports/ALT.CSV" },
  un: { name: "UN Security Council consolidated list", url: "https://scsanctions.un.org/resources/xml/en/consolidated.xml", page: "https://main.un.org/securitycouncil/en/content/un-sc-consolidated-list" },
  eu: { name: "EU consolidated financial sanctions list", url: "https://webgate.ec.europa.eu/fsd/fsf/public/files/csvFullSanctionsList_1_1/content?token=dG9rZW4tMjAxNw", page: "https://www.sanctionsmap.eu/" },
  uk: { name: "UK sanctions list (FCDO)", url: "https://sanctionslist.fcdo.gov.uk/docs/UK-Sanctions-List.csv", page: "https://www.gov.uk/government/publications/the-uk-sanctions-list" },
};
const RECENT_DAYS = 30;
const MAX_RECENT = 300;

const download = async (url) => {
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(180000) });
  if (!res.ok) throw new Error(`${url} returned ${res.status}`);
  return res.text();
};

/** Minimal RFC 4180 reader: quoted fields may hold the separator, doubled quotes and line breaks. */
function csv(text, sep) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) { row.push(field); field = ""; }
    else if (ch === "\n") { row.push(field.replace(/\r$/, "")); rows.push(row); row = []; field = ""; }
    else field += ch;
  }
  if (field || row.length) rows.push([...row, field]);
  return rows;
}
const columns = (header, names) => names.map((n) => {
  const k = header.indexOf(n);
  if (k < 0) throw new Error(`Column "${n}" is missing from: ${header.slice(0, 20).join(" | ")}`);
  return k;
});

// ---- Read the four lists into one shape: { list, ref, name, type, program, listed }
const entries = [];
const add = (list, ref, name, type, program, listed) => {
  const clean = name.replace(/\s+/g, " ").trim();
  if (clean && clean !== "-0-") entries.push({ list, ref, name: clean, type, program, listed: listed || null });
};
const isoFromDmy = (d) => (/^\d{2}\/\d{2}\/\d{4}$/.test(d) ? `${d.slice(6)}-${d.slice(3, 5)}-${d.slice(0, 2)}` : null);

// OFAC: no header. ent_num, name ("LAST, First" for people), type ("individual", "vessel", "-0-" for entities), program, …
const ofacType = new Map();
for (const r of csv(await download(LISTS.ofac.url), ",")) {
  if (r.length < 4) continue;
  const type = r[2].trim() === "individual" ? "person" : r[2].trim() === "vessel" ? "vessel" : "entity";
  const name = type === "person" && r[1].includes(", ") ? r[1].split(", ").reverse().join(" ") : r[1];
  ofacType.set(r[0], { type, program: r[3] });
  add("ofac", r[0], name, type, r[3], null);
}
for (const r of csv(await download(LISTS.ofacAlt.url), ",")) {
  const main = ofacType.get(r[0]);
  if (!main || r.length < 4) continue;
  add("ofac", r[0], main.type === "person" && r[3].includes(", ") ? r[3].split(", ").reverse().join(" ") : r[3], main.type, main.program, null);
}

// UN: XML with INDIVIDUAL and ENTITY records; aliases of quality "Low" are skipped.
const un = new XMLParser({ ignoreAttributes: true }).parse(await download(LISTS.un.url)).CONSOLIDATED_LIST;
const arr = (x) => (x === undefined ? [] : Array.isArray(x) ? x : [x]);
for (const p of arr(un.INDIVIDUALS?.INDIVIDUAL)) {
  const name = [p.FIRST_NAME, p.SECOND_NAME, p.THIRD_NAME, p.FOURTH_NAME].filter(Boolean).join(" ");
  add("un", p.REFERENCE_NUMBER, name, "person", p.UN_LIST_TYPE, p.LISTED_ON);
  for (const a of arr(p.INDIVIDUAL_ALIAS)) if (a.QUALITY !== "Low" && a.ALIAS_NAME) add("un", p.REFERENCE_NUMBER, String(a.ALIAS_NAME), "person", p.UN_LIST_TYPE, p.LISTED_ON);
}
for (const e of arr(un.ENTITIES?.ENTITY)) {
  add("un", e.REFERENCE_NUMBER, String(e.FIRST_NAME), "entity", e.UN_LIST_TYPE, e.LISTED_ON);
  for (const a of arr(e.ENTITY_ALIAS)) if (a.QUALITY !== "Low" && a.ALIAS_NAME) add("un", e.REFERENCE_NUMBER, String(a.ALIAS_NAME), "entity", e.UN_LIST_TYPE, e.LISTED_ON);
}

// EU: one row per name, address, birth date…; semicolon separated.
{
  const [header, ...rows] = csv((await download(LISTS.eu.url)).replace(/^﻿/, ""), ";");
  const [cId, cType, cDate, cPub, cProg, cName] = columns(header, ["Entity_LogicalId", "Entity_SubjectType", "Entity_DesignationDate", "Entity_Regulation_PublicationDate", "Entity_Regulation_Programme", "NameAlias_WholeName"]);
  const seen = new Set();
  for (const r of rows) {
    if (!r[cName] || seen.has(`${r[cId]}|${r[cName]}`)) continue;
    seen.add(`${r[cId]}|${r[cName]}`);
    add("eu", r[cId], r[cName], r[cType] === "P" ? "person" : "entity", r[cProg], r[cDate] || r[cPub]);
  }
}

// UK: a "Report Date" line, then a header; Name 1–5 are given names and Name 6 the surname or the entity name.
{
  const [, header, ...rows] = csv(await download(LISTS.uk.url), ",");
  const [cId, cRegime, cType, cDate, ...cNames] = columns(header, ["Unique ID", "Regime Name", "Designation Type", "Date Designated", "Name 1", "Name 2", "Name 3", "Name 4", "Name 5", "Name 6"]);
  const seen = new Set();
  for (const r of rows) {
    const name = cNames.map((k) => r[k]).filter(Boolean).join(" ");
    if (!name || seen.has(`${r[cId]}|${name}`)) continue;
    seen.add(`${r[cId]}|${name}`);
    add("uk", r[cId], name, r[cType] === "Individual" ? "person" : r[cType] === "Ship" ? "vessel" : "entity", r[cRegime], isoFromDmy(r[cDate]));
  }
}

const counts = Object.fromEntries(["ofac", "un", "eu", "uk"].map((l) => [l, new Set(entries.filter((e) => e.list === l).map((e) => e.ref)).size]));
for (const [l, n] of Object.entries(counts)) if (n < 100) throw new Error(`Only ${n} records read from the ${l} list; its format has probably changed`);

// ---- Match names against the news
const norm = (s) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^\p{L}\d]+/gu, " ").trim();
// Words that do not tell one name from another: articles, company forms and Arabic name particles.
const SUFFIX = new Set("of the and de la al el abd abu bin ibn bint co ltd llc limited inc company corp group sa ooo jsc ao pjsc llp gmbh plc fze fzco".split(" "));
const words = (n) => n.split(" ").filter((w) => !SUFFIX.has(w));
// An entity named only with these words ("Ministry of Defence", "Main Directorate") matches every country's news.
const GENERIC = new Set("ministry defence defense energy finance economy main general directorate staff foreign affairs interior intelligence security service services central bank state national committee council office department army navy air force forces guard police agency oil gas port university institute centre center research development investment fund trade trading international global power electric industries industrial union front party movement people popular liberation justice health education culture transport communications federal federation republic".split(" "));
const byName = new Map();
for (const e of entries) {
  const n = norm(e.name);
  if (words(n).length < 2 || n.length < 8) continue;
  if (e.type !== "person" && words(n).every((w) => GENERIC.has(w))) continue;
  if (!byName.has(n)) byName.set(n, []);
  byName.get(n).push(e);
}
// A ship counts only when the text calls it one right before its name ("the tanker Sparta II").
const shipNamed = (text, key) => new RegExp(`(tanker|vessel|ship|freighter|carrier|boat)( the)? ${key}( |$)`).test(text);

const { articles } = JSON.parse(readFileSync(new URL("../public/news/articles.json", import.meta.url), "utf8"));
const found = new Map();
for (const a of articles) {
  const raw = `${a.title}. ${a.summary}`;
  const normed = norm(raw);
  const tokens = normed.split(" ");
  for (let i = 0; i < tokens.length; i++) {
    for (let n = 2; n <= 8 && i + n <= tokens.length; n++) {
      const key = tokens.slice(i, i + n).join(" ");
      const hits = byName.get(key);
      if (!hits) continue;
      const kept = hits.filter((e) => e.type !== "vessel" || shipNamed(normed, key));
      if (!kept.length) continue;
      if (!found.has(key)) found.set(key, { name: kept[0].name, entries: kept, articles: new Map() });
      found.get(key).articles.set(a.id, { id: a.id, title: a.title, url: a.url, outlet: a.outlet, published: a.published });
    }
  }
}
// A shorter name inside a longer matched one ("Ali Khan" in "Ali Khan Mohammed") is dropped.
const keys = [...found.keys()].filter((k, _, all) => !all.some((o) => o !== k && o.includes(k)));
// Spellings of the same listed record ("IRGC", "Islamic Revolution Guards Corps") become one match.
const groups = [];
for (const k of keys) {
  const refs = new Set(found.get(k).entries.map((e) => `${e.list}|${e.ref}`));
  const g = groups.find((x) => [...refs].some((r) => x.refs.has(r)));
  if (g) { g.keys.push(k); refs.forEach((r) => g.refs.add(r)); }
  else groups.push({ keys: [k], refs });
}
const matches = groups
  .map(({ keys: ks }) => {
    const parts = ks.map((k) => found.get(k));
    const all = parts.flatMap((m) => m.entries);
    const best = ks.reduce((x, y) => (words(y).length > words(x).length ? y : x));
    const lists = [...new Map(all.map((e) => [`${e.list}|${e.ref}`, { list: e.list, ref: e.ref, program: e.program, listed: e.listed }])).values()];
    const articles = [...new Map(parts.flatMap((m) => [...m.articles.values()]).map((a) => [a.id, a])).values()];
    return {
      name: found.get(best).name,
      also: ks.filter((k) => k !== best).map((k) => found.get(k).name),
      type: all[0].type,
      confidence: words(best).length >= 3 ? "high" : "medium",
      lists,
      articles: articles.sort((x, y) => y.published.localeCompare(x.published)),
    };
  })
  .sort((a, b) => (a.confidence === b.confidence ? b.articles.length - a.articles.length : a.confidence === "high" ? -1 : 1));

// ---- Newly listed: one row per record, its first name
const since = new Date(Date.now() - RECENT_DAYS * 86400000).toISOString().slice(0, 10);
const recentSeen = new Set();
const recent = entries
  .filter((e) => e.listed && e.listed >= since && !recentSeen.has(`${e.list}|${e.ref}`) && recentSeen.add(`${e.list}|${e.ref}`))
  .sort((a, b) => b.listed.localeCompare(a.listed))
  .slice(0, MAX_RECENT)
  .map(({ list, ref, name, type, program, listed }) => ({ list, ref, name, type, program, listed }));

const lists = Object.fromEntries(["ofac", "un", "eu", "uk"].map((l) => [l, { name: LISTS[l].name, page: LISTS[l].page, records: counts[l] }]));
writeFileSync(new URL("../public/news/sanctions.json", import.meta.url), JSON.stringify({ fetchedAt: new Date().toISOString(), lists, matches, recent }));
// ---- Every name and alias, for screening partner names in the browser (the names a user checks never leave their device).
const records = [];
const recordIndex = new Map();
const names = [];
const seenName = new Set();
for (const e of entries) {
  const id = `${e.list}|${e.ref}`;
  if (!recordIndex.has(id)) {
    recordIndex.set(id, records.length);
    records.push([e.list, e.ref, e.type, e.program, e.name, e.listed]);
  }
  const n = norm(e.name);
  if (n && !seenName.has(`${n}|${id}`)) {
    seenName.add(`${n}|${id}`);
    names.push([n, recordIndex.get(id)]);
  }
}
writeFileSync(new URL("../public/news/sanctions-names.json", import.meta.url), JSON.stringify({ fetchedAt: new Date().toISOString(), lists, records, names }));

console.log(`Read ${entries.length} names (${Object.entries(counts).map(([l, n]) => `${l} ${n}`).join(", ")}); ${byName.size} usable for matching`);
console.log(`${matches.length} listed names in the news (${matches.filter((m) => m.confidence === "high").length} high confidence); ${recent.length} listed in the last ${RECENT_DAYS} days`);
for (const m of matches.slice(0, 25)) console.log(`  [${m.confidence}] ${m.name} (${m.type}; ${m.lists.map((l) => l.list).join(", ")}) in ${m.articles.length}: ${m.articles[0].title}`);
