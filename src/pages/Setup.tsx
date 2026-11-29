import { useState } from "react";
import { CountrySelect } from "../components/CountrySelect";
import { ACTOR_KINDS, IGOS, MNC_SECTORS, NGO_SECTORS, OBSERVER } from "../data/actors";
import { COUNTRIES } from "../data/countries";
import { suggestionsFor } from "../data/focusSuggestions";
import { country, subregionOf } from "../lib/countries";
import { go } from "../lib/route";
import { useStore } from "../lib/store";
import type { ActorKind, Profile } from "../types";

const SUBREGIONS = [...new Set(COUNTRIES.map((c) => c.subregion))].sort();
const UN_AGENCY = "A UN agency or programme";

export function Setup() {
  const store = useStore();
  const [kind, setKind] = useState<ActorKind | null>(store.profile?.kind ?? null);
  const [name, setName] = useState(store.profile?.name ?? "");
  const [sector, setSector] = useState(store.profile?.sector ?? "");
  const [homeCode, setHomeCode] = useState(store.profile?.homeCode ?? "");
  const [igo, setIgo] = useState(store.profile?.kind === "igo" ? store.profile.name : "");
  const [watch, setWatch] = useState<string[]>(store.profile?.watch ?? []);
  const [picked, setPicked] = useState<Set<number>>(new Set());

  const chooseKind = (k: ActorKind) => {
    setKind(k);
    setName(k === "observer" ? OBSERVER.name : "");
    setSector(k === "country" ? "Foreign ministry" : k === "igo" ? "Intergovernmental organisation" : k === "observer" ? OBSERVER.sector : "");
    setHomeCode("");
    setIgo("");
    setWatch(k === "observer" ? OBSERVER.watch : []);
    setPicked(new Set());
  };
  const observer = kind === "observer";
  const chooseHome = (code: string) => {
    setHomeCode(code);
    if (kind === "country") {
      setName(code ? country(code).name : "");
      setWatch(code ? subregionOf(code) : []);
    }
  };
  const chooseIgo = (value: string) => {
    setIgo(value);
    setName(value === UN_AGENCY ? "" : value);
    setWatch(IGOS.find((i) => i.name === value)?.startWatch ?? []);
  };
  const addWatch = (codes: string[]) => setWatch((w) => [...new Set([...w, ...codes])]);

  const detailsDone = kind !== null && name.trim() !== "" && sector !== "" && (kind !== "mnc" || homeCode !== "");
  const suggestions = kind && detailsDone ? suggestionsFor({ kind, sector }) : [];
  // Observers need no focus areas: their brief is ranked by how widely each story was reported.
  const ready = detailsDone && watch.length > 0 && (observer || picked.size > 0);

  const finish = () => {
    if (!kind) throw new Error("finish called before a kind was chosen");
    const profile: Profile = { kind, name: name.trim(), sector, homeCode: homeCode || null, watch };
    store.start(profile, suggestions.filter((_, i) => picked.has(i)));
    go("alerts");
  };

  return (
    <div className="setup">
      <h1>Set up your brief</h1>
      <p className="hint">The brief, the suggested focus areas and the note adapt to your choice. You can change it any time.</p>

      <section className="step">
        <h2><span className="n">1</span> I work for</h2>
        <div className="kinds">
          {ACTOR_KINDS.map((a) => (
            <button key={a.kind} className="kind" aria-pressed={kind === a.kind} onClick={() => chooseKind(a.kind)}>
              <b>{a.label}</b>
              <span>{a.blurb}</span>
            </button>
          ))}
        </div>
      </section>

      {kind && !observer && (
        <section className="step">
          <h2><span className="n">2</span> Details</h2>
          <div className="fields">
            {kind === "country" && (
              <label className="field">
                <span>Country</span>
                <CountrySelect id="home" value={homeCode} onChange={chooseHome} placeholder="Choose a country" />
              </label>
            )}
            {kind === "igo" && (
              <>
                <label className="field">
                  <span>Organisation</span>
                  <select id="igo" value={igo} onChange={(e) => chooseIgo(e.target.value)}>
                    <option value="">Choose an organisation</option>
                    {IGOS.map((i) => <option key={i.name}>{i.name}</option>)}
                  </select>
                </label>
                {igo === UN_AGENCY && (
                  <label className="field">
                    <span>Which one</span>
                    <input id="igoName" value={name} onChange={(e) => setName(e.target.value)} placeholder="For example UNHCR, UNDP or WHO" />
                  </label>
                )}
              </>
            )}
            {(kind === "ngo" || kind === "mnc") && (
              <>
                <label className="field">
                  <span>Organisation name</span>
                  <input id="orgName" value={name} onChange={(e) => setName(e.target.value)} placeholder={kind === "ngo" ? "Your NGO's name" : "Your company's name"} />
                </label>
                <label className="field">
                  <span>Sector</span>
                  <select id="sector" value={sector} onChange={(e) => setSector(e.target.value)}>
                    <option value="">Choose a sector</option>
                    {(kind === "ngo" ? NGO_SECTORS : MNC_SECTORS).map((s) => <option key={s}>{s}</option>)}
                  </select>
                </label>
              </>
            )}
            {kind === "mnc" && (
              <label className="field">
                <span>Headquarters</span>
                <CountrySelect id="hq" value={homeCode} onChange={setHomeCode} placeholder="Choose a country" />
              </label>
            )}
          </div>
        </section>
      )}

      {detailsDone && !observer && (
        <section className="step">
          <h2><span className="n">3</span> Countries to watch</h2>
          <p className="hint">
            {kind === "country" && "We started with your neighbours in the same UN sub-region. "}
            {kind === "igo" && watch.length > 0 && "We started with a suggested list for your organisation. "}
            Add or remove countries freely.
          </p>
          <div className="chips">
            {watch.map((code) => (
              <span key={code} className="kw">
                {country(code).name}
                <button aria-label={`Remove ${country(code).name}`} onClick={() => setWatch((w) => w.filter((c) => c !== code))}>×</button>
              </span>
            ))}
            {watch.length === 0 && <span className="hint">No countries yet. Add at least one.</span>}
          </div>
          <div className="fields">
            <label className="field">
              <span>Add a country</span>
              <CountrySelect id="addCountry" value="" onChange={(c) => c && addWatch([c])} placeholder="Choose a country" exclude={watch} />
            </label>
            <label className="field">
              <span>Add a whole sub-region</span>
              <select id="addSub" value="" onChange={(e) => addWatch(COUNTRIES.filter((c) => c.subregion === e.target.value && c.code !== homeCode).map((c) => c.code))}>
                <option value="">Choose a sub-region</option>
                {SUBREGIONS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            {watch.length > 0 && <button className="btn ghost small" onClick={() => setWatch([])}>Clear all</button>}
          </div>
        </section>
      )}

      {detailsDone && watch.length > 0 && (
        <section className="step">
          <h2><span className="n">{observer ? 2 : 4}</span> {observer ? "Pick topics to follow (optional)" : "Pick focus areas to start with"}</h2>
          <p className="hint">{observer ? "You follow every country. Pick topics to rank stories by, or none to see the most reported stories first." : `Suggestions for ${kind === "country" ? "a foreign ministry" : `a ${sector.toLowerCase()} ${kind === "ngo" ? "NGO" : kind === "mnc" ? "company" : "organisation"}`}. Pick the ones that fit. You can edit them or write your own later.`}</p>
          <div className="sugs">
            {suggestions.map((s, i) => (
              <label key={s.name} className="check">
                <input type="checkbox" id={`sug-${i}`} checked={picked.has(i)} onChange={() => setPicked((p) => { const n = new Set(p); if (n.has(i)) n.delete(i); else n.add(i); return n; })} />
                <span><b>{s.name}</b><br /><span className="hint">{s.need}</span></span>
              </label>
            ))}
          </div>
        </section>
      )}

      <div className="row">
        <button className="btn" disabled={!ready} onClick={finish}>Open my brief</button>
        {store.profile && <span className="hint">Starting again replaces your current focus areas.</span>}
      </div>
    </div>
  );
}
