import { fmtChange, fmtNumber, type Quote } from "../lib/markets";

const sign = (n: number) => (n > 0 ? "up" : n < 0 ? "down" : "");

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

/** A price as a small card: last value, day change and one-month change in green or red, and a month chart. */
export function QuoteCard({ q }: { q: Quote }) {
  const month = ((q.closes.at(-1)! - q.closes[0]!) / q.closes[0]!) * 100;
  return (
    <div className="qcard">
      <span className="qname">{q.name}</span>
      <span className="qprice">{fmtNumber(q.price)}{q.currency && q.group !== "Bonds" && q.group !== "Currencies" ? <span className="hint"> {q.currency}</span> : null}</span>
      <span className="qchg"><b className={sign(q.change)}>{fmtChange(q.change)}</b> <span className="hint">today</span> · <b className={sign(month)}>{fmtChange(month)}</b> <span className="hint">1 month</span></span>
      <Spark closes={q.closes} up={month >= 0} />
    </div>
  );
}
