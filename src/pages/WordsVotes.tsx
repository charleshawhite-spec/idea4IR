import { useMemo, useState } from "react";
import { Headline } from "../components/StoryParts";
import { ago } from "../components/ui";
import { COUNTRIES } from "../data/countries";
import { country } from "../lib/countries";
import { useNews } from "../lib/news";
import { useStore } from "../lib/store";
import type { Article } from "../types";
import { CAST_LABEL, SORTED, type UnVotesFile } from "./UnVotes";

const MAX_VOTES = 10;
const PER_VOTE = 3;
const RARE_SHARE = 0.005; // a subject word appears in at most 0.5% of headlines
// Words every UN title uses; they say nothing about the subject.
const STOP = new Set("resolution draft united nations general assembly security council situation question report implementation international adopted agenda item committee programme measures including about other their which between against towards toward through during under rights extension renewal mandate panel experts force interim until imposed mission support assistance".split(" "));
const stems = (text: string) => new Set((text.toLowerCase().match(/\p{L}+/gu) ?? []).filter((w) => w.length >= 4 && !STOP.has(w)).map((w) => w.slice(0, 6)));
// The countries a vote is about; "Palestinian" covers the State of Palestine.
const countriesIn = (text: string) => COUNTRIES.filter((x) => text.includes(x.name) || (x.code === "PS" && text.includes("Palestin"))).map((x) => x.code);

/** A country's recent UN votes next to this week's headlines that name the country and share the vote's subject words. */
export function WordsVotes({ file }: { file: UnVotesFile }) {
  const { profile } = useStore();
  const news = useNews();
  const [name, setName] = useState(profile && profile.watch[0] ? country(profile.watch[0]).name : "United States");
  const c = SORTED.find((x) => x.name.toLowerCase() === name.trim().toLowerCase());
  const rows = useMemo(() => {
    if (!c || news.status !== "ready") return [];
    // Only words that few headlines use count as a shared subject ("embargo", "Houthi"), not "attack" or "American".
    const df = new Map<string, number>();
    for (const a of news.news.articles) for (const w of stems(a.title)) df.set(w, (df.get(w) ?? 0) + 1);
    const rare = (w: string) => (df.get(w) ?? 0) <= Math.max(3, news.news.articles.length * RARE_SHARE);
    const about = news.news.articles.filter((a) => a.countries.includes(c.code)).map((a) => ({ a, words: new Set([...stems(a.title)].filter(rare)) }));
    return file.votes
      .filter((v) => v.votes[c.code] && v.votes[c.code] !== "X")
      .map((v) => {
        const subjects0 = countriesIn(`${v.title} ${v.agenda ?? ""}`);
        // Country names are matched separately below, so they do not count as shared subject words.
        const nameStems = stems([c.name, ...subjects0.map((x) => country(x).name)].join(" "));
        const words = new Set([...stems(`${v.title} ${v.agenda ?? ""}`)].filter((w) => !nameStems.has(w)));
        // Words are compared with the headline only. A vote about other countries pairs with headlines that name one of them
        // and share a subject word; a vote on a general subject needs two shared words.
        const subjects = subjects0.filter((x) => x !== c.code);
        const scored = about
          .filter(({ a }) => subjects.length === 0 || subjects.some((x) => a.countries.includes(x)))
          .map(({ a, words: aw }) => ({ a, n: [...words].filter((w) => aw.has(w)).length }))
          .filter((x) => x.n >= (subjects.length === 0 ? 2 : 1));
        const seen = new Set<string>();
        const headlines: Article[] = scored.sort((x, y) => y.n - x.n || y.a.published.localeCompare(x.a.published)).map((x) => x.a).filter((a) => !seen.has(a.title) && seen.add(a.title)).slice(0, PER_VOTE);
        return { v, headlines };
      })
      .filter((r) => r.headlines.length > 0)
      .slice(0, MAX_VOTES);
  }, [c, news, file]);
  return (
    <section className="council">
      <div className="row">
        <input list="wv-countries" aria-label="Country" placeholder="Type or pick a country" value={name} onChange={(e) => setName(e.target.value)} onFocus={(e) => e.target.select()} />
        <datalist id="wv-countries">{SORTED.map((x) => <option key={x.code} value={x.name} />)}</datalist>
        <span className="hint">How it voted, next to what the news says now on the same subject.</span>
      </div>
      {news.status === "loading" && <p className="hint">Loading the news…</p>}
      {news.status === "error" && <p className="error">The news could not be loaded ({news.message}).</p>}
      {news.status === "ready" && !c && <p className="hint">Pick a country from the list.</p>}
      {news.status === "ready" && c && rows.length === 0 && <p className="hint">None of this week's headlines about {c.name} share a subject with its recent UN votes.</p>}
      {rows.length > 0 && (
        <ol className="compact-list">
          {rows.map(({ v, headlines }) => (
            <li key={v.id} className="wv-row">
              <div className="wv-vote">
                <b className={`c-${v.votes[c!.code]!.toLowerCase()}`}>{CAST_LABEL[v.votes[c!.code]!]}</b>
                <a className="compare-title" href={v.url} target="_blank" rel="noreferrer">{v.title}</a>
                <span className="hint">{v.body} · {new Date(`${v.date}T12:00:00Z`).toLocaleDateString(document.documentElement.lang, { day: "numeric", month: "short", year: "numeric" })} · {v.symbol}</span>
              </div>
              <div className="wv-news">
                {headlines.map((a) => (
                  <div key={a.id} className="narr-item">
                    <Headline a={a} className="compare-title" />
                    <span className="hint">{ago(a.published)}</span>
                  </div>
                ))}
              </div>
            </li>
          ))}
        </ol>
      )}
      <details className="how">
        <summary>How headlines are paired with votes</summary>
        <p className="hint">A headline is shown next to a vote when it names the country and its wording shares subject words with the vote's title or agenda item: one word when the headline or its summary also names a country the vote is about, two for a vote on a general subject. Country names and words that many headlines use ("attack", "American") do not count as shared words. The pairing is by words only: it shows what to compare, and does not judge whether a government's statements and its vote agree.</p>
      </details>
    </section>
  );
}
