import type { CatalogueSource } from "../types";

// Real public sources a production version would read. Nothing is fetched in this prototype.
export const CATALOGUE: CatalogueSource[] = [
  { name: "UN Digital Library (resolutions, voting records)", url: "https://digitallibrary.un.org", type: "UN record", reliability: "High", note: "Primary record", covers: "UN votes and co-sponsors" },
  { name: "UN Meetings Coverage and Press Releases", url: "https://press.un.org", type: "UN record", reliability: "High", note: "Official summaries of UN meetings", covers: "Statements in UN bodies" },
  { name: "Journal of the United Nations", url: "https://journal.un.org", type: "UN record", reliability: "High", note: "Daily meeting programme", covers: "Upcoming UN meetings and votes" },
  { name: "ReliefWeb (OCHA)", url: "https://reliefweb.int", type: "Research", reliability: "High", note: "Curated humanitarian reports", covers: "Crises, humanitarian access" },
  { name: "ACLED", url: "https://acleddata.com", type: "Research", reliability: "High", note: "Hand-coded event data with published method", covers: "Protests, strikes, political violence" },
  { name: "International Crisis Group CrisisWatch", url: "https://www.crisisgroup.org/crisiswatch", type: "Research", reliability: "High", note: "Monthly expert tracker", covers: "Deteriorations and improvements by country" },
  { name: "IFES ElectionGuide", url: "https://www.electionguide.org", type: "Research", reliability: "High", note: "Maintained election calendar", covers: "Election dates and results" },
  { name: "CIVICUS Monitor", url: "https://monitor.civicus.org", type: "Research", reliability: "Mixed", note: "Advocacy network; ratings involve judgement", covers: "Civic space, laws on NGOs" },
  { name: "EU Sanctions Map", url: "https://www.sanctionsmap.eu", type: "Official", reliability: "High", note: "Maintained for the EU Council", covers: "EU sanctions regimes" },
  { name: "OFAC Sanctions List Search (US Treasury)", url: "https://sanctionssearch.ofac.treas.gov", type: "Official", reliability: "High", note: "Official US list", covers: "US sanctions designations" },
  { name: "World Bank Open Data", url: "https://data.worldbank.org", type: "Research", reliability: "High", note: "Official statistics, published with lag", covers: "Economic context" },
  { name: "GDELT Project", url: "https://www.gdeltproject.org", type: "Research", reliability: "Mixed", note: "Machine-coded from world news; noisy", covers: "Multilingual news volume and tone" },
];
