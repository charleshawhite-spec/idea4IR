// Writes public/news/risk.json: a simple risk score per country, from data the site already has, and a daily
// history so the Risk page can list countries whose score is rising. Runs after the other data steps.
// The score (0 to 100) adds four parts, each shown on the page:
//   conflict   up to 40: deaths in organised violence in the UCDP months on the Conflict page (10 × log10(1 + deaths))
//   headlines  up to 30: headlines of the last three days that name the country with an alarm word (15 × log10(1 + n))
//   election   15 if a national election is within 30 days, 10 if within 90
//   sanctions  up to 15: 5 for each sanctioned name found in news about the country
// The previously published file is downloaded by the workflow first; it carries the history.
import { existsSync, readFileSync } from "node:fs";
import { countries } from "./lib/feeds.mjs";
import { writeNews } from "./lib/http.mjs";

const NEWS = new URL("../public/news/", import.meta.url);
const read = (name) => {
  const url = new URL(name, NEWS);
  if (!existsSync(url)) throw new Error(`public/news/${name} is missing; the risk score needs it`);
  return JSON.parse(readFileSync(url, "utf8"));
};
const { articles } = read("articles.json");
const conflict = read("conflict.json");
const { elections } = read("elections.json");
const sanctions = read("sanctions.json");
const previous = existsSync(new URL("risk.json", NEWS)) ? read("risk.json").history : {};

const HISTORY_DAYS = 30;
const ALARM = /\b(attack\w*|kill\w*|dead|deaths?|strikes?|airstrikes?|bomb\w*|shell(ing|ed)|missiles?|drones?|clash\w*|fighting|offensive|invasion|invade\w*|troops|coup|protest\w*|riots?|unrest|crackdown|massacre|hostages?|war|siege|explosion|militants?|insurgent\w*|terror\w*|famine|evacuat\w*|emergency|curfew|martial law)\b/i;
const today = new Date().toISOString().slice(0, 10);
const daysUntil = (date) => (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000;
const log = (n, k) => Math.round(k * Math.log10(1 + n));

const alarms = {};
const articleCountries = new Map();
for (const a of articles) {
  articleCountries.set(a.id, a.countries);
  if (ALARM.test(a.title)) for (const c of a.countries) alarms[c] = (alarms[c] ?? 0) + 1;
}
const sanctioned = {};
for (const m of sanctions.matches) for (const c of new Set(m.articles.flatMap((a) => articleCountries.get(a.id) ?? []))) sanctioned[c] = (sanctioned[c] ?? 0) + 1;

const scores = {};
for (const { code } of countries) {
  const deaths = conflict.byCountry[code]?.deaths ?? 0;
  const next = elections.filter((e) => e.country === code && daysUntil(e.date) >= 0).map((e) => daysUntil(e.date)).sort((a, b) => a - b)[0];
  const parts = {
    conflict: Math.min(40, log(deaths, 10)),
    headlines: Math.min(30, log(alarms[code] ?? 0, 15)),
    election: next === undefined ? 0 : next <= 30 ? 15 : next <= 90 ? 10 : 0,
    sanctions: Math.min(15, 5 * (sanctioned[code] ?? 0)),
  };
  const score = parts.conflict + parts.headlines + parts.election + parts.sanctions;
  scores[code] = { score, ...parts, deaths, alarms: alarms[code] ?? 0, names: sanctioned[code] ?? 0, electionInDays: next ?? null };
}

// One entry per day: the latest run of the day replaces the earlier ones. Only scores above zero are kept.
const history = { ...previous, [today]: Object.fromEntries(Object.entries(scores).filter(([, s]) => s.score > 0).map(([c, s]) => [c, s.score])) };
const days = Object.keys(history).sort().slice(-HISTORY_DAYS);
writeNews("risk.json", { date: today, conflictFrom: conflict.from, conflictTo: conflict.to, scores, history: Object.fromEntries(days.map((d) => [d, history[d]])) });
const top = Object.entries(scores).sort((a, b) => b[1].score - a[1].score).slice(0, 5);
console.log(`Wrote risk scores for ${countries.length} countries, ${days.length} days of history. Highest: ${top.map(([c, s]) => `${c} ${s.score}`).join(", ")}`);
