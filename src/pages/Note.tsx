import { useState } from "react";
import { Tr } from "../components/Tr";
import { ActionList } from "../components/Actions";
import { KIND_LABEL } from "../components/ui";
import { useT } from "../lib/i18n";
import { useBrief } from "../lib/news";
import { matchingFocus } from "../lib/relevance";
import { useProfile, useStore } from "../lib/store";
import type { Story } from "../types";

const MAX_ITEMS = 12;

export function Note() {
  const profile = useProfile();
  const { focus, saved, actions } = useStore();
  const t = useT();
  const brief = useBrief();
  const [copied, setCopied] = useState("");
  if (brief.status === "loading") return <p className="hint">Loading today's news…</p>;
  if (brief.status === "error") return <p className="error">Today's news could not be loaded ({brief.message}).</p>;

  const pinned = brief.ranked.filter((r) => saved.includes(r.story.id)).map((r) => r.story);
  const items: Story[] = [...pinned, ...brief.ranked.filter((r) => r.score > 0 && !saved.includes(r.story.id)).map((r) => r.story)].slice(0, MAX_ITEMS);
  const active = focus.filter((f) => f.on).map((f) => f.name);
  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const sources = (s: Story) => s.articles.map((a) => a.url);

  const open = actions.filter((a) => !a.done);
  const asText = [
    `MORNING BRIEF FOR ${profile.name.toUpperCase()}, ${today.toUpperCase()}`,
    `Focus areas: ${active.join("; ")}`,
    "",
    ...items.map((s, i) =>
      [`${i + 1}. ${s.country.name}: ${s.articles[0]!.title}`, `Reported by: ${s.outlets.map((o) => o.name).join(", ")}`, `Matches: ${matchingFocus(s, focus).map((f) => f.name).join("; ") || "saved by you"}`, ...sources(s).map((u) => `  ${u}`), ""].join("\n"),
    ),
    ...(open.length ? ["NEXT STEPS", ...open.map((a) => `- ${a.text}${a.due ? ` (by ${a.due})` : ""}: ${a.story.country}, ${a.story.url}`)] : []),
  ].join("\n");

  const copy = () =>
    navigator.clipboard.writeText(asText).then(
      () => setCopied("Copied."),
      () => setCopied("Copy was blocked by the browser. Select the text below instead."),
    );

  return (
    <div className="brief">
      <div className="classif"><span>{profile.name} · {KIND_LABEL[profile.kind]}</span><span>{today}</span></div>
      <h1>{t("note.title")}</h1>
      <p>{items.length} {items.length === 1 ? "story" : "stories"}: {pinned.length} saved by you, the rest matching your focus areas ({active.join("; ") || "none switched on"}).</p>
      <ol>
        {items.map((s) => (
          <li key={s.id}>
            <b>{s.country.name}: <a href={s.articles[0]!.url} target="_blank" rel="noreferrer"><Tr text={s.articles[0]!.title} /></a></b>
            <p className="hint">Reported by {s.outlets.map((o) => o.name).join(", ")}{matchingFocus(s, focus).length > 0 && <> · matches {matchingFocus(s, focus).map((f) => f.name).join("; ")}</>}</p>
          </li>
        ))}
      </ol>
      {actions.length > 0 && (
        <>
          <h2>Next steps</h2>
          <ActionList actions={actions} showStory />
        </>
      )}
      <div className="row"><button className="btn" onClick={copy}>Copy note as text</button><span className="hint" aria-live="polite">{copied}</span></div>
      {copied.startsWith("Copy was blocked") && <textarea id="noteText" readOnly rows={10} value={asText} />}
    </div>
  );
}
