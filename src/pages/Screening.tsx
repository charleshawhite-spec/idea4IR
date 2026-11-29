import { useState } from "react";
import { useNews } from "../lib/news";
import { outlet } from "../lib/outlets";
import type { SanctionsList } from "../types";

/** public/news/sanctions-names.json: every name and alias on the four lists, normalised. */
interface NamesFile {
  fetchedAt: string;
  lists: Record<SanctionsList, { name: string; page: string; records: number }>;
  records: [SanctionsList, string, string, string, string, string | null][]; // list, ref, type, programme, name, listed
  names: [string, number][]; // normalised name, record index
}
interface Result {
  input: string;
  level: "High" | "Medium" | null;
  hits: { record: NamesFile["records"][number]; matched: string }[];
  news: { title: string; url: string; outlet: string }[];
}

// Same normalisation as scripts/fetch-sanctions.mjs.
const norm = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^\p{L}\d]+/gu, " ").trim();
const FORMS = new Set("co ltd llc limited inc company corp corporation group sa ooo jsc ao pjsc llp gmbh plc fze fzco bv nv ag srl spa the".split(" "));
const core = (n: string) => n.split(" ").filter((w) => !FORMS.has(w));
const MAX_HITS = 5;
const SHORT: Record<SanctionsList, string> = { ofac: "US", un: "UN", eu: "EU", uk: "UK" };

let request: Promise<NamesFile> | null = null;
const loadNames = () =>
  (request ??= fetch("news/sanctions-names.json", { cache: "no-cache" }).then((r) => {
    if (!r.ok) throw new Error(`news/sanctions-names.json returned ${r.status}`);
    return r.json() as Promise<NamesFile>;
  }));

/**
 * One partner name against every listed name:
 * High when the names are the same (ignoring company forms like "Ltd" and word order),
 * Medium when every word of a name of two or more words appears in a listed name.
 */
function screen(input: string, file: NamesFile, texts: { norm: string; title: string; url: string; outlet: string }[]): Result {
  const words = core(norm(input));
  const key = [...words].sort().join(" ");
  const exact: Result["hits"] = [];
  const partial: Result["hits"] = [];
  if (words.length > 0) {
    for (const [name, rec] of file.names) {
      const theirs = core(name);
      if ([...theirs].sort().join(" ") === key) exact.push({ record: file.records[rec]!, matched: name });
      else if (words.length >= 2 && words.every((w) => theirs.includes(w))) partial.push({ record: file.records[rec]!, matched: name });
    }
  }
  const phrase = words.join(" ");
  const news = phrase.length >= 5 ? texts.filter((t) => ` ${t.norm} `.includes(` ${phrase} `)).slice(0, 3) : [];
  const hits = (exact.length ? exact : partial).filter((h, i, all) => all.findIndex((x) => x.record === h.record) === i).slice(0, MAX_HITS);
  return { input, level: exact.length ? "High" : partial.length ? "Medium" : null, hits, news };
}

/** Partner names checked against the US, UN, EU and UK lists and the last three days of news, entirely in this browser. */
export function Screening() {
  const news = useNews();
  const [text, setText] = useState("");
  const [results, setResults] = useState<Result[] | null>(null);
  const [state, setState] = useState<"idle" | "loading" | { error: string }>("idle");
  const [file, setFile] = useState<NamesFile | null>(null);

  const readUpload = async (f: File) => {
    // One name per line; for a spreadsheet export, the first column.
    const lines = (await f.text()).split(/\r?\n/).map((l) => l.split(/[,;\t]/)[0]!.replace(/^"|"$/g, "").trim()).filter(Boolean);
    setText(lines.join("\n"));
  };
  const run = async () => {
    setState("loading");
    try {
      const names = await loadNames();
      setFile(names);
      const texts = news.status === "ready" ? news.news.articles.map((a) => ({ norm: norm(`${a.title} ${a.summary}`), title: a.title, url: a.url, outlet: a.outlet })) : [];
      const inputs = [...new Set(text.split("\n").map((l) => l.trim()).filter(Boolean))];
      setResults(inputs.map((i) => screen(i, names, texts)));
      setState("idle");
    } catch (e) {
      setState({ error: (e as Error).message });
    }
  };
  const download = () => {
    const rows = [["Name", "Result", "Lists", "Listed as", "Programme", "In the news"], ...results!.map((r) => [
      r.input, r.level ? `${r.level} match` : "No match", r.hits.map((h) => SHORT[h.record[0]]).join(" "), r.hits.map((h) => h.record[4]).join("; "), r.hits.map((h) => h.record[3]).join("; "), r.news.map((n) => n.title).join("; "),
    ])];
    const csv = rows.map((row) => row.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `screening-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <section className="council">
      <p className="hint">Paste supplier or client names, one per line, or load a .txt or .csv file (first column). They are checked in your browser against the full US, UN, EU and UK sanctions lists and the last three days of news; the names are never sent anywhere.</p>
      <textarea className="screen-input" rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder={"Acme Shipping Ltd\nJohn Smith\nRosneft"} />
      <div className="row">
        <button className="btn" disabled={!text.trim() || state === "loading"} onClick={run}>{state === "loading" ? "Checking…" : "Check names"}</button>
        <label className="btn ghost">Load a file<input type="file" accept=".txt,.csv,text/plain,text/csv" hidden onChange={(e) => e.target.files?.[0] && readUpload(e.target.files[0])} /></label>
        {results && <button className="btn ghost" onClick={download}>Download results (CSV)</button>}
      </div>
      {typeof state === "object" && <p className="error">The sanctions lists could not be loaded ({state.error}).</p>}
      {results && file && (
        <>
          <p className="hint">{results.filter((r) => r.level).length} of {results.length} names match a listed name · lists read {new Date(file.fetchedAt).toLocaleString(document.documentElement.lang, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</p>
          <ol className="compact-list">
            {results.map((r) => (
              <li key={r.input}>
                <span className="sx-head">
                  <b>{r.input}</b>
                  {r.level ? <span className={`pill ${r.level === "High" ? "p-high" : "p-line"}`}>{r.level} match</span> : <span className="hint">No match</span>}
                  {r.news.length > 0 && <span className="pill p-acc">In the news</span>}
                </span>
                {r.hits.map((h, i) => (
                  <span key={i} className="hint"><abbr title={file.lists[h.record[0]].name} className="sx-list">{SHORT[h.record[0]]}</abbr> {h.record[4]} · {h.record[2]} · {h.record[3] || "programme not given"}{h.record[5] && ` · listed ${h.record[5]}`} · ref. {h.record[1]}</span>
                ))}
                {r.news.map((n) => <span key={n.url} className="hint">News: <a href={n.url} target="_blank" rel="noreferrer">{n.title}</a> ({outlet(n.outlet).name})</span>)}
              </li>
            ))}
          </ol>
        </>
      )}
      <details className="how">
        <summary>How matching works</summary>
        <p className="hint">Accents, punctuation, word order and company forms such as Ltd, LLC or GmbH are ignored. High: the name is the same as a listed name or alias. Medium: every word of your name (two words or more) appears in a listed name, so it may be a different person or company. No match does not clear a partner: names are often spelled several ways. Check matches on the official list before acting.</p>
      </details>
    </section>
  );
}
