import { useState } from "react";
import { nextStepsFor } from "../data/nextSteps";
import { useStore, type Action } from "../lib/store";
import type { Story } from "../types";

const byDue = (a: Action, b: Action) => (a.due ?? "9999").localeCompare(b.due ?? "9999");
const dueLabel = (due: string) => new Date(`${due}T00:00`).toLocaleDateString(document.documentElement.lang, { day: "numeric", month: "short" });
const overdue = (a: Action) => !a.done && a.due !== null && a.due < new Date().toISOString().slice(0, 10);

/** Form on a story: plan what you will do about it, with an optional deadline. */
export function AddAction({ story }: { story: Story }) {
  const { profile, actions, addAction } = useStore();
  const [text, setText] = useState("");
  const [due, setDue] = useState("");
  const lead = story.articles[0]!;
  const mine = actions.filter((a) => a.story.url === lead.url);
  const ideas = profile ? nextStepsFor(story.topic, profile.kind, story.country.name).filter((i) => !mine.some((a) => a.text === i)) : [];
  return (
    <div className="stack">
      {mine.length > 0 && <ActionList actions={mine} showStory={false} />}
      {ideas.length > 0 && (
        <div className="ideas">
          <span className="hint">Suggestions for {story.topic ? `a ${story.topic.toLowerCase()} story` : "this story"}. Click one to add it, then set a date if you like.</span>
          <div className="chips">{ideas.map((i) => <button key={i} className="idea" onClick={() => addAction({ text: i, due: due || null, story: { title: lead.title, url: lead.url, country: story.country.name } })}>+ {i}</button>)}</div>
        </div>
      )}
      <form className="addact" onSubmit={(e) => { e.preventDefault(); const v = text.trim(); if (!v) return; addAction({ text: v, due: due || null, story: { title: lead.title, url: lead.url, country: story.country.name } }); setText(""); setDue(""); }}>
        <input id={`act-${story.id}`} aria-label="Next step" placeholder="For example: brief the ambassador, call our country office" value={text} onChange={(e) => setText(e.target.value)} />
        <input id={`due-${story.id}`} type="date" aria-label="Due date" value={due} onChange={(e) => setDue(e.target.value)} />
        <button className="btn ghost small" type="submit">Add step</button>
      </form>
    </div>
  );
}

/** Next steps, soonest deadline first, each linked to the story it came from. */
export function ActionList({ actions, showStory }: { actions: Action[]; showStory: boolean }) {
  const { toggleAction, removeAction } = useStore();
  return (
    <ul className="actions">
      {[...actions].sort(byDue).map((a) => (
        <li key={a.id} className={a.done ? "done" : ""}>
          <input type="checkbox" id={`done-${a.id}`} aria-label={`Done: ${a.text}`} checked={a.done} onChange={() => toggleAction(a.id)} />
          <span className="grow">
            {a.text}
            {a.due && <span className={overdue(a) ? "due late" : "due"}> · {overdue(a) ? "overdue, " : "by "}{dueLabel(a.due)}</span>}
            {showStory && <><br /><a className="hint" href={a.story.url} target="_blank" rel="noreferrer">{a.story.country}: {a.story.title}</a></>}
          </span>
          <button className="linkbtn" onClick={() => removeAction(a.id)}>Remove</button>
        </li>
      ))}
    </ul>
  );
}
