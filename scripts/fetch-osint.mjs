// Writes public/news/osint.json: the latest posts from the open-source-intelligence channels and accounts in
// src/data/osint.json. Telegram: the public web preview at t.me/s/<channel>. Bluesky: the public AppView API.
// Analysis sites: their RSS feeds. Nothing here is verified; the site says so on every post.
// Photos and videos are not copied: a post only records that it has media, and the reader opens it at the source.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { countriesIn, plain, readFeed } from "./lib/feeds.mjs";

const SOURCES = JSON.parse(readFileSync(new URL("../src/data/osint.json", import.meta.url), "utf8"));
const MAX_AGE_DAYS = 3;
const MAX_TEXT = 700;
const get = async (url) => {
  const res = await fetch(url, { headers: { "User-Agent": "EarlyWarningBrief/0.1 (+https://github.com/charleshawhite-spec/idea4IR)" }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res;
};
const post = (source, id, text, url, published, media) => ({ id, source, text: text.slice(0, MAX_TEXT), url, published, media, countries: countriesIn(text) });

async function telegram(s) {
  const html = await (await get(`https://t.me/s/${s.source}`)).text();
  const blocks = html.split('class="tgme_widget_message_wrap').slice(1);
  if (blocks.length === 0) throw new Error("no posts in the web preview");
  return blocks.flatMap((b) => {
    const ref = b.match(/data-post="([^"]+)"/)?.[1];
    const time = b.match(/<time[^>]+datetime="([^"]+)"/)?.[1];
    const body = b.match(/js-message_text[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? "";
    const text = plain(body.replace(/<br\s*\/?>/g, " "));
    if (!ref || !time || !text) return [];
    const media = /tgme_widget_message_(photo|video|roundvideo)/.test(b);
    return [post(s.id, `tg-${ref}`, text, `https://t.me/${ref}`, new Date(time).toISOString(), media)];
  });
}

async function bluesky(s) {
  const data = await (await get(`https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?actor=${s.source}&limit=30&filter=posts_no_replies`)).json();
  return data.feed
    .filter((f) => !f.reason) // leave out reposts of other accounts
    .map((f) => {
      const p = f.post;
      const rkey = p.uri.split("/").pop();
      const link = p.embed?.external?.uri ? ` ${p.embed.external.uri}` : "";
      return post(s.id, `bs-${rkey}`, `${p.record.text}${link}`.trim(), `https://bsky.app/profile/${s.source}/post/${rkey}`, new Date(p.record.createdAt).toISOString(), Boolean(p.embed?.images || p.embed?.video || p.embed?.media));
    })
    .filter((p) => p.text);
}

async function rss(s) {
  const items = await readFeed({ outlet: s.id, url: s.source });
  return items.filter((a) => a.published).map((a) => post(s.id, `rss-${a.id}`, a.summary ? `${a.title}. ${a.summary}` : a.title, a.url, a.published, false));
}

// t.me refuses bursts of parallel requests from one address, so Telegram channels are read one after another.
const settle = (p) => p.then((value) => ({ status: "fulfilled", value }), (reason) => ({ status: "rejected", reason }));
const results = new Array(SOURCES.length);
await Promise.all([
  (async () => {
    for (const [i, s] of SOURCES.entries()) if (s.kind === "telegram") results[i] = await settle(telegram(s));
  })(),
  ...SOURCES.map(async (s, i) => {
    if (s.kind !== "telegram") results[i] = await settle(s.kind === "bluesky" ? bluesky(s) : rss(s));
  }),
]);
const failures = results.map((r, i) => (r.status === "rejected" ? `${SOURCES[i].kind} ${SOURCES[i].source}: ${r.reason.message ?? r.reason}${r.reason.cause ? ` (${r.reason.cause.code ?? r.reason.cause.message})` : ""}` : null)).filter(Boolean);
results.forEach((r, i) => console.log(`${r.status === "fulfilled" ? r.value.length + " posts" : "FAILED"}  ${SOURCES[i].kind} ${SOURCES[i].source}`));
if (failures.length > SOURCES.length / 4) throw new Error(`${failures.length} of ${SOURCES.length} OSINT sources failed:\n${failures.join("\n")}`);
if (failures.length) console.warn(`::warning::${failures.length} OSINT source(s) skipped this run:\n${failures.join("\n")}`);

const cutoff = Date.now() - MAX_AGE_DAYS * 86400000;
const seen = new Set();
const posts = results
  .flatMap((r) => (r.status === "fulfilled" ? r.value : []))
  .filter((p) => Date.parse(p.published) >= cutoff && !seen.has(p.id) && seen.add(p.id))
  .sort((a, b) => b.published.localeCompare(a.published));

mkdirSync(new URL("../public/news/", import.meta.url), { recursive: true });
writeFileSync(new URL("../public/news/osint.json", import.meta.url), JSON.stringify({ fetchedAt: new Date().toISOString(), sources: SOURCES.length - failures.length, posts }));
console.log(`Wrote ${posts.length} OSINT posts from ${SOURCES.length - failures.length} sources; ${posts.filter((p) => p.media).length} have media`);
for (const p of posts.slice(0, 5)) console.log(`  [${p.source}] ${p.text.slice(0, 120)}`);
