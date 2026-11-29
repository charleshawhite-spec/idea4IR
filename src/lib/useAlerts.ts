import { useMemo } from "react";
import { TEMPLATE_COUNT, buildAlert } from "../data/sampleAlerts";
import type { Alert, ActorKind, FocusArea } from "../types";
import { country } from "./countries";
import { focusScore, rank } from "./relevance";
import { useProfile, useStore } from "./store";

/**
 * One sample alert per template, spread over the watchlist. When a focus area names countries,
 * matching templates are also placed on those countries, so a new focus area always shows its effect.
 */
function sampleAlertsFor(watch: string[], kind: ActorKind, focus: FocusArea[]): Alert[] {
  if (watch.length === 0) throw new Error("A profile needs at least one watched country");
  const all = Array.from({ length: TEMPLATE_COUNT }, (_, i) => buildAlert(i, country(watch[i % watch.length]!), kind));
  for (const f of focus.filter((f) => f.on)) {
    for (const code of f.countries) {
      for (let i = 0; i < TEMPLATE_COUNT; i++) {
        const a = buildAlert(i, country(code), kind);
        if (focusScore(a, f) > 0 && !all.some((x) => x.id === a.id)) all.push(a);
      }
    }
  }
  return all;
}

export function useRankedAlerts() {
  const profile = useProfile();
  const { focus } = useStore();
  return useMemo(() => rank(sampleAlertsFor(profile.watch, profile.kind, focus), focus), [profile, focus]);
}
