import { fmtChange, fmtNumber, type Quote } from "../lib/markets";

/** A month of daily closes as a small line, drawn in the up or down colour. */
export function Spark({ closes, up }: { closes: number[]; up: boolean }) {
  const min = Math.min(...closes);
  const span = Math.max(...closes) - min || 1;
  const pts = closes.map((c, i) => `${((i / (closes.length - 1)) * 100).toFixed(1)},${(28 - ((c - min) / span) * 26).toFixed(1)}`).join(" ");
  return (
    <svg className={`spark ${up ? "up" : "down"}`} viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={pts} fill="none" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function QuoteRow({ q }: { q: Quote }) {
  return (
    <tr>
      <td><b>{q.name}</b></td>
      <td className="num">{fmtNumber(q.price)}{q.currency && q.group !== "Bonds" && q.group !== "Currencies" ? <span className="hint"> {q.currency}</span> : null}</td>
      <td className={`num ${q.change > 0 ? "up" : q.change < 0 ? "down" : ""}`}>{fmtChange(q.change)}</td>
      <td className="sparkcell"><Spark closes={q.closes} up={q.closes.at(-1)! >= q.closes[0]!} /></td>
      <td className="hint">{new Date(q.time).toLocaleDateString(document.documentElement.lang, { day: "numeric", month: "short" })}</td>
    </tr>
  );
}
