import { outlet } from "../lib/outlets";
import { Tr } from "./Tr";
import { SaveClip } from "./SaveClip";
import { leadImage } from "../lib/stories";
import type { Article, Story } from "../types";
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

export function ArticleRow({ a, fresh = false }: { a: Article; fresh?: boolean }) {
  const o = outlet(a.outlet);
  return (
    <li className={fresh ? "article fresh" : "article"}>
      {fresh && <span className="new-tag">New</span>}
      <a href={a.url} target="_blank" rel="noreferrer" className="article-title"><Tr text={a.title} /></a>
      <span className="article-meta"><b>{o.name}</b> · {ago(a.published)} · <LeanScale lean={o.lean} /> · {hostOf(a.url)} · <SaveClip clip={{ kind: "article", title: a.title, url: a.url, meta: `${o.name}, ${new Date(a.published).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}` }} /></span>
      {a.summary && <p className="article-sum"><Tr text={a.summary} /></p>}
    </li>
  );
}
