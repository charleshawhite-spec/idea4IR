export type Region = "Africa" | "Americas" | "Asia" | "Europe" | "Oceania";

export interface Country {
  code: string; // ISO 3166-1 alpha-2
  name: string;
  region: Region;
  subregion: string;
  observer?: true; // UN observer state
}

export type ActorKind = "country" | "ngo" | "igo" | "mnc" | "observer";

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
export type Ownership = "Public media" | "State-controlled" | "Private" | "Nonprofit" | "Cooperative" | "Intergovernmental";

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

/** A real article, written by scripts/fetch-news.mjs from an outlet's RSS feed. */
export interface Article {
  id: string;
  title: string;
  summary: string;
  url: string;
  outlet: string; // id in data/outlets.ts
  image: string | null; // the outlet's own image for this article
  published: string; // ISO date
  countries: string[]; // ISO codes named in the title or summary
}

/** A story as the daily run writes it: article ids, grouped by shared headline words. */
export interface StoryRecord {
  id: string;
  country: string; // ISO code
  topic: string | null;
  articles: string[]; // article ids, newest first
}

/** public/news/articles.json */
export interface NewsFile {
  fetchedAt: string;
  feeds: number;
  articles: Article[];
  stories: StoryRecord[];
}

/** An AI note on one story, written only from its linked articles. */
export interface AiNote {
  summary: string;
  implications: Record<"country" | "ngo" | "igo" | "mnc", string>;
}

/** public/news/summaries.json, keyed by the story's lead article id. */
export interface SummariesFile {
  model: string;
  generatedAt: string;
  items: Record<string, AiNote>;
}

export type News = NewsFile & { summaries: SummariesFile };

/** Articles about one country that share enough headline words to be the same development. */
export interface Story {
  id: string;
  country: Country;
  topic: string | null;
  articles: Article[]; // newest first
  outlets: Outlet[]; // distinct outlets that reported it
  ai: AiNote | null; // only the most-reported stories get one
}
