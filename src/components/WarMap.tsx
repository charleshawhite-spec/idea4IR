import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { Headline } from "./StoryParts";
import { ago } from "./ui";
import { country } from "../lib/countries";
import { useNewsFile, shortDate } from "../lib/data";
import { useLiveFile } from "../lib/live";
import { useNews } from "../lib/news";
import { outlet } from "../lib/outlets";
import { WAR_COUNTRIES } from "../lib/places";
import { useStore } from "../lib/store";
import { locate, type Place } from "../lib/warmap";
import type { OsintFile, Post } from "../pages/Osint";
import CENTROIDS from "../data/centroids.json";
import type { Article, ConflictFile, FiresFile, FlightsFile, FrontlineFile, OutagesFile } from "../types";

const THEATRES: { name: string; bounds: L.LatLngBoundsExpression }[] = [
  { name: "All wars", bounds: [[-6, -20], [56, 100]] },
  { name: "Ukraine", bounds: [[44, 22], [53, 41]] },
  { name: "Gaza and Israel", bounds: [[29.5, 33.9], [33.4, 35.9]] },
  { name: "Lebanon and Syria", bounds: [[32.3, 35], [37.4, 42.4]] },
  { name: "Iran", bounds: [[25, 44], [39.8, 63.4]] },
  { name: "Yemen and Red Sea", bounds: [[12, 38], [19, 54]] },
  { name: "Sudan", bounds: [[8.6, 21.8], [22.3, 38.6]] },
  { name: "Sahel", bounds: [[9.4, -12.3], [24, 16]] },
  { name: "DR Congo", bounds: [[-5, 26], [3.5, 31.5]] },
  { name: "Myanmar", bounds: [[9.6, 92.2], [28.5, 101.2]] },
  { name: "Haiti", bounds: [[17.9, -74.6], [20.1, -71.6]] },
];
const HOURS = 24;
const WARS = new Set(WAR_COUNTRIES);
const LIST = 12;

type Report = { at: string; place: Place } & ({ kind: "news"; a: Article } | { kind: "osint"; p: Post });

const idsOf = (f: OsintFile) => f.posts.map((p) => p.id);
const flightIds = (f: FlightsFile) => f.flights.map((a) => a.hex);
const POINT = CENTROIDS as unknown as Record<string, [number, number]>;
const recent = (iso: string) => Date.now() - Date.parse(iso) < HOURS * 3600_000;
const atWar = (codes: string[]) => codes.filter((c) => WARS.has(c));

/** The place a report names: in the headline first, then in the summary. */
function placeOf(title: string, summary: string, codes: string[]): Place | null {
  return locate(title, codes) ?? locate(summary, codes);
}

/**
 * An interactive map of the wars: Ukraine's occupied area from DeepStateMap, the last day's news and OSINT
 * reports pinned to the town they name, and the deadliest events UCDP recorded.
 */
