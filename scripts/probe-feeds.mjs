import { readFileSync } from "node:fs";
const list = JSON.parse(readFileSync(process.argv[2], "utf8"));
const res = await Promise.all(list.map(async ([o, url]) => {
  try {
    const r = await fetch(url, { headers: { "User-Agent": "EarlyWarningBrief/0.1 (+https://github.com/charleshawhite-spec/idea4IR)" }, signal: AbortSignal.timeout(20000) });
    const t = await r.text();
    const items = (t.match(/<item[\s>]|<entry[\s>]/g) ?? []).length;
    const dates = [...t.matchAll(/<(pubDate|published|updated|dc:date)>([^<]+)</g)].map((m) => new Date(m[2].replace(/<!\[CDATA\[|\]\]>/g, ""))).filter((d) => !isNaN(d));
    const newest = dates.length ? new Date(Math.max(...dates)).toISOString().slice(0, 16) : "-";
    const recent = dates.filter((d) => Date.now() - d < 3 * 864e5).length;
    return `${r.status} ${o.padEnd(22)} items=${items} recent3d=${recent} newest=${newest} ${url}`;
  } catch (e) { return `ERR ${o.padEnd(22)} ${e.message} ${url}`; }
}));
console.log(res.join("\n"));
