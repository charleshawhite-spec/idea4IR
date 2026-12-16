import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import { Headline } from "../components/StoryParts";
import { ago } from "../components/ui";
import { country } from "../lib/countries";
import { shortDate, useNewsFile } from "../lib/data";
import { useNews } from "../lib/news";
import { outlet } from "../lib/outlets";
import type { AviationFile } from "../types";

type Tab = "warnings" | "gps" | "news";
const NEWS_HOURS = 48;
// Headlines about threats to flying: closed airspace, jamming, or an aviation word next to a threat word
// (drones over an airport, flights cancelled after an attack, an aircraft shot down).
const ALWAYS = /\b(airspace|NOTAMs?|no-fly zone|(?:GPS|GNSS) (?:jamming|spoofing|interference)|jamm(?:ing|ed)|spoof(?:ing|ed))\b/i;
const FLYING = /\b(airports?|airlines?|airliners?|aviation|flights?|aircraft|planes?|passenger jets?|air traffic)\b/i;
const THREAT = /\b(drones?|missiles?|rockets?|air ?strikes?|attack\w*|shot down|downed|hijack\w*|bomb\w*|threats?|air defen[cs]e|intercept\w*|clos(?:ed|es|ure)|shut|suspend\w*|cancel\w*|divert\w*|evacuat\w*|unidentified objects?)\b/i;
const aboutThreat = (title: string) => ALWAYS.test(title) || (FLYING.test(title) && THREAT.test(title));

/** Threats to civil flying: EASA's conflict-zone warnings, GPS jamming seen by aircraft, and the news about both. */
export function Aviation() {
  const file = useNewsFile<AviationFile>("aviation.json");
  const [tab, setTab] = useState<Tab>("warnings");
  return (
    <div className="stack">
      <div className="page-head">
        <h1>Aviation threat watch</h1>
        <p className="hint">
          Airspace that European regulators tell airlines to avoid, from the <a href="https://www.easa.europa.eu/en/domains/air-operations/czibs" target="_blank" rel="noreferrer">EASA conflict zone bulletins</a>;
          yesterday's GPS jamming as aircraft reported it, from <a href="https://gpsjam.org/" target="_blank" rel="noreferrer">GPSJAM</a>; and the last {NEWS_HOURS} hours of aviation security news.
          {file.status === "ready" && ` Checked ${ago(file.file.fetchedAt)}.`}
        </p>
      </div>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "warnings"} onClick={() => setTab("warnings")}>Airspace warnings</button>
        <button role="tab" aria-selected={tab === "gps"} onClick={() => setTab("gps")}>GPS jamming</button>
        <button role="tab" aria-selected={tab === "news"} onClick={() => setTab("news")}>In the news</button>
      </div>
      {tab !== "news" && file.status === "loading" && <p className="hint">Loading…</p>}
      {tab !== "news" && file.status === "error" && <p className="error">The aviation data could not be loaded ({file.message}).</p>}
      {tab === "warnings" && file.status === "ready" && <Warnings warnings={file.file.warnings} />}
      {tab === "gps" && file.status === "ready" && <Jamming gps={file.file.gps} />}
      {tab === "news" && <News />}
    </div>
  );
}

function Warnings({ warnings }: { warnings: AviationFile["warnings"] }) {
  const sorted = [...warnings].sort((a, b) => Number(b.avoid) - Number(a.avoid));
  return (
    <>
      <ol className="compact-list">
        {sorted.map((w) => (
          <li key={w.url + w.title}>
            <span className="warn-meta">
              <span className={`pill ${w.avoid ? "p-high" : "p-med"}`}>{w.avoid ? "Do not fly" : "Caution"}</span>
              <a className="compare-title" href={w.url} target="_blank" rel="noreferrer">{w.title}</a>
            </span>
            <details>
              <summary className="hint">{w.kind === "czib" ? `Bulletin ${w.number}` : "Information note"} · {w.revised ? `revised ${shortDate(w.revised)}` : `issued ${w.issued ? shortDate(w.issued) : "?"}`}{w.until && ` · valid until ${shortDate(w.until)}`}</summary>
              <p className="hint"><b>Airspace:</b> {w.airspace}</p>
              <p className="hint"><b>EASA's advice:</b> {w.advice}</p>
            </details>
          </li>
        ))}
      </ol>
      <p className="hint">"Do not fly" means EASA tells airlines not to operate in all or part of the airspace; "Caution" means to weigh the risk. The advice binds EU airlines and foreign airlines flying to the EU.</p>
    </>
  );
}

