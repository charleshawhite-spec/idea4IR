import { useMemo } from "react";
import { sampleAlerts } from "../data/sampleAlerts";
import { country } from "./countries";
import { rank } from "./relevance";
import { useProfile, useStore } from "./store";

export function useRankedAlerts() {
  const profile = useProfile();
  const { focus } = useStore();
  const alerts = useMemo(() => sampleAlerts(profile.watch.map(country), profile.kind), [profile]);
  return useMemo(() => rank(alerts, focus), [alerts, focus]);
}
