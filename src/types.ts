export type Region = "Africa" | "Americas" | "Asia" | "Europe" | "Oceania";

export interface Country {
  code: string; // ISO 3166-1 alpha-2
  name: string;
  region: Region;
  subregion: string;
  observer?: true; // UN observer state
}

export type ActorKind = "country" | "ngo" | "igo" | "mnc";

export interface Profile {
  kind: ActorKind;
  name: string; // e.g. "Netherlands", "Oxfam", "African Union", "Acme Shipping"
  sector: string; // NGO/MNC sector, IGO type, or "Foreign ministry"
  homeCode: string | null; // home country for governments and companies
  watch: string[]; // ISO codes of countries to monitor
}

export type Priority = "high" | "normal" | "low";
export type SourceType = "Official" | "UN record" | "Press" | "Research" | "Interest group";

export interface UserSource {
  name: string;
  url: string;
  type: SourceType;
}

export interface FocusArea {
  id: string;
  name: string;
  need: string; // the user's own words
  keywords: string[];
  countries: string[]; // empty = all watched countries
  priority: Priority;
  on: boolean;
  sources: UserSource[];
}

export type FocusDraft = Omit<FocusArea, "id" | "on" | "sources">;

export type Lean = "Left" | "Centre-left" | "Centre" | "Centre-right" | "Right" | "State-aligned";
export type Ownership = "Public media" | "State-controlled" | "Private" | "Nonprofit" | "Cooperative";

export interface Outlet {
  id: string;
  name: string;
  url: string;
  lean: Lean; // prototype estimate, not a verified rating
  ownership: Ownership;
  reliability: "High" | "Mixed" | "Low";
  covers: "global" | Region | string[]; // string[] = ISO codes of home countries
  note: string;
}

export interface CatalogueSource {
  name: string;
  url: string;
  type: SourceType;
  reliability: "High" | "Mixed";
  note: string;
  covers: string;
}

export type ClaimStatus = "confirmed" | "onrecord" | "single" | "analysis";
export type Level = "priority" | "watch";

export interface Claim {
  text: string;
  status: ClaimStatus;
  refs: number[]; // 1-based indexes into Alert.evidence
  note?: string;
}

export interface Evidence {
  source: string; // kind of source, e.g. "Foreign ministry press briefing"
  daysAgo: number;
  text: string;
}

export interface Alert {
  id: string;
  topic: string;
  tags: string[]; // related terms, used only for matching focus areas
  country: Country;
  level: Level;
  title: string;
  summary: string;
  before: string;
  now: string;
  claims: Claim[];
  evidence: Evidence[];
  confidence: 1 | 2 | 3;
  confidenceNote: string;
  impact: string;
  steps: string[];
}

/** A real headline written by scripts/fetch-news.mjs from the GDELT API. */
export interface NewsItem {
  title: string;
  url: string;
  domain: string;
  image: string | null; // the outlet's own preview image
  seen: string; // GDELT time, e.g. "20261129T101500Z"
  sourceCountry: string;
}

export interface NewsMeta {
  fetchedAt: string;
  source: string;
  total: number;
}
