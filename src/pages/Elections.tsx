import { useState } from "react";
import { Headline } from "../components/StoryParts";
import { ago } from "../components/ui";
import { country } from "../lib/countries";
import { fuzzyDate, rememberCountry, useNewsFile } from "../lib/data";
import { useNews } from "../lib/news";
import { outlet } from "../lib/outlets";
import type { Article, ElectionsFile } from "../types";

/** Headline words that tie a story to an election or to unrest around one. */
export const ELECTION_WORDS = /\b(elect\w*|vot(e|es|ers|ing)|ballot\w*|polls?|polling|campaign\w*|candidate\w*|referendum|opposition|protest\w*|unrest|fraud|boycott\w*|coup)\b/i;

/** The newest headlines naming a country and an election word. */
export const electionNews = (articles: Article[], code: string, max: number) =>
  articles.filter((a) => a.countries.includes(code) && ELECTION_WORDS.test(a.title)).sort((x, y) => y.published.localeCompare(x.published)).slice(0, max);

/** National elections in the coming year from Wikidata, each with the latest related headlines. */
export function Elections() {
  const state = useNewsFile<ElectionsFile>("elections.json");
  const news = useNews();
  const [past, setPast] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="stack">
      <div className="page-head">
        <h1>Elections</h1>
        <p className="hint">National elections in the next twelve months, from <a href="https://www.wikidata.org" target="_blank" rel="noreferrer">Wikidata</a>, checked every hour. A date shown as a month or a year has not been fixed yet.{state.status === "ready" && ` Read ${ago(state.file.fetchedAt)}.`} Under each election: the newest headlines in today's news that name the country together with words such as vote, campaign, protest or fraud.</p>
      </div>
      <div className="seg-toggle" role="group" aria-label="Show">
        <button aria-pressed={!past} onClick={() => setPast(false)}>Coming up</button>
        <button aria-pressed={past} onClick={() => setPast(true)}>Last 30 days</button>
      </div>
      {state.status === "loading" && <p className="hint">Loading elections…</p>}
      {state.status === "error" && <p className="error">The election calendar could not be loaded ({state.message}).</p>}
      {state.status === "ready" && (() => {
        const list = past ? state.file.elections.filter((e) => e.date < today).reverse() : state.file.elections.filter((e) => e.date >= today);
        return list.length === 0 ? <p className="hint">No national election listed.</p> : (
          <ol className="meetings">
            {list.map((e) => {
              const headlines = news.status === "ready" ? electionNews(news.news.articles, e.country, 2) : [];
              return (
                <li key={e.id}>
                  <span className="m-date">{fuzzyDate(e.date, e.precision)}</span>
                  <span className="grow stack-tight">
                    <span><a href={e.url} target="_blank" rel="noreferrer">{e.name}</a> <span className="hint">· <a href="#country" onClick={() => rememberCountry(e.country)}>{country(e.country).name}</a></span></span>
                    {headlines.map((a) => <span key={a.id} className="hint"><Headline a={a} className="plain-link" /> · {outlet(a.outlet).name}, {ago(a.published)}</span>)}
                  </span>
                </li>
              );
            })}
          </ol>
        );
      })()}
    </div>
  );
}
