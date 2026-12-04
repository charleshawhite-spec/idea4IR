// Shared by the data scripts: polite requests that fail loudly, and writing files the site reads from public/news/.
import { mkdirSync, writeFileSync } from "node:fs";

const UA = "EarlyWarningBrief/0.1 (+https://github.com/charleshawhite-spec/idea4IR)";

export async function get(url, headers = {}) {
  const res = await fetch(url, { headers: { "User-Agent": UA, ...headers }, signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error(`${url} returned ${res.status}`);
  return res;
}

export function writeNews(name, data) {
  const dir = new URL("../../public/news/", import.meta.url);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL(name, dir), JSON.stringify({ fetchedAt: new Date().toISOString(), ...data }));
}
