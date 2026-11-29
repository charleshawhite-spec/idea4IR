import type { ClaimStatus, Level } from "../types";

const LEVEL: Record<Level, { cls: string; text: string }> = {
  priority: { cls: "p-high", text: "Priority" },
  watch: { cls: "p-med", text: "Watch" },
};
const STATUS: Record<ClaimStatus, { cls: string; text: string }> = {
  confirmed: { cls: "p-pos", text: "Confirmed by 2+ sources" },
  onrecord: { cls: "p-acc", text: "On the record" },
  single: { cls: "p-med", text: "Single source" },
  analysis: { cls: "p-unv", text: "Assistant's analysis" },
};

export const LevelPill = ({ level }: { level: Level }) => <span className={`pill ${LEVEL[level].cls}`}>{LEVEL[level].text}</span>;
export const StatusPill = ({ status }: { status: ClaimStatus }) => <span className={`pill ${STATUS[status].cls}`}>{STATUS[status].text}</span>;
export const SamplePill = () => <span className="pill p-sample">Sample</span>;

export function dateLabel(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export const KIND_LABEL = { country: "Government", ngo: "NGO", igo: "International organisation", mnc: "Company" } as const;
