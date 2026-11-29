import { useEffect, useMemo, useRef, useState } from "react";
import { ArticleRow } from "../components/StoryParts";
import { country } from "../lib/countries";
import { fetchNews } from "../lib/news";
import { useStore } from "../lib/store";
import { mentions } from "../lib/text";
import type { Article, FocusArea, NewsFile } from "../types";

const POLL_MS = 60_000;
const MAX_SHOWN = 150;

type Scope = "focus" | "countries" | "all";
type State = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; file: NewsFile; checked: Date };

const text = (a: Article) => `${a.title} ${a.summary}`;
const inFocus = (a: Article, watch: string[], focus: FocusArea[]) =>
  focus.some((f) => f.on && a.countries.some((c) => (f.countries.length > 0 ? f.countries : watch).includes(c)) && f.keywords.some((k) => mentions(text(a), k)));

/** Every new headline as it comes in, newest first, filtered by the reader's focus areas, countries or words. */
export function Live() {
  const { profile, focus } = useStore();
  const [state, setState] = useState<State>({ status: "loading" });
  const [scope, setScope] = useState<Scope>(profile ? (focus.some((f) => f.on) ? "focus" : "countries") : "all");
  const [query, setQuery] = useState("");
  const [code, setCode] = useState("");
  const seen = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());

  useEffect(() => {
    const poll = () => {
      if (document.visibilityState === "hidden" && seen.current) return;
      fetchNews().then(
        (file) => {
          const ids = file.articles.map((a) => a.id);
          if (seen.current) {
            const added = ids.filter((id) => !seen.current!.has(id));
            if (added.length > 0) setFresh((old) => new Set([...old, ...added]));
          }
          seen.current = new Set(ids);
          setState({ status: "ready", file, checked: new Date() });
        },
        (e: Error) => setState((old) => (old.status === "ready" ? old : { status: "error", message: e.message })),
      );
    };
    poll();
    const timer = setInterval(poll, POLL_MS);
    document.addEventListener("visibilitychange", poll);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, []);

  const articles = state.status === "ready" ? state.file.articles : [];
  const named = useMemo(() => [...new Set(articles.flatMap((a) => a.countries))].map(country).sort((a, b) => a.name.localeCompare(b.name)), [articles]);
  const words = query.trim().split(/\s+/).filter((w) => w.length >= 2);
  const watch = profile ? profile.watch : [];
  const list = articles
    .filter((a) => scope === "all" || (scope === "countries" ? a.countries.some((c) => watch.includes(c)) : inFocus(a, watch, focus)))
    .filter((a) => (!code || a.countries.includes(code)) && words.every((w) => mentions(text(a), w)))
    .sort((x, y) => y.published.localeCompare(x.published));

  return (
    <div className="stack">
      <div className="page-head">
        <h1>Live feed</h1>
        <p className="hint">Every new headline from {state.status === "ready" ? state.file.feeds : "our"} outlet feeds, newest first. The feeds are read every five minutes (GitHub sometimes runs late, so allow up to fifteen) and this page checks for new articles every minute on its own.</p>
      </div>
      <form className="search-form live-filters" role="search" onSubmit={(e) => e.preventDefault()}>
        {profile && (
          <div className="seg-toggle" role="group" aria-label="Show">
            {([["focus", "My focus areas"], ["countries", "My countries"], ["all", "Everything"]] as const).map(([s, label]) => (
              <button key={s} type="button" aria-pressed={scope === s} onClick={() => setScope(s)}>{label}</button>
            ))}
          </div>
        )}
        <input type="search" aria-label="Filter by words" placeholder="Filter by words, e.g. ceasefire, election" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select aria-label="Country" value={code} onChange={(e) => setCode(e.target.value)}>
          <option value="">All countries</option>
          {named.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
        </select>
      </form>
      {state.status === "loading" && <p className="hint">Loading the newest headlines…</p>}
      {state.status === "error" && <p className="error">The live feed could not be loaded ({state.message}).</p>}
      {state.status === "ready" && (
        <>
          <p className="live-status" aria-live="polite">
            <span className="live-dot" aria-hidden="true" /> Feeds read at {new Date(state.file.fetchedAt).toLocaleTimeString(document.documentElement.lang, { hour: "2-digit", minute: "2-digit" })}, checked {state.checked.toLocaleTimeString(document.documentElement.lang, { hour: "2-digit", minute: "2-digit" })}.
            {" "}{list.length} {list.length === 1 ? "article matches" : "articles match"}{list.length > MAX_SHOWN && `, showing the newest ${MAX_SHOWN}`}.
            {fresh.size > 0 && <> {list.filter((a) => fresh.has(a.id)).length} new since you opened the page.</>}
          </p>
          {list.length === 0 && scope === "focus" && <p className="hint">Nothing new matches your focus areas. Try “My countries” or “Everything”.</p>}
          <ol className="articles">{list.slice(0, MAX_SHOWN).map((a) => <ArticleRow key={a.id} a={a} fresh={fresh.has(a.id)} />)}</ol>
        </>
      )}
    </div>
  );
}
