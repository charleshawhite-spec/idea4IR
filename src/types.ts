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

export type Lean = "Left" | "Centre-left" | "Centre" | "Centre-right" | "Right" | "State-aligned" | "Not rated";
export type Ownership = "Public media" | "State-controlled" | "Private" | "Nonprofit" | "Cooperative" | "Intergovernmental" | "Unknown";

export interface Outlet {
  id: string;
  name: string;
  url: string;
  lean: Lean; // prototype estimate, not a verified rating
  ownership: Ownership;
  reliability: "High" | "Mixed" | "Low" | "Not rated";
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
  via?: "google"; // found through Google News search rather than the outlet's own feed
}

/** A story as the hourly run writes it: article ids, grouped by shared headline words. */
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
  outlets: number; // distinct outlets among the articles
  sources: Record<string, { name: string; site: string }>; // outlets found through Google News ("g:site")
  articles: Article[];
  stories: StoryRecord[];
}

/** Articles about one country that share enough headline words to be the same development. */
export interface Story {
  id: string;
  country: Country;
  topic: string | null;
  articles: Article[]; // newest first
  outlets: Outlet[]; // distinct outlets that reported it
}

export type SanctionsList = "ofac" | "un" | "eu" | "uk";

/** One record on a sanctions list that a matched name belongs to. */
export interface Listing {
  list: SanctionsList;
  ref: string; // the list's own id
  program: string;
  listed: string | null; // ISO date; OFAC does not publish one
}

/** public/news/sanctions.json, written hourly by scripts/fetch-sanctions.mjs. */
export interface SanctionsFile {
  fetchedAt: string;
  lists: Record<SanctionsList, { name: string; page: string; records: number }>;
  matches: {
    name: string;
    also: string[]; // other spellings of the same listed record found in the news
    type: "person" | "entity" | "vessel";
    confidence: "high" | "medium";
    lists: Listing[];
    articles: { id: string; title: string; url: string; outlet: string; published: string }[];
  }[];
  recent: (Listing & { name: string; type: "person" | "entity" | "vessel" })[];
}

/** The Business tab's company: where it is exposed. Kept in this browser only. */
export interface Company {
  name: string;
  operate: string[]; // ISO codes: offices, plants, staff
  source: string[]; // suppliers and inputs come from here
  sell: string[]; // customers are here
  goods: string[]; // words for what it moves or depends on: "oil", "wheat", "chips"
}

/** public/news/conflict.json, from the UCDP Candidate Events Dataset (scripts/fetch-conflict.mjs). */
export interface ConflictEvent {
  id: string;
  date: string;
  country: string; // ISO code
  type: "State-based" | "Non-state" | "One-sided";
  sides: string;
  place: string;
  lat: number;
  lon: number;
  deaths: number; // UCDP's best estimate
  civilians: number;
}
export interface ConflictFile {
  fetchedAt: string;
  versions: string[];
  from: string;
  to: string;
  byCountry: Record<string, { events: number; deaths: number; civilians: number }>;
  events: ConflictEvent[]; // the deadliest events of each country
}

/** public/news/refugees.json, from the UNHCR Refugee Data Finder (scripts/fetch-refugees.mjs). */
export interface Displaced {
  refugees: number;
  asylum_seekers: number;
  idps: number;
  oip: number; // others in need of international protection
  stateless: number;
}
export interface RefugeesFile {
  fetchedAt: string;
  year: number;
  origin: Record<string, Displaced>;
  asylum: Record<string, Displaced>;
}

/** public/news/disasters.json, from ReliefWeb (scripts/fetch-disasters.mjs). */
export interface DisastersFile {
  fetchedAt: string;
  disasters: { id: string; title: string; summary: string; url: string; published: string; countries: string[] }[];
}

