import { useMemo, useState } from "react";
import { CountrySelect } from "../components/CountrySelect";
import { Headline } from "../components/StoryParts";
import { ago } from "../components/ui";
import { COUNTRIES } from "../data/countries";
import { country } from "../lib/countries";
import { fmtChange, useMarkets } from "../lib/markets";
import { useNews } from "../lib/news";
import { hydrateStories, outletLine } from "../lib/stories";
import { useStore } from "../lib/store";
import { summaryFor, useSummaries } from "../lib/summaries";
import type { Company, Story } from "../types";
import { Screening } from "./Screening";
import { useSanctions } from "./Sanctions";

type Tab = "brief" | "exposure" | "screen";
const ALL_CODES = COUNTRIES.map((c) => c.code);
const ITEMS = 7;
const PER_COUNTRY = 2;
type Role = "operate" | "source" | "sell";
const ROLE_WEIGHT: Record<Role, number> = { operate: 3, source: 2, sell: 1 };
const ROLE_TEXT: Record<Role, string> = { operate: "operates in", source: "sources from", sell: "sells to" };
const ROLE_LABEL: Record<Role, string> = { operate: "Where you operate", source: "Where you source", sell: "Where you sell" };

/** The Business tab: a company's exposure, a one-page daily brief ranked by it, and partner screening. */
export function Business() {
  const { company } = useStore();
  const [tab, setTab] = useState<Tab>(company ? "brief" : "exposure");
  return (
    <div className="stack">
      <div className="page-head">
        <h1>Business</h1>
        <p className="hint">Political risk for a company: tell us where you operate, source and sell, and the brief ranks today's news, markets and sanctions by your exposure. Your company details stay in this browser.</p>
      </div>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "brief"} onClick={() => setTab("brief")}>Daily brief</button>
        <button role="tab" aria-selected={tab === "exposure"} onClick={() => setTab("exposure")}>Your exposure</button>
        <button role="tab" aria-selected={tab === "screen"} onClick={() => setTab("screen")}>Partner screening</button>
      </div>
      {tab === "brief" && (company ? <DailyBrief company={company} /> : <p className="hint">First fill in <button className="linkbtn" onClick={() => setTab("exposure")}>your exposure</button>: the brief is built from it.</p>)}
      {tab === "exposure" && <Exposure onDone={() => setTab("brief")} />}
      {tab === "screen" && <Screening />}
    </div>
  );
}

// ---------------------------------------------------------------- exposure

