import MAP from "../data/worldmap.json";
import { country } from "../lib/countries";

const PATHS: Record<string, string> = MAP.paths;

/** Shade 1 to 3 by share of the busiest country; 0 means not in the news. */
function level(n: number, max: number): number {
  if (n === 0) return 0;
  return n / max >= 0.6 ? 3 : n / max >= 0.25 ? 2 : 1;
}

/**
 * World map shaded by how often each country is in the news. Countries without a count are drawn
 * as background. With onSelect, countries with news can be clicked.
 */
export function WorldMap({ counts, unit, selected = null, onSelect, compact = false, label = "World map shaded by how much each country is in the news", hint = "Click a country to see only its stories." }: { counts: Record<string, number>; unit: [string, string]; selected?: string | null; onSelect?: (code: string) => void; compact?: boolean; label?: string; hint?: string }) {
  const max = Math.max(1, ...Object.values(counts));
  return (
    <figure className={`worldmap${compact ? " compact" : ""}`}>
      <svg viewBox={`0 0 ${MAP.width} ${MAP.height}`} role="img" aria-label={label}>
        <path d={MAP.other} className="lv-x" />
        {Object.entries(PATHS).map(([code, d]) => {
          const n = counts[code];
          const active = n !== undefined && n > 0 && onSelect;
          return (
            <path key={code} d={d} className={`${n === undefined ? "lv-x" : `lv-${level(n, max)}`}${selected === code ? " sel" : ""}${active ? " click" : ""}`}
              onClick={active ? () => onSelect(code) : undefined}>
              <title>{country(code).name}{n !== undefined && `: ${n} ${n === 1 ? unit[0] : unit[1]}`}</title>
            </path>
          );
        })}
      </svg>
      <figcaption>
        <span className="key"><i className="lv-0" />None</span>
        <span className="key"><i className="lv-1" />Some</span>
        <span className="key"><i className="lv-2" />More</span>
        <span className="key"><i className="lv-3" />Most</span>
        {onSelect && <span className="hint">{hint}</span>}
      </figcaption>
    </figure>
  );
}
