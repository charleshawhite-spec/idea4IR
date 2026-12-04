// Writes public/news/statements.json: statements by foreign ministries, kept over time. Each run adds the newest
// items to the previously published file (downloaded by the workflow), so the history grows to a year.
// UK FCDO: its Atom feed. China's foreign ministry has no feed, so its spokesperson page (fmprc.gov.cn) is read.
// The US State Department's feed refuses requests from GitHub's servers (HTTP 403), so it is not included.
// A ministry that cannot be read this hour keeps what was read before, and the file names it so the page can say so.
import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { countriesIn, plain, readFeed } from "./lib/feeds.mjs";
import { get, writeNews } from "./lib/http.mjs";

const PREVIOUS = new URL("../public/news/statements.json", import.meta.url);
const KEEP_DAYS = 366;
const MINISTRIES = {
  GB: { name: "UK Foreign Office (FCDO)", feed: "https://www.gov.uk/search/news-and-communications.atom?organisations%5B%5D=foreign-commonwealth-development-office" },
  CN: { name: "China's Foreign Ministry", page: "https://www.fmprc.gov.cn/eng/xw/fyrbt/" },
};

const item = (ministry, title, summary, url, published) => ({
  id: createHash("sha1").update(url).digest("hex").slice(0, 12), ministry, title, summary: summary.slice(0, 400), url, published,
  countries: countriesIn(`${title} ${summary}`).filter((c) => c !== ministry),
});

async function feed(code, url) {
  return (await readFeed({ outlet: code, url })).filter((a) => a.published).map((a) => item(code, a.title, a.summary, a.url, a.published));
}

// Links look like <a href=".../202612/t20261203_12072713.html">Title</a> December 03, 2026
async function china(code, url) {
  const html = await (await get(url)).text();
  const found = [...html.matchAll(/<a[^>]+href="([^"]*\/t(\d{8})_\d+\.html)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => {
    const d = m[2];
    return item(code, plain(m[3]), "", new URL(m[1], url).href, `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}T12:00:00.000Z`);
  });
  if (found.length === 0) throw new Error(`No statements found on ${url}`);
  return found;
}

const codes = Object.keys(MINISTRIES);
const results = await Promise.allSettled(Object.values(MINISTRIES).map((m, i) => (m.feed ? feed(codes[i], m.feed) : china(codes[i], m.page))));
results.forEach((r, i) => r.status === "rejected" && console.error(`${codes[i]}: ${r.reason.message}`));
const failed = codes.filter((_, i) => results[i].status === "rejected");
if (failed.length === codes.length) throw new Error("No ministry could be read");
const latest = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
const previous = existsSync(PREVIOUS) ? JSON.parse(readFileSync(PREVIOUS, "utf8")).statements : [];
const cutoff = new Date(Date.now() - KEEP_DAYS * 86400000).toISOString();
const merged = new Map([...previous, ...latest].map((s) => [s.id, s]));
const statements = [...merged.values()].filter((s) => s.published >= cutoff).sort((a, b) => b.published.localeCompare(a.published));
writeNews("statements.json", { failed, ministries: Object.fromEntries(Object.entries(MINISTRIES).map(([c, m]) => [c, { name: m.name, source: m.feed ?? m.page }])), statements });
console.log(`Read ${latest.length} statements, ${statements.length} kept${failed.length ? `; could not read ${failed.join(", ")}` : ""}`);