/** public/news/elections.json and summits.json, from Wikidata. A date is exact only to its precision. */
export type Precision = "day" | "month" | "year";
export interface ElectionsFile {
  fetchedAt: string;
  elections: { id: string; name: string; date: string; precision: Precision; country: string; url: string }[];
}
export interface SummitsFile {
  fetchedAt: string;
  summits: { id: string; name: string; date: string; end: string | null; precision: Precision; country: string | null; url: string }[];
}

/** public/news/treaties.json, from the UN Treaty Collection's depositary notifications (scripts/fetch-treaties.mjs). */
export interface TreatiesFile {
  fetchedAt: string;
  notifications: { id: string; date: string; participant: string; country: string | null; action: string; ref: string; treaty: string; url: string }[];
}

/** public/news/statements.json, foreign ministry statements kept over time (scripts/fetch-statements.mjs). */
export interface Statement {
  id: string;
  ministry: string; // ISO code of the ministry's country
  title: string;
  summary: string;
  url: string;
  published: string;
  countries: string[]; // other countries the statement names
}
export interface StatementsFile {
  fetchedAt: string;
  failed: string[]; // ministries that could not be read in the last run
  ministries: Record<string, { name: string; source: string }>;
  statements: Statement[];
}

/** public/news/frontline.json, from DeepStateMap via cyterat/deepstate-map-data (scripts/fetch-frontline.mjs). */
export interface FrontlineFile {
  fetchedAt: string;
  ukraine: { date: string; area: GeoJSON.MultiPolygon };
}

/** public/news/defence.json: SIPRI military spending and arms trade via the World Bank (scripts/fetch-defence.mjs). */
export interface DefenceFigure {
  value: number;
  year: number;
}
export interface DefenceFile {
  fetchedAt: string;
  byCountry: Record<string, { spending?: DefenceFigure; share?: DefenceFigure; exports?: DefenceFigure; imports?: DefenceFigure }>;
}

/** public/news/risk.json: a simple risk score per country and its daily history (scripts/fetch-risk.mjs). */
export interface RiskScore {
  score: number;
  conflict: number;
  headlines: number;
  election: number;
  sanctions: number;
  deaths: number;
  alarms: number; // alarming headlines in the last three days
  names: number; // sanctioned names in news about the country
  electionInDays: number | null;
}
export interface RiskFile {
  fetchedAt: string;
  date: string;
  conflictFrom: string;
  conflictTo: string;
  scores: Record<string, RiskScore>;
  history: Record<string, Record<string, number>>; // date -> country -> score (zero scores left out)
}

/** public/news/regions.json: the day's summary per region (scripts/regional-brief.mjs). */
export interface RegionsFile {
  date: string;
  generatedAt: string;
  regions: { name: string; summary: string; stories: { title: string; url: string; country: string; outlets: number }[] }[];
}

/** public/news/fires.json, from NASA FIRMS (scripts/fetch-fires.mjs). */
export interface FiresFile {
  fetchedAt: string;
  fires: { lat: number; lon: number; at: string; frp: number }[]; // frp: fire radiative power, megawatts
}

/** public/news/outages.json, from IODA (scripts/fetch-outages.mjs). */
export interface OutagesFile {
  fetchedAt: string;
  outages: { country: string; score: number; events: number }[];
}

/** flights.json on the live branch, from adsb.fi (scripts/fetch-flights.mjs). */
export interface FlightsFile {
  fetchedAt: string;
  flights: { hex: string; callsign: string; type: string; reg: string; lat: number; lon: number; alt: number | null; track: number | null }[];
}

/** public/news/aviation.json, from EASA and gpsjam.org (scripts/fetch-aviation.mjs). */
export interface AviationFile {
  fetchedAt: string;
  warnings: { kind: "czib" | "note"; title: string; number: string; issued: string | null; revised: string | null; until: string | null; airspace: string; advice: string; avoid: boolean; url: string }[];
  gps: { date: string; hexes: { level: "high" | "medium"; share: number; aircraft: number; country: string; ring: [number, number][] }[] };
}
