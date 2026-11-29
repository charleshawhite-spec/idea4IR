import { useState } from "react";
import { BLINDSPOT_LABEL, blindspotOf, SIDE_LABEL, sideOf, tally } from "../lib/balance";
import { outlet } from "../lib/outlets";
import { Reader } from "./Reader";
import { Tr } from "./Tr";
import { SaveClip } from "./SaveClip";
import { leadImage } from "../lib/stories";
import { useSummary } from "../lib/summaries";
import type { Article, Story } from "../types";
import { LeanScale } from "./Lean";
import { ago, hostOf } from "./ui";

/** The outlet's own image for the story, credited and linked to its article. */
export function StoryImage({ story, size }: { story: Story; size: "small" | "large" }) {
  const a = leadImage(story);
  const [reading, setReading] = useState(false);
  if (!a?.image) return null;
  return (
    <figure className={`story-img ${size}`}>
      <a href={a.url} target="_blank" rel="noreferrer" onClick={(e) => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); setReading(true); }}><img src={a.image} alt="" loading="lazy" referrerPolicy="no-referrer" /></a>
      {reading && <Reader a={a} onClose={() => setReading(false)} />}
      {size === "large" && <figcaption>Image: {outlet(a.outlet).name}</figcaption>}
    </figure>
  );
}

export function Coverage({ story }: { story: Story }) {
  const n = story.outlets.length;
  return <span className={`pill ${n >= 2 ? "p-pos" : "p-med"}`}>{n >= 2 ? `${n} outlets` : "1 outlet"}</span>;
}

/** An article's headline. A plain click opens the reading panel; ctrl/cmd-click or middle-click opens the outlet's page. */
export function Headline({ a, className, children }: { a: Article; className: string; children?: React.ReactNode }) {
  const [reading, setReading] = useState(false);
  const open = (e: React.MouseEvent) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    setReading(true);
  };
  return (
    <>
      <a href={a.url} target="_blank" rel="noreferrer" className={className} onClick={open}>{children ?? <Tr text={a.title} />}</a>
      {reading && <Reader a={a} onClose={() => setReading(false)} />}
    </>
  );
}

export function ArticleRow({ a, fresh = false }: { a: Article; fresh?: boolean }) {
  const o = outlet(a.outlet);
  return (
    <li className={fresh ? "article fresh" : "article"}>
      {fresh && <span className="new-tag">New</span>}
      <Headline a={a} className="article-title" />
      <span className="article-meta"><b>{o.name}</b> · {ago(a.published)} · <LeanScale lean={o.lean} /> · {hostOf(a.url)} · <SaveClip clip={{ kind: "article", title: a.title, url: a.url, meta: `${o.name}, ${new Date(a.published).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}` }} /></span>
      {a.summary && <p className="article-sum"><Tr text={a.summary} /></p>}
    </li>
  );
}

/** The newest headline from each outlet, side by side by lean, so differences in framing stand out. */
export function CompareHeadlines({ story }: { story: Story }) {
  const firstPerOutlet = story.outlets.map((o) => story.articles.find((a) => a.outlet === o.id)!);
  const sides = (["left", "centre", "right", "state"] as const).map((side) => ({ side, list: firstPerOutlet.filter((a) => sideOf(outlet(a.outlet).lean) === side) }));
  return (
    <div className="compare">
      {sides.map(({ side, list }) => (
        <div key={side} className={`compare-col side-${side}`}>
          <h4>{SIDE_LABEL[side]} <span className="hint">({list.length})</span></h4>
          {list.length === 0 ? <p className="hint">No outlet on this side reported it.</p> : (
            <ul className="plain">
              {list.map((a) => <li key={a.id}><span className="label">{outlet(a.outlet).name}</span><Headline a={a} className="compare-title" /></li>)}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}

/** Ownership and reliability of the outlets that reported a story, plus a blindspot warning. */
export function StoryBalance({ story }: { story: Story }) {
  const b = blindspotOf(story);
  return (
    <>
      {b && <p className="blindspot-note"><b>Blindspot:</b> {BLINDSPOT_LABEL[b].toLowerCase()} reported this.</p>}
      <p className="hint">Ownership: {tally(story.outlets, "ownership")}. Reliability: {tally(story.outlets, "reliability")}.</p>
    </>
  );
}

/** Gemini's summary of the story's linked articles, labelled as machine-written. */
export function AiSummary({ story }: { story: Story }) {
  const found = useSummary(story);
  if (!found) return null;
  return (
    <div className="ai-sum">
      <span className="label">AI summary</span>
      <p>{found.item.summary}</p>
      <span className="hint">Written by Google Gemini ({found.model}) from the headlines and feed summaries of {found.item.articles.length} linked articles only, {ago(found.item.generatedAt)}. It can be wrong: check the articles.</span>
    </div>
  );
}