const COLOUR = { high: "#C0392B", medium: "#D4A017" } as const;

function Jamming({ gps }: { gps: AviationFile["gps"] }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const m = L.map(box.current!, { scrollWheelZoom: false, zoomSnap: 0.5, worldCopyJump: true }).fitBounds([[15, -10], [65, 80]]);
    m.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
    m.on("focus", () => m.scrollWheelZoom.enable());
    m.on("blur", () => m.scrollWheelZoom.disable());
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors · <a href="https://gpsjam.org/">GPSJAM</a>',
      maxZoom: 10,
    }).addTo(m);
    for (const h of gps.hexes) {
      L.polygon(h.ring, { color: COLOUR[h.level], weight: 0.5, fillColor: COLOUR[h.level], fillOpacity: 0.45 })
        .bindTooltip(`${h.country ? country(h.country).name : "At sea"} · ${h.share}% of ${h.aircraft} aircraft reported poor navigation accuracy`)
        .addTo(m);
    }
    return () => void m.remove();
  }, [gps]);

  const byCountry = new Map<string, number>();
  for (const h of gps.hexes) if (h.level === "high") byCountry.set(h.country, (byCountry.get(h.country) ?? 0) + 1);
  const ranked = [...byCountry].sort((a, b) => b[1] - a[1]);
  return (
    <div className="warmap">
      <div className="warmap-body">
        <div ref={box} className="warmap-map" aria-label="Map of GPS interference" />
        <aside className="warmap-list">
          <h3>Worst affected, {shortDate(gps.date)}</h3>
          <p className="hint">Areas with high interference (more than 10% of aircraft affected), by country.</p>
          <ol className="compact-list">
            {ranked.map(([c, n]) => <li key={c}><span>{c ? country(c).name : "At sea"}</span> <span className="hint">{n} {n === 1 ? "area" : "areas"}</span></li>)}
          </ol>
        </aside>
      </div>
      <ul className="warmap-key hint">
        <li><i style={{ background: COLOUR.high, borderRadius: 0 }} />High: more than 10% of aircraft in the area reported poor GPS accuracy</li>
        <li><i style={{ background: COLOUR.medium, borderRadius: 0 }} />Medium: 2 to 10%</li>
        <li>Each area is about 40 km across. Data for {shortDate(gps.date)} (UTC) from <a href="https://gpsjam.org/" target="_blank" rel="noreferrer">GPSJAM</a>, built from aircraft position broadcasts. Poor accuracy usually means jamming or spoofing, often near wars and military sites. Click the map to zoom with the scroll wheel.</li>
      </ul>
    </div>
  );
}

function News() {
  const news = useNews();
  if (news.status === "loading") return <p className="hint">Loading the news…</p>;
  if (news.status === "error") return <p className="error">The news could not be loaded ({news.message}).</p>;
  const since = Date.now() - NEWS_HOURS * 3600_000;
  const hits = news.news.articles.filter((a) => Date.parse(a.published) > since && aboutThreat(a.title));
  if (hits.length === 0) return <p className="hint">No aviation security headline in the last {NEWS_HOURS} hours.</p>;
  return (
    <ol className="compact-list">
      {hits.map((a) => (
        <li key={a.id}>
          <span className="hint">{ago(a.published)} · {outlet(a.outlet).name}{a.countries.length > 0 && ` · ${a.countries.map((c) => country(c).name).join(", ")}`}</span>
          <Headline a={a} className="plain-link" />
        </li>
      ))}
    </ol>
  );
}
