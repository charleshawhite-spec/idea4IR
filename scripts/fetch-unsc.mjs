// Writes public/news/unsc.json: Security Council meetings from 14 days ago to 30 days ahead, from the
// public listing at transcripts.un.org (built on UN Web TV). Only meetings already scheduled appear.
import { mkdirSync, writeFileSync } from "node:fs";

const BASE = "https://transcripts.un.org";
const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
const url = (page) => `${BASE}/en/meetings.json?category=${encodeURIComponent("Security Council")}&from=${day(-14)}&to=${day(30)}&page=${page}`;

const meetings = [];
for (let page = 1; ; page++) {
  const res = await fetch(url(page), { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${url(page)} returned ${res.status}`);
  const data = await res.json();
  for (const m of data.meetings) {
    meetings.push({
      date: m.date.slice(0, 10),
      number: m.slug.match(/(\d+)/)?.[1] ?? null,
      topic: m.title.split(" - Security Council")[0].trim(),
      url: new URL(m.pageUrl, BASE).href,
      held: m.hasTranscript,
    });
  }
  if (!data.hasMore) break;
}
meetings.sort((a, b) => a.date.localeCompare(b.date));
mkdirSync(new URL("../public/news/", import.meta.url), { recursive: true });
writeFileSync(new URL("../public/news/unsc.json", import.meta.url), JSON.stringify({ fetchedAt: new Date().toISOString(), meetings }));
console.log(`Wrote ${meetings.length} Security Council meetings, ${meetings.filter((m) => m.date >= day(0)).length} from today on`);
for (const m of meetings.slice(-3)) console.log(`  ${m.date} ${m.number} ${m.topic}`);
