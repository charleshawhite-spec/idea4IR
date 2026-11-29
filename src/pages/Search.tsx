import { useMemo, useState } from "react";
import { ArticleRow } from "../components/StoryParts";
import { country } from "../lib/countries";
import { useNews } from "../lib/news";
import { mentions } from "../lib/text";

const MAX_RESULTS = 100;

export function Search() {
  const news = useNews();
  const [query, setQuery] = useState("");
  const [code, setCode] = useState("");
  const words = query.trim().split(/\s+/).filter((w) => w.length >= 2);
  const articles = news.status === "ready" ? news.news.articles : [];
  const named = useMemo(() => [...new Set(articles.flatMap((a) => a.countries))].map(country).sort((a, b) => a.name.localeCompare(b.name)), [articles]);
  const hits = words.length === 0 && !code ? [] : articles.filter((a) => (!code || a.countries.includes(code)) && words.every((w) => mentions(`${a.title} ${a.summary}`, w)));

  return (
    <div className="stack">
      <div className="page-head">
        <h1>Search the news</h1>
        <p className="hint">Every headline and summary collected in the last three days. All words must appear.</p>
      </div>
      <form className="search-form" role="search" onSubmit={(e) => e.preventDefault()}>
        <input id="q" type="search" aria-label="Search words" placeholder="For example: election protest, sanctions oil, ceasefire" value={query} onChange={(e) => setQuery(e.target.value)} autoFocus />
        <select id="q-country" aria-label="Country" value={code} onChange={(e) => setCode(e.target.value)}>
          <option value="">All countries</option>
          {named.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
        </select>
      </form>
      {news.status === "loading" && <p className="hint">Loading the news…</p>}
      {news.status === "error" && <p className="error">The news could not be loaded ({news.message}).</p>}
      {news.status === "ready" && (words.length > 0 || code) && (
        <section className="stack">
          <span className="label">{hits.length === 0 ? "No articles match." : `${hits.length} ${hits.length === 1 ? "article" : "articles"}${hits.length > MAX_RESULTS ? `, showing the newest ${MAX_RESULTS}` : ""}`}</span>
          <ol className="articles">{hits.slice(0, MAX_RESULTS).map((a) => <ArticleRow key={a.id} a={a} />)}</ol>
        </section>
      )}
    </div>
  );
}