export function WarMap() {
  const news = useNews();
  const { state: osint } = useLiveFile<OsintFile>("osint.json", idsOf);
  const front = useNewsFile<FrontlineFile>("frontline.json");
  const conflict = useNewsFile<ConflictFile>("conflict.json");
  const fires = useNewsFile<FiresFile>("fires.json");
  const outages = useNewsFile<OutagesFile>("outages.json");
  const { state: flights } = useLiveFile<FlightsFile>("flights.json", flightIds);
  const { theme } = useStore();
  const [theatre, setTheatre] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<L.Map | null>(null);
  const [layers] = useState(() => ({ front: L.layerGroup(), reports: L.layerGroup(), ucdp: L.layerGroup(), fires: L.layerGroup(), flights: L.layerGroup(), outages: L.layerGroup() }));

  const reports = useMemo(() => {
    const out: Report[] = [];
    if (news.status === "ready") {
      for (const a of news.news.articles) {
        const codes = atWar(a.countries);
        if (codes.length === 0 || !recent(a.published)) continue;
        const place = placeOf(a.title, a.summary, codes);
        if (place) out.push({ kind: "news", a, at: a.published, place });
      }
    }
    if (osint.status === "ready") {
      for (const p of osint.file.posts) {
        const codes = atWar(p.countries);
        if (codes.length === 0 || !recent(p.published)) continue;
        const place = locate(p.text, codes);
        if (place) out.push({ kind: "osint", p, at: p.published, place });
      }
    }
    return out.sort((x, y) => y.at.localeCompare(x.at));
  }, [news, osint]);

  // The map itself, made once. The scroll wheel zooms only after a click on the map, so the page still scrolls.
  useEffect(() => {
    const m = L.map(box.current!, { scrollWheelZoom: false, zoomSnap: 0.5, worldCopyJump: true });
    m.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
    m.on("focus", () => m.scrollWheelZoom.enable());
    m.on("blur", () => m.scrollWheelZoom.disable());
    L.control.layers(undefined, {
      "Occupied area (DeepStateMap)": layers.front.addTo(m),
      [`Reports, last ${HOURS} hours`]: layers.reports.addTo(m),
      "Fires seen by satellite, 24 hours (NASA)": layers.fires.addTo(m),
      "Military aircraft (adsb.fi)": layers.flights.addTo(m),
      "Internet outages (IODA)": layers.outages.addTo(m),
      "Deadliest recorded events (UCDP)": layers.ucdp.addTo(m),
    }, { collapsed: true }).addTo(m);
    setMap(m);
    return () => {
      m.remove();
      setMap(null);
    };
  }, [layers]);

  useEffect(() => {
    if (!map) return;
    const tiles = L.tileLayer(`https://{s}.basemaps.cartocdn.com/${theme === "dark" ? "dark_all" : "light_all"}/{z}/{x}/{y}{r}.png`, {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: "abcd",
      maxZoom: 13,
    }).addTo(map);
    return () => void tiles.remove();
  }, [map, theme]);

  useEffect(() => {
    map?.fitBounds(THEATRES[theatre]!.bounds);
    setSelected(null);
  }, [map, theatre]);

  useEffect(() => {
    layers.front.clearLayers();
    if (front.status === "ready") {
      L.geoJSON(front.file.ukraine.area, { style: { color: "#A12A1F", weight: 1, fillColor: "#C0392B", fillOpacity: 0.22 }, interactive: false }).addTo(layers.front);
    }
  }, [front, layers]);

  useEffect(() => {
    layers.ucdp.clearLayers();
    if (conflict.status !== "ready") return;
    for (const e of conflict.file.events) {
      L.circleMarker([e.lat, e.lon], { radius: 3, color: "#555", weight: 1, fillColor: "#888", fillOpacity: 0.7 })
        .bindTooltip(`${shortDate(e.date)} · ${e.deaths} ${e.deaths === 1 ? "death" : "deaths"} · ${e.sides} · ${e.place}`)
        .addTo(layers.ucdp);
    }
  }, [conflict, layers]);

  useEffect(() => {
    layers.fires.clearLayers();
    if (fires.status !== "ready") return;
    for (const f of fires.file.fires) {
      L.circleMarker([f.lat, f.lon], { radius: 2.5, stroke: false, fillColor: "#E67E22", fillOpacity: 0.85 })
        .bindTooltip(`Fire or heat spot · ${ago(f.at)} · ${Math.round(f.frp)} MW`)
        .addTo(layers.fires);
    }
  }, [fires, layers]);

  useEffect(() => {
    layers.flights.clearLayers();
    if (flights.status !== "ready") return;
    for (const a of flights.file.flights) {
      const icon = L.divIcon({ className: "plane", html: `<span style="transform:rotate(${(a.track ?? 90) - 90}deg)">✈</span>`, iconSize: [16, 16] });
      const name = [a.callsign, a.type, a.reg].filter(Boolean).join(" · ") || a.hex;
      L.marker([a.lat, a.lon], { icon, keyboard: false })
        .bindTooltip(`${name}${a.alt === null ? "" : ` · ${a.alt.toLocaleString()} ft`}`)
        .addTo(layers.flights);
    }
  }, [flights, layers]);

  useEffect(() => {
    layers.outages.clearLayers();
    if (outages.status !== "ready") return;
    for (const o of outages.file.outages) {
      const at = POINT[o.country];
      if (!at) continue; // Tuvalu: too small to pin
      L.circleMarker(at, { radius: 14, color: "#6C3483", weight: 2, dashArray: "4 3", fillColor: "#8E44AD", fillOpacity: 0.15 })
        .bindTooltip(`${country(o.country).name}: internet outage signals in the last 24 hours (IODA score ${o.score.toLocaleString()})`)
        .addTo(layers.outages);
    }
  }, [outages, layers]);

  useEffect(() => {
    layers.reports.clearLayers();
    const byPlace = new Map<string, Report[]>();
    for (const r of reports) byPlace.set(r.place.key, [...(byPlace.get(r.place.key) ?? []), r]);
    for (const [key, list] of byPlace) {
      const { name, country: code, lat, lon } = list[0]!.place;
      L.circleMarker([lat, lon], { radius: 5 + 2 * Math.sqrt(list.length), color: "#7A1A12", weight: 1.5, fillColor: "#C0392B", fillOpacity: 0.8 })
        .bindTooltip(`${name}, ${country(code).name}: ${list.length} ${list.length === 1 ? "report" : "reports"}`)
        .on("click", () => setSelected(key))
        .addTo(layers.reports);
    }
  }, [reports, layers]);

  const bounds = L.latLngBounds(THEATRES[theatre]!.bounds as L.LatLngBoundsLiteral);
  const shown = selected
    ? reports.filter((r) => r.place.key === selected)
    : reports.filter((r) => theatre === 0 || bounds.contains([r.place.lat, r.place.lon])).slice(0, LIST);
  const loading = news.status === "loading" || osint.status === "loading";

  return (
    <div className="warmap">
      <div className="tabs" role="tablist" aria-label="Choose a war">
        {THEATRES.map((t, i) => <button key={t.name} role="tab" aria-selected={theatre === i} onClick={() => setTheatre(i)}>{t.name}</button>)}
      </div>
      <div className="warmap-body">
        <div ref={box} className="warmap-map" aria-label="Interactive map of the wars" />
        <aside className="warmap-list">
          <h3>{selected ? `${shown[0]?.place.name ?? ""}, ${shown[0] ? country(shown[0].place.country).name : ""}` : `Latest: ${THEATRES[theatre]!.name}`}</h3>
          {selected && <button className="linkbtn" onClick={() => setSelected(null)}>Back to the latest</button>}
          {loading && <p className="hint">Loading reports…</p>}
          {news.status === "error" && <p className="error">The news could not be loaded ({news.message}).</p>}
          {!loading && shown.length === 0 && <p className="hint">No report in the last {HOURS} hours names a town here.</p>}
          <ol className="compact-list">
            {shown.map((r) => (
              <li key={r.kind === "news" ? r.a.id : r.p.id}>
                <span className="hint">{r.place.name} · {ago(r.at)} · {r.kind === "news" ? outlet(r.a.outlet).name : "OSINT, unverified"}</span>
                {r.kind === "news"
                  ? <Headline a={r.a} className="plain-link" />
                  : <a href={r.p.url} target="_blank" rel="noreferrer" className="plain-link">{r.p.text.length > 160 ? `${r.p.text.slice(0, 160)}…` : r.p.text}</a>}
              </li>
            ))}
          </ol>
        </aside>
      </div>
      <ul className="warmap-key hint">
        <li><i className="k-report" />News and OSINT from the last {HOURS} hours, at the first town they name (found automatically, so not a confirmed strike)</li>
        <li><i className="k-front" />Russian-occupied Ukraine, <a href="https://deepstatemap.live/" target="_blank" rel="noreferrer">DeepStateMap</a>{front.status === "ready" && ` ${shortDate(front.file.ukraine.date)}`} via <a href="https://github.com/cyterat/deepstate-map-data" target="_blank" rel="noreferrer">deepstate-map-data</a>. No free control map exists for the other wars</li>
        <li><i className="k-fire" />Fires and heat spots seen by <a href="https://firms.modaps.eosdis.nasa.gov/" target="_blank" rel="noreferrer">NASA FIRMS</a> satellites in 24 hours, near the front lines only (often strikes, shelling or burning depots)</li>
        <li><span className="k-plane">✈</span>Military aircraft broadcasting their position, from <a href="https://adsb.fi/" target="_blank" rel="noreferrer">adsb.fi</a>; most combat aircraft switch this off</li>
        <li><i className="k-outage" />Countries with internet outage signals in 24 hours, from <a href="https://ioda.inetintel.cc.gatech.edu/" target="_blank" rel="noreferrer">IODA</a>{outages.status === "ready" && `: ${outages.file.outages.map((o) => country(o.country).name).join(", ") || "none"}`}</li>
        <li><i className="k-ucdp" />Deadliest events recorded by <a href="https://ucdp.uu.se/" target="_blank" rel="noreferrer">UCDP</a>, about a month behind. Turn layers on and off with the button at the top right; click the map to zoom with the scroll wheel</li>
      </ul>
    </div>
  );
}