function CountryList({ label, codes, onChange }: { label: string; codes: string[]; onChange: (codes: string[]) => void }) {
  const id = `exp-${label.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <div className="exp-field">
      <label htmlFor={id}><b>{label}</b></label>
      <div className="chips">
        {codes.map((c) => <button key={c} className="cty" aria-pressed="true" onClick={() => onChange(codes.filter((x) => x !== c))} title="Remove">{country(c).name} ×</button>)}
        <CountrySelect id={id} value="" onChange={(c) => c && onChange([...codes, c])} placeholder="Add a country" exclude={codes} />
      </div>
    </div>
  );
}

function Exposure({ onDone }: { onDone: () => void }) {
  const { company, setCompany } = useStore();
  const [draft, setDraft] = useState<Company>(company ?? { name: "", operate: [], source: [], sell: [], goods: [] });
  const [goods, setGoods] = useState(draft.goods.join(", "));
  const set = (patch: Partial<Company>) => setDraft((d) => ({ ...d, ...patch }));
  const any = draft.operate.length + draft.source.length + draft.sell.length > 0;
  const save = () => {
    setCompany({ ...draft, name: draft.name.trim() || "Your company", goods: goods.split(",").map((g) => g.trim().toLowerCase()).filter(Boolean) });
    onDone();
  };
  return (
    <section className="council exp-form">
      <div className="exp-field">
        <label htmlFor="exp-name"><b>Company name</b></label>
        <input id="exp-name" value={draft.name} placeholder="For example: Northsea Foods" onChange={(e) => set({ name: e.target.value })} />
      </div>
      <CountryList label="Where you operate (offices, plants, staff)" codes={draft.operate} onChange={(operate) => set({ operate })} />
      <CountryList label="Where you source from (suppliers, inputs)" codes={draft.source} onChange={(source) => set({ source })} />
      <CountryList label="Where you sell" codes={draft.sell} onChange={(sell) => set({ sell })} />
      <div className="exp-field">
        <label htmlFor="exp-goods"><b>What you move or depend on</b> <span className="hint">(optional, comma separated)</span></label>
        <input id="exp-goods" value={goods} placeholder="For example: wheat, shipping, semiconductors" onChange={(e) => setGoods(e.target.value)} />
        <span className="hint">News naming these anywhere in the world joins your brief.</span>
      </div>
      <div className="row">
        <button className="btn" disabled={!any} onClick={save}>Save and open the brief</button>
        {company && <button className="btn ghost" onClick={() => { if (confirm("Remove your company details from this browser?")) { setCompany(null); setDraft({ name: "", operate: [], source: [], sell: [], goods: [] }); setGoods(""); } }}>Clear</button>}
        {!any && <span className="hint">Add at least one country.</span>}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- daily brief

/** How sure the reporting is: many outlets, with at least one rated highly reliable, is high. */
function confidence(s: Story): { level: "High" | "Moderate" | "Low"; why: string } {
  const n = s.outlets.length;
  const reliable = s.outlets.filter((o) => o.reliability === "High").length;
  const why = `${n} outlet${n === 1 ? "" : "s"}, ${reliable} rated highly reliable`;
  if (n >= 5 && reliable >= 2) return { level: "High", why };
  if (n >= 2 && reliable >= 1) return { level: "Moderate", why };
  return { level: "Low", why };
}

function DailyBrief({ company }: { company: Company }) {
  const news = useNews();
  const summaries = useSummaries();
  const markets = useMarkets();
  const sanctions = useSanctions();
  const roleOf = useMemo(() => {
    const m = new Map<string, Role>();
    for (const r of ["sell", "source", "operate"] as Role[]) for (const c of company[r]) m.set(c, r); // strongest role wins
    return m;
  }, [company]);
  const goodsRe = useMemo(() => (company.goods.length ? new RegExp(`\\b(${company.goods.map((g) => g.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "i") : null), [company]);

  const items = useMemo(() => {
    if (news.status !== "ready") return [];
    const stories = hydrateStories(news.news, ALL_CODES);
    const seen = new Set<string>();
    return stories
      .map((s) => {
        const role = roleOf.get(s.country.code) ?? null;
        const text = s.articles.map((a) => `${a.title} ${a.summary}`).join(" ");
        const good = goodsRe ? (text.match(goodsRe)?.[1]?.toLowerCase() ?? null) : null;
        const weight = (role ? ROLE_WEIGHT[role] : 0) + (good ? 1.5 : 0);
        return { s, role, good, score: weight * s.outlets.length };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .filter((x) => !seen.has(x.s.articles[0]!.id) && seen.add(x.s.articles[0]!.id))
      // At most two items per country, so one war does not fill the whole brief.
      .filter((x, _, all) => all.filter((y) => y.s.country.code === x.s.country.code).indexOf(x) < PER_COUNTRY)
      .slice(0, ITEMS);
  }, [news, roleOf, goodsRe]);

  const exposed = [...roleOf.keys()];
  const date = new Date().toLocaleDateString(document.documentElement.lang, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return (
    <article className="pdb">
      <header className="pdb-head">
        <span className="label">Daily brief for</span>
        <h2>{company.name}</h2>
        <p className="hint">{date} · exposure in {exposed.length} countr{exposed.length === 1 ? "y" : "ies"}{company.goods.length > 0 && ` · watching ${company.goods.join(", ")}`} <button className="linkbtn no-print" onClick={() => window.print()}>Print or save as PDF</button></p>
      </header>
      {news.status === "loading" && <p className="hint">Loading today's news…</p>}
      {news.status === "error" && <p className="error">The news could not be loaded ({news.message}).</p>}
      {news.status === "ready" && items.length === 0 && <p className="hint">No story in the last three days touches your countries or goods.</p>}
      <ol className="pdb-items">
        {items.map(({ s, role, good }, i) => {
          const sum = summaries ? summaryFor(summaries, s) : null;
          const conf = confidence(s);
          return (
            <li key={s.id}>
              <span className="pdb-num">{i + 1}</span>
              <div className="pdb-body">
                <span className="label">{s.country.name}{role && ` · ${ROLE_LABEL[role]}`}{good && ` · ${good}`} · {ago(s.articles[0]!.published)}</span>
                <h3 className="pdb-bluf">{sum?.bluf || s.articles[0]!.title}</h3>
                <p>{sum?.summary || s.articles[0]!.summary}</p>
                <dl className="pdb-facts">
                  <div><dt>Confidence</dt><dd><b className={`conf-${conf.level.toLowerCase()}`}>{conf.level}</b> <span className="hint">({conf.why})</span></dd></div>
                  <div><dt>Why it matters</dt><dd>{[role && `${company.name} ${ROLE_TEXT[role]} ${s.country.name}.`, good && `The reporting mentions ${good}, which you depend on.`].filter(Boolean).join(" ")}</dd></div>
                  {sum?.watch && <div><dt>What to watch</dt><dd>{sum.watch}</dd></div>}
                  <div><dt>Sources</dt><dd><Headline a={s.articles[0]!} className="plain-link" /> <span className="hint">· {outletLine(s, 3)}</span></dd></div>
                </dl>
              </div>
            </li>
          );
        })}
      </ol>

      <section className="pdb-corner">
        <div>
          <h3>Markets in your countries</h3>
          {markets.status !== "ready" ? <p className="hint">Loading…</p> : (
            <ul className="pdb-list">
              {exposed.flatMap((c) => markets.file.quotes.filter((q) => q.country === c && (q.group === "Stock indices" || q.group === "Currencies")).slice(0, 2)).map((q) => (
                <li key={q.symbol}>{q.name} <b className={q.change >= 0 ? "up" : "down"}>{fmtChange(q.change)}</b> <span className="hint">{country(q.country!).name}</span></li>
              ))}
              {exposed.every((c) => !markets.file.quotes.some((q) => q.country === c)) && <li className="hint">No tracked index or currency for your countries.</li>}
            </ul>
          )}
        </div>
        <div>
          <h3>Sanctions</h3>
          {sanctions.status !== "ready" ? <p className="hint">Loading…</p> : (() => {
            const names = exposed.map((c) => country(c).name.toLowerCase());
            const recent = sanctions.file.recent.filter((r) => names.some((n) => r.program.toLowerCase().includes(n)));
            return (
              <ul className="pdb-list">
                <li>{recent.length} new listing{recent.length === 1 ? "" : "s"} in the last 30 days under programmes naming your countries{recent.length > 0 && `: ${recent.slice(0, 3).map((r) => r.name).join(", ")}${recent.length > 3 ? "…" : ""}`}</li>
                <li>{sanctions.file.matches.filter((m) => m.confidence === "high").length} sanctioned names in today's news (<a href="#sanctions">see all</a>)</li>
                <li className="no-print">Check your suppliers and clients under Partner screening.</li>
              </ul>
            );
          })()}
        </div>
      </section>
      <p className="hint pdb-foot">Bottom lines, key points and what to watch are drafted automatically from the linked articles only; confidence comes from how many outlets reported the story and how reliable they are rated. Check the sources before acting.</p>
    </article>
  );
}
