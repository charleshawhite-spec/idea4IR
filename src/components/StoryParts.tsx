import { outlet } from "../lib/outlets";
import { leadImage } from "../lib/stories";
import type { ActorKind, AiNote, Article, Story } from "../types";
import { LeanScale } from "./Lean";
import { ago, hostOf } from "./ui";

/** The outlet's own image for the story, credited and linked to its article. */
export function StoryImage({ story, size }: { story: Story; size: "small" | "large" }) {
  const a = leadImage(story);
  if (!a?.image) return null;
  return (
    <figure className={`story-img ${size}`}>
      <a href={a.url} target="_blank" rel="noreferrer"><img src={a.image} alt="" loading="lazy" referrerPolicy="no-referrer" /></a>
      {size === "large" && <figcaption>Image: {outlet(a.outlet).name}</figcaption>}
    </figure>
  );
}

export function Coverage({ story }: { story: Story }) {
  const n = story.outlets.length;
  return <span className={`pill ${n >= 2 ? "p-pos" : "p-med"}`}>{n >= 2 ? `${n} outlets` : "1 outlet"}</span>;
}

export function ArticleRow({ a }: { a: Article }) {
  const o = outlet(a.outlet);
  return (
    <li className="article">
      <a href={a.url} target="_blank" rel="noreferrer" className="article-title">{a.title}</a>
      <span className="article-meta"><b>{o.name}</b> · {ago(a.published)} · <LeanScale lean={o.lean} /> · {hostOf(a.url)}</span>
      {a.summary && <p className="article-sum">{a.summary}</p>}
    </li>
  );
}

const FOR: Record<keyof AiNote["implications"], string> = { country: "a foreign ministry", ngo: "an NGO", igo: "an international organisation", mnc: "a company" };

/** The AI note for a story, labelled as such. Observers get the summary only. */
export function AiSummary({ story, kind }: { story: Story; kind?: ActorKind }) {
  if (!story.ai) return null;
  const n = story.articles.length;
  return (
    <div className="ai-note">
      <p>{story.ai.summary}</p>
      {kind && kind !== "observer" && <p><b>What it could mean for {FOR[kind]}:</b> {story.ai.implications[kind]}</p>}
      <p className="hint">AI summary written only from the {n === 1 ? "linked article" : `${n} linked articles`}. It can contain mistakes, so check the articles.</p>
    </div>
  );
}
