import { useMemo } from "react";
import { Tr } from "../components/Tr";
import { LeanMix } from "../components/Lean";
import { Coverage, StoryImage } from "../components/StoryParts";
import { ago } from "../components/ui";
import { WorldMap } from "../components/WorldMap";
import { COUNTRIES } from "../data/countries";
import { useT, type Key } from "../lib/i18n";
import { useNews } from "../lib/news";
import { hydrateStories, latest } from "../lib/stories";
import { OBSERVER } from "../data/actors";
import { go } from "../lib/route";
import { useStore } from "../lib/store";
import type { NewsFile, Story } from "../types";

const AUDIENCES: [Key, Key][] = [
  ["home.for.gov", "home.for.gov.d"],
  ["home.for.ngo", "home.for.ngo.d"],
  ["home.for.igo", "home.for.igo.d"],
  ["home.for.mnc", "home.for.mnc.d"],
];
const STEPS: Key[] = ["home.step1", "home.step2", "home.step3", "home.step4"];
const ALL_CODES = COUNTRIES.map((c) => c.code);

/** The stories reported by the most outlets, across all countries, without repeats. */
function topStories(news: NewsFile, n: number): Story[] {
  const seen = new Set<string>();
  return hydrateStories(news, ALL_CODES)
    .sort((a, b) => b.outlets.length - a.outlets.length || latest(b).localeCompare(latest(a)))
    .filter((s) => {
      const key = s.articles[0]!.id;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, n);
}

export function Home() {
  const { profile, start } = useStore();
  const observe = () => {
    start(OBSERVER, []);
    go("alerts");
  };
  const t = useT();
  const news = useNews();
  const top = useMemo(() => (news.status === "ready" ? topStories(news.news, 7) : []), [news]);
  const [lead, ...rest] = top;
  const counts = useMemo(() => {
    const c: Record<string, number> = Object.fromEntries(ALL_CODES.map((code) => [code, 0]));
    if (news.status === "ready") for (const a of news.news.articles) for (const code of a.countries) c[code] = (c[code] ?? 0) + 1;
    return c;
  }, [news]);

  return (
    <main className="home">
      <section className="inner hero">
        <div className="hero-copy">
          <h1>{t("home.h1")}</h1>
          <p className="lede">{t("home.lede")}</p>
          <div className="row">
            <a className="btn large" href="#setup">{t("home.cta")}</a>
            {profile ? <a className="textlink" href="#alerts">{t("home.open")} →</a> : <button className="linkbtn" onClick={observe}>{t("home.observe")} →</button>}
          </div>
        </div>
        {news.status === "ready" && (
          <dl className="figures">
            <div><dt>{news.news.articles.length}</dt><dd>articles read in the last three days</dd></div>
            <div><dt>{news.news.feeds}</dt><dd>news feeds from international and regional outlets</dd></div>
            <div><dt>{new Set(news.news.articles.flatMap((a) => a.countries)).size}</dt><dd>countries named in the news</dd></div>
          </dl>
        )}
      </section>

      <section className="inner today">
        <div className="today-head">
          <h2>{t("home.top")}</h2>
          <p className="hint">{t("home.topSub")}{news.status === "ready" && ` · ${new Date(news.news.fetchedAt).toLocaleString(document.documentElement.lang, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}`}</p>
        </div>
        {news.status === "loading" && <p className="hint">Loading today's news…</p>}
        {news.status === "error" && <p className="error">Today's news could not be loaded ({news.message}).</p>}
        {lead && (
          <div className="front">
            <article className="lead">
              <StoryImage story={lead} size="large" />
              <div className="meta"><Coverage story={lead} /><span>{lead.country.name}{lead.topic ? ` · ${lead.topic}` : ""} · {ago(latest(lead))}</span></div>
              <h3><a href={lead.articles[0]!.url} target="_blank" rel="noreferrer"><Tr text={lead.articles[0]!.title} /></a></h3>
              {lead.articles[0]!.summary && <p className="hint"><Tr text={lead.articles[0]!.summary} /></p>}
              <LeanMix outlets={lead.outlets} context="story" />
            </article>
            <ol className="side">
              {rest.map((s) => (
                <li key={s.id}>
                  <StoryImage story={s} size="small" />
                  <div>
                    <div className="meta"><Coverage story={s} /><span>{s.country.name}</span></div>
                    <a href={s.articles[0]!.url} target="_blank" rel="noreferrer" className="side-title"><Tr text={s.articles[0]!.title} /></a>
                    <p className="hint">{s.outlets.map((o) => o.name).join(", ")}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>

      {news.status === "ready" && (
        <section className="inner where">
          <h2>Where the news is</h2>
          <p className="hint">Articles naming each country in the last three days. Hover over a country for its count.</p>
          <WorldMap counts={counts} unit={["article", "articles"]} />
        </section>
      )}

      <section className="inner split">
        <h2>{t("home.forTitle")}</h2>
        <dl className="defs">
          {AUDIENCES.map(([term, desc]) => <div key={term}><dt>{t(term)}</dt><dd>{t(desc)}</dd></div>)}
        </dl>
      </section>

      <section className="inner split">
        <h2>{t("home.stepsTitle")}</h2>
        <ol className="numbered">{STEPS.map((k) => <li key={k}>{t(k)}</li>)}</ol>
      </section>

      <section className="inner closing row">
        <a className="btn large" href="#setup">{t("home.cta")}</a>
        <a className="textlink" href="#about">{t("nav.about")}</a>
      </section>
    </main>
  );
}
