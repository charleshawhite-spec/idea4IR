export const KIND_LABEL = { country: "Government", ngo: "NGO", igo: "International organisation", mnc: "Company", observer: "Observer" } as const;

/** "3 h ago", "2 days ago" */
export function ago(iso: string): string {
  const mins = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (mins < 60) return `${Math.max(1, mins)} min ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "1 day ago" : `${d} days ago`;
}

export const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, "");
