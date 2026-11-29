import type { Alert, FocusArea } from "../types";

const PRIORITY_WEIGHT = { high: 1.5, normal: 1, low: 0.5 } as const;
const LEVEL_WEIGHT = { priority: 2, watch: 1 } as const;

function alertText(a: Alert): string {
  return [a.title, a.summary, a.topic, ...a.tags, ...a.claims.map((c) => c.text), ...a.evidence.map((e) => e.text)].join(" ").toLowerCase();
}

/** "protests" should match "protest": compare on a simple stem when the word is long enough. */
function stem(word: string): string {
  const w = word.toLowerCase();
  const s = w.replace(/(ing|ed|es|s)$/, "");
  return s.length >= 4 ? s : w;
}

export function keywordHits(a: Alert, f: FocusArea): string[] {
  const text = alertText(a);
  return f.keywords.filter((k) => text.includes(stem(k)));
}

export function focusScore(a: Alert, f: FocusArea): number {
  if (!f.on) return 0;
  if (f.countries.length > 0 && !f.countries.includes(a.country.code)) return 0;
  const hits = keywordHits(a, f).length;
  return hits === 0 ? 0 : Math.min(5, 2 + hits) * PRIORITY_WEIGHT[f.priority];
}

export function matchingFocus(a: Alert, focus: FocusArea[]): FocusArea[] {
  return focus.filter((f) => focusScore(a, f) > 0);
}

export interface Ranked {
  alert: Alert;
  score: number; // 0 = matches no focus area
}

export function rank(alerts: Alert[], focus: FocusArea[]): Ranked[] {
  return alerts
    .map((alert) => {
      const s = focus.reduce((sum, f) => sum + focusScore(alert, f), 0);
      return { alert, score: s === 0 ? 0 : Math.round(s + LEVEL_WEIGHT[alert.level]) };
    })
    .sort((x, y) => y.score - x.score || LEVEL_WEIGHT[y.alert.level] - LEVEL_WEIGHT[x.alert.level]);
}
