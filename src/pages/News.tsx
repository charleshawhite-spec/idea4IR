import { useState } from "react";
import { LeanScale } from "../components/Lean";
import { OUTLETS } from "../data/outlets";
import { country } from "../lib/countries";
import { useT } from "../lib/i18n";
import { gdeltDate, useNews } from "../lib/useNews";
import { useProfile } from "../lib/store";
import type { NewsItem, Outlet } from "../types";

const host = (url: string) => new URL(url).hostname.replace(/^www\./, "");
const OUTLET_BY_HOST = new Map(OUTLETS.map((o) => [host(o.url), o]));
const outletFor = (domain: string): Outlet | undefined => OUTLET_BY_HOST.get(domain.replace(/^www\./, ""));

export function News() {
  const profile = useProfile();
  const t = useT();
  const news = useNews(profile.watch);
  const [filter, setFilter] = useState<string | null>(null);

  return (
    <div className="stack">
      <div className="page-head">
        <h1>{t("nav.news")}</h1>
        <p className="hint">Real headlines from the last 24 hours that name your watched countries, collected each morning from the GDELT Project. They are not checked or ranked yet. Images belong to the outlets and link to the original articles.</p>
      </div>

      {news.status === "loading" && <p className="hint">Loading headlines…</p>}
      {news.status === "error" && <p className="error">Headlines could not be loaded ({news.message}). On the hosted site they are refreshed every morning; when running locally, run <code>npm run news</code> first.</p>}
      {news.status === "ready" && (
        <>
          <p className="hint">Collected {new Date(news.meta.fetchedAt).toLocaleString()} from {news.meta.source}.</p>
          <div className="strip">
            {profile.watch.map((code) => (
              <button key={code} className="cty" aria-pressed={filter === code} onClick={() => setFilter(filter === code ? null : code)}>
                <span>{country(code).name}</span><span className="mono">{news.byCountry[code]!.length}</span>
              </button>
            ))}
          </div>
          {profile.watch.filter((code) => !filter || code === filter).map((code) => {
            const items = news.byCountry[code]!;
            if (items.length === 0) return null;
            return (
              <section key={code} className="news-country">
                <h2 className="h2">{country(code).name}</h2>
                <ul className="news-list">{items.map((n) => <Headline key={n.url} n={n} />)}</ul>
              </section>
            );
          })}
          {profile.watch.every((code) => news.byCountry[code]!.length === 0) && <p className="hint">No English-language headlines named your watched countries in the last 24 hours.</p>}
        </>
      )}
    </div>
  );
}

function Headline({ n }: { n: NewsItem }) {
  const [showImage, setShowImage] = useState(n.image !== null);
  const outlet = outletFor(n.domain);
  return (
    <li className="news-item">
      {showImage && n.image && (
        <a href={n.url} target="_blank" rel="noreferrer" className="thumb">
          <img src={n.image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setShowImage(false)} />
        </a>
      )}
      <div className="news-body">
        <a href={n.url} target="_blank" rel="noreferrer" className="news-title">{n.title}</a>
        <span className="hint">
          {outlet ? outlet.name : n.domain} · {gdeltDate(n.seen).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
          {showImage && n.image && <> · Image: {n.domain}</>}
        </span>
        {outlet && <span className="news-lean"><LeanScale lean={outlet.lean} /> <span className="hint">{outlet.ownership}</span></span>}
      </div>
    </li>
  );
}
