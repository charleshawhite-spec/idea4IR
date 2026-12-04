import { useMemo, useState } from "react";
import { Tr } from "../components/Tr";
import { ago } from "../components/ui";
import SOURCES from "../data/osint.json";
import { country } from "../lib/countries";
import { useLiveFile } from "../lib/live";
import { mentions } from "../lib/text";

type Kind = "telegram" | "bluesky" | "rss";
interface OsintSource {
  id: string;
  name: string;
  kind: Kind;
  source: string;
  note: string;
  stance: string;
}
export interface Post {
  id: string;
  source: string; // id in data/osint.json
  text: string;
  url: string;
  published: string;
  media: boolean;
  countries: string[];
}
export interface OsintFile {
  fetchedAt: string;
  sources: number;
  posts: Post[];
}

const BY_ID = new Map((SOURCES as OsintSource[]).map((s) => [s.id, s]));
const sourceOf = (id: string) => {
  const s = BY_ID.get(id);
  if (!s) throw new Error(`Unknown OSINT source ${id}`);
  return s;
};
const KIND_LABEL: Record<Kind, string> = { telegram: "Telegram", bluesky: "Bluesky", rss: "Analysis site" };
const STANCES = [...new Set((SOURCES as OsintSource[]).map((s) => s.stance))].sort();
const MAX_SHOWN = 150;
const idsOf = (f: OsintFile) => f.posts.map((p) => p.id);

/** Posts from open-source-intelligence channels, official military accounts, bloggers and analysis sites. Unverified. */
export function Osint() {
  const { state, fresh } = useLiveFile<OsintFile>("osint.json", idsOf);
  const [kind, setKind] = useState<"all" | Kind>("all");
  const [stance, setStance] = useState("");
  const [query, setQuery] = useState("");
  const [code, setCode] = useState("");
  const posts = state.status === "ready" ? state.file.posts : [];
  const named = useMemo(() => [...new Set(posts.flatMap((p) => p.countries))].map(country).sort((a, b) => a.name.localeCompare(b.name)), [posts]);
  const words = query.trim().split(/\s+/).filter((w) => w.length >= 2);
  const list = posts.filter((p) => {
    const s = sourceOf(p.source);
    return (kind === "all" || s.kind === kind) && (!stance || s.stance === stance) && (!code || p.countries.includes(code)) && words.every((w) => mentions(p.text, w));
  });

  return (
    <div className="stack">
      <div className="page-head">
        <h1>OSINT</h1>
        <p className="hint">The latest posts from {SOURCES.length} open-source intelligence channels, official military accounts, bloggers and analysis sites, on Telegram, Bluesky and the web. Read every five minutes; this page checks for new posts every minute.</p>
      </div>
      <p className="osint-warning"><b>Nothing here is verified.</b> Posts come straight from their authors, with no editor, and early claims are often wrong. Several sources are official or partisan and some spread propaganda, so each post names its source and that source's side. Photos and videos are not shown on this page because some are graphic. Open the post at its source to see them.</p>
      <form className="search-form live-filters" role="search" onSubmit={(e) => e.preventDefault()}>
        <div className="seg-toggle" role="group" aria-label="Platform">
          {(["all", "telegram", "bluesky", "rss"] as const).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{k === "all" ? "All" : KIND_LABEL[k]}</button>)}
        </div>
        <input type="search" aria-label="Filter by words" placeholder="Filter by words, e.g. drone, Kharkiv, Hodeidah" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select aria-label="Side" value={stance} onChange={(e) => setStance(e.target.value)}>
          <option value="">All sides</option>
          {STANCES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select aria-label="Country" value={code} onChange={(e) => setCode(e.target.value)}>
          <option value="">All countries</option>
          {named.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
        </select>
      </form>
      {state.status === "loading" && <p className="hint">Loading the newest posts…</p>}
      {state.status === "error" && <p className="error">The OSINT feed could not be loaded ({state.message}).</p>}
      {state.status === "ready" && (
        <>
          <p className="live-status" aria-live="polite">
            <span className="live-dot" aria-hidden="true" /> Read at {new Date(state.file.fetchedAt).toLocaleTimeString(document.documentElement.lang, { hour: "2-digit", minute: "2-digit" })} from {state.file.sources} sources. {list.length} {list.length === 1 ? "post matches" : "posts match"}{list.length > MAX_SHOWN && `, showing the newest ${MAX_SHOWN}`}.
          </p>
          <ol className="posts">
            {list.slice(0, MAX_SHOWN).map((p) => {
              const s = sourceOf(p.source);
              return (
                <li key={p.id} className={fresh.has(p.id) ? "post fresh" : "post"}>
                  <div className="post-meta">
                    {fresh.has(p.id) && <span className="new-tag">New</span>}
                    <b>{s.name}</b><span className="stance">{s.stance}</span><span>{KIND_LABEL[s.kind]}</span><span>{ago(p.published)}</span><span className="unverified">Unverified</span>
                  </div>
                  <p className="post-text"><Tr text={p.text} /></p>
                  <div className="post-foot">
                    {p.media && <span className="hint">Has a photo or video, which may be graphic.</span>}
                    <a href={p.url} target="_blank" rel="noreferrer">Open at source</a>
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}
      <section className="council">
        <h2>Sources on this page</h2>
        <p className="hint">The side shown for each source is our own short description, not a rating. Official accounts speak for a government or army that is a party to the conflict.</p>
        <table className="osint-sources">
          <thead><tr><th>Source</th><th>Where</th><th>Side</th><th>What it is</th></tr></thead>
          <tbody>
            {(SOURCES as OsintSource[]).map((s) => (
              <tr key={s.id}>
                <td><a href={s.kind === "telegram" ? `https://t.me/s/${s.source}` : s.kind === "bluesky" ? `https://bsky.app/profile/${s.source}` : new URL(s.source).origin} target="_blank" rel="noreferrer">{s.name}</a></td>
                <td>{KIND_LABEL[s.kind]}</td><td>{s.stance}</td><td>{s.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
