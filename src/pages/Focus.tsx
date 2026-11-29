import { useState } from "react";
import { Composer } from "../components/Composer";
import { suggestionsFor } from "../data/focusSuggestions";
import { country } from "../lib/countries";
import { focusScore } from "../lib/relevance";
import { useBrief } from "../lib/news";
import { useT } from "../lib/i18n";
import { useProfile, useStore } from "../lib/store";
import type { FocusArea, Priority, SourceType, UserSource } from "../types";

const SOURCE_TYPES: SourceType[] = ["Official", "Press", "UN record", "Research", "Interest group"];

export function Focus() {
  const profile = useProfile();
  const t = useT();
  const { focus, addFocus } = useStore();
  const names = new Set(focus.map((f) => f.name));
  const unused = suggestionsFor(profile).filter((s) => !names.has(s.name));

  return (
    <div className="stack">
      <div className="page-head">
        <h1>{t("focus.title")}</h1>
        <p className="hint">What you want to hear about. Alerts are ranked against these.</p>
      </div>
      <Composer example="For example: anything about port closures or customs delays" />
      <div className="fgrid">
        {[...focus].reverse().map((f) => <FocusCard key={f.id} f={f} />)}
      </div>
      {focus.length === 0 && <p className="hint">No focus areas yet. Describe one above or add a suggestion below.</p>}
      {unused.length > 0 && (
        <section className="stack">
          <span className="label">Suggestions you can add</span>
          <div className="sugs">
            {unused.map((s) => (
              <div key={s.name} className="sugcard">
                <b>{s.name}</b>
                <span className="hint">{s.need}</span>
                <div><button className="btn small" onClick={() => addFocus(s)}>Add</button></div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function FocusCard({ f }: { f: FocusArea }) {
  const profile = useProfile();
  const { updateFocus, removeFocus } = useStore();
  const brief = useBrief();
  const [kw, setKw] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const set = (patch: Partial<FocusArea>) => updateFocus(f.id, patch);
  const matches = brief.status === "ready" ? brief.ranked.filter((r) => focusScore(r.story, { ...f, on: true }) > 0).length : null;
  const toggleCountry = (code: string) =>
    set({ countries: f.countries.includes(code) ? f.countries.filter((c) => c !== code) : [...f.countries, code] });

  return (
    <div className={`fcard${f.on ? "" : " off"}`}>
      <div className="hd">
        <input id={`name-${f.id}`} aria-label="Focus area name" value={f.name} onChange={(e) => set({ name: e.target.value })} />
        <label className="toggle"><input type="checkbox" id={`on-${f.id}`} checked={f.on} onChange={(e) => set({ on: e.target.checked })} /> On</label>
      </div>
      <label className="field">
        <span>In your words</span>
        <textarea id={`need-${f.id}`} rows={2} value={f.need} onChange={(e) => set({ need: e.target.value })} />
      </label>
      <div className="field">
        <span>Keywords the assistant looks for</span>
        <div className="chips">
          {f.keywords.map((k) => (
            <span key={k} className="kw">{k}<button aria-label={`Remove ${k}`} onClick={() => set({ keywords: f.keywords.filter((x) => x !== k) })}>×</button></span>
          ))}
          <form onSubmit={(e) => { e.preventDefault(); const v = kw.trim(); if (v && !f.keywords.includes(v)) set({ keywords: [...f.keywords, v] }); setKw(""); }}>
            <input id={`kw-${f.id}`} value={kw} onChange={(e) => setKw(e.target.value)} placeholder="Add keyword, press Enter" />
          </form>
        </div>
      </div>
      <div className="field">
        <span>Countries {f.countries.length === 0 && "(none picked = all watched countries)"}</span>
        <div className="chips">
          {f.countries.map((code) => (
            <span key={code} className="kw">{country(code).name}<button aria-label={`Remove ${country(code).name}`} onClick={() => toggleCountry(code)}>×</button></span>
          ))}
          <select id={`cty-${f.id}`} aria-label="Limit to a country" value="" onChange={(e) => e.target.value && toggleCountry(e.target.value)}>
            <option value="">Limit to a country…</option>
            {profile.watch.filter((code) => !f.countries.includes(code)).map(country).sort((a, b) => a.name.localeCompare(b.name)).map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </div>
      </div>
      <label className="field">
        <span>Priority</span>
        <select id={`prio-${f.id}`} value={f.priority} onChange={(e) => set({ priority: e.target.value as Priority })}>
          <option value="high">High</option><option value="normal">Normal</option><option value="low">Low</option>
        </select>
      </label>
      <div className="field">
        <span>Your own sources for this focus area</span>
        {f.sources.length > 0 && (
          <ul className="srclist">
            {f.sources.map((s, i) => (
              <li key={i}><span className="kind">{s.type}</span><span className="grow">{s.name}<br /><span className="url">{s.url}</span></span>
                <button className="linkbtn" onClick={() => set({ sources: f.sources.filter((_, j) => j !== i) })}>Remove</button></li>
            ))}
          </ul>
        )}
        <AddSource id={f.id} onAdd={(s) => set({ sources: [...f.sources, s] })} />
      </div>
      <div className="fmeta">
        <span>{matches === null ? "Counting today's matches…" : `${matches} of today's stories match`}</span>
        {confirmDelete ? (
          <span className="row"><span>Delete this focus area?</span><button className="btn danger small" onClick={() => removeFocus(f.id)}>Delete</button><button className="btn ghost small" onClick={() => setConfirmDelete(false)}>Keep</button></span>
        ) : (
          <button className="linkbtn" onClick={() => setConfirmDelete(true)}>Delete</button>
        )}
      </div>
    </div>
  );
}

function AddSource({ id, onAdd }: { id: string; onAdd: (s: UserSource) => void }) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [type, setType] = useState<SourceType>("Press");
  return (
    <form className="addsrc" onSubmit={(e) => { e.preventDefault(); if (!name.trim() || !url.trim()) return; onAdd({ name: name.trim(), url: url.trim(), type }); setName(""); setUrl(""); }}>
      <input id={`sn-${id}`} aria-label="Source name" placeholder="Source name" value={name} onChange={(e) => setName(e.target.value)} />
      <input id={`su-${id}`} aria-label="Web address" placeholder="Web address" value={url} onChange={(e) => setUrl(e.target.value)} />
      <select id={`st-${id}`} aria-label="Source type" value={type} onChange={(e) => setType(e.target.value as SourceType)}>
        {SOURCE_TYPES.map((t) => <option key={t}>{t}</option>)}
      </select>
      <button className="btn ghost small" type="submit">Add source</button>
    </form>
  );
}
