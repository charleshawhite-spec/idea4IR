export const KIND_LABEL = { country: "Government", ngo: "NGO", igo: "International organisation", mnc: "Company", observer: "Observer" } as const;

/** "3 h ago", "2 days ago" */
export function ago(iso: string): string {
  const mins = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (mins < 60) return `${Math.max(1, mins)} min ago`;
  const h = Math.round(mins / 60);
  return h < 24 ? `${h} h ago` : `${Math.round(h / 24)} days ago`;
}

export const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, "");
