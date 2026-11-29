import { useEffect, useRef } from "react";
import { country } from "../lib/countries";
import { outlet } from "../lib/outlets";
import { useStore } from "../lib/store";
import type { Article } from "../types";
import { LeanScale } from "./Lean";
import { SaveClip } from "./SaveClip";
import { Tr } from "./Tr";
import { hostOf } from "./ui";

/** Reads an article on the site: what the outlet itself publishes in its feed (headline, image, summary)
 * and who the outlet is. The full text stays on the outlet's site. */
export function Reader({ a, onClose }: { a: Article; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { addOpened } = useStore();
  useEffect(() => {
    ref.current!.showModal();
    addOpened(a.id, a.outlet);
  }, []);
  const o = outlet(a.outlet);
  const when = new Date(a.published).toLocaleString(document.documentElement.lang, { weekday: "short", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  return (
    <dialog ref={ref} className="reader" onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()} aria-labelledby={`r-${a.id}`}>
      <div className="reader-body">
        <div className="reader-top">
          <span className="label">{o.name} · {when}</span>
          <button type="button" className="reader-x" aria-label="Close" onClick={() => ref.current!.close()}>×</button>
        </div>
        {a.image && (
          <figure className="reader-img">
            <img src={a.image} alt="" referrerPolicy="no-referrer" />
            <figcaption>Image: {o.name}</figcaption>
          </figure>
        )}
        <h2 id={`r-${a.id}`} className="reader-title"><Tr text={a.title} /></h2>
        {a.summary && <p className="reader-sum"><Tr text={a.summary} /></p>}
        <p className="hint">{a.summary ? `This is the summary ${o.name} publishes in its news feed.` : `${o.name} publishes only the headline in its news feed.`} The full article is on {hostOf(a.url)}.</p>
        <div className="reader-actions">
          <a className="btn" href={a.url} target="_blank" rel="noreferrer">Read the full article at {o.name}</a>
          <SaveClip clip={{ kind: "article", title: a.title, url: a.url, meta: `${o.name}, ${new Date(a.published).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}` }} />
        </div>
        <dl className="reader-outlet">
          <div><dt>Outlet</dt><dd><a href={o.url} target="_blank" rel="noreferrer">{o.name}</a> · {o.note}</dd></div>
          <div><dt>Lean</dt><dd><LeanScale lean={o.lean} /> <span className="hint">(our estimate)</span></dd></div>
          <div><dt>Ownership</dt><dd>{o.ownership}</dd></div>
          <div><dt>Reliability</dt><dd>{o.reliability}</dd></div>
          {a.countries.length > 0 && <div><dt>Countries named</dt><dd>{a.countries.map((c) => country(c).name).join(", ")}</dd></div>}
        </dl>
      </div>
    </dialog>
  );
}
