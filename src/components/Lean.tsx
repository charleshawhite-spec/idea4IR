import { LEANS } from "../data/outlets";
import type { Lean as LeanT, Outlet } from "../types";

const SCALE = LEANS.filter((l) => l !== "State-aligned");

/** Five-step left-to-right scale with a marker, or a badge for state-aligned outlets. */
export function LeanScale({ lean }: { lean: LeanT }) {
  if (lean === "State-aligned") return <span className="pill p-unv">State-aligned</span>;
  if (lean === "Not rated") return <span className="hint">Lean not rated</span>;
  const pos = SCALE.indexOf(lean);
  return (
    <span className="lean" title={lean}>
      <span className="lean-track">{SCALE.map((l, i) => <i key={l} className={i === pos ? "on" : ""} />)}</span>
      <span>{lean}</span>
    </span>
  );
}

/** Ground-News-style bar: how the followed outlets spread across the lean scale. */
export function LeanMix({ outlets, context = "followed" }: { outlets: Outlet[]; context?: "followed" | "story" | "read" }) {
  const counts = LEANS.map((l) => ({ lean: l, n: outlets.filter((o) => o.lean === l).length }));
  const gaps = counts.filter((c) => c.n === 0 && c.lean !== "State-aligned").map((c) => c.lean.toLowerCase());
  return (
    <div className="mix">
      <div className="mix-bar" role="img" aria-label={counts.map((c) => `${c.lean}: ${c.n}`).join(", ")}>
        {counts.filter((c) => c.n > 0).map((c) => (
          <span key={c.lean} className={`seg seg-${LEANS.indexOf(c.lean)}`} style={{ flexGrow: c.n }}>{c.n}</span>
        ))}
      </div>
      <div className="mix-legend">
        {counts.map((c) => <span key={c.lean}><i className={`seg-${LEANS.indexOf(c.lean)}`} />{c.lean} {c.n}</span>)}
      </div>
      {gaps.length > 0 && <p className="hint">{context === "followed" ? `Blind spot: you follow no ${gaps.join(", ")} outlets.` : context === "read" ? `You opened nothing from ${gaps.join(", ")} outlets.` : `Not reported by any ${gaps.join(", ")} outlet in our list.`}</p>}
    </div>
  );
}
