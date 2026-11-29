import type { Outlet } from "../types";

// Real news outlets. Ownership is public information. LEAN IS A PROTOTYPE ESTIMATE made for this
// project to show the feature: it is not a verified rating and does not come from any rating service.
// A production version should license ratings from a published methodology or build its own.

const c = (s: string) => s.split(" ");

export const OUTLETS: Outlet[] = [
  // Global
  { id: "reuters", name: "Reuters", url: "https://www.reuters.com", lean: "Centre", ownership: "Private", reliability: "High", covers: "global", note: "International wire service" },
  { id: "ap", name: "Associated Press", url: "https://apnews.com", lean: "Centre", ownership: "Cooperative", reliability: "High", covers: "global", note: "International wire service" },
  { id: "afp", name: "Agence France-Presse", url: "https://www.afp.com", lean: "Centre", ownership: "Public media", reliability: "High", covers: "global", note: "French news agency with independent public status" },
  { id: "bbc", name: "BBC News", url: "https://www.bbc.com/news", lean: "Centre", ownership: "Public media", reliability: "High", covers: "global", note: "UK public broadcaster, many language services" },
  { id: "dw", name: "Deutsche Welle", url: "https://www.dw.com", lean: "Centre", ownership: "Public media", reliability: "High", covers: "global", note: "German international broadcaster" },
  { id: "france24", name: "France 24", url: "https://www.france24.com/en/", lean: "Centre", ownership: "Public media", reliability: "High", covers: "global", note: "French international broadcaster" },
  { id: "unnews", name: "UN News", url: "https://news.un.org/en/", lean: "Centre", ownership: "Intergovernmental", reliability: "High", covers: "global", note: "The UN's own news service; reports the UN's view" },
  { id: "aljazeera", name: "Al Jazeera English", url: "https://www.aljazeera.com", lean: "Centre-left", ownership: "State-controlled", reliability: "Mixed", covers: "global", note: "Funded by the government of Qatar" },
  { id: "economist", name: "The Economist", url: "https://www.economist.com", lean: "Centre", ownership: "Private", reliability: "High", covers: "global", note: "Weekly analysis" },
  { id: "ft", name: "Financial Times", url: "https://www.ft.com", lean: "Centre", ownership: "Private", reliability: "High", covers: "global", note: "Business and economics" },
  { id: "guardian", name: "The Guardian", url: "https://www.theguardian.com", lean: "Centre-left", ownership: "Private", reliability: "High", covers: "global", note: "Owned by the Scott Trust" },
  { id: "wsj", name: "The Wall Street Journal", url: "https://www.wsj.com", lean: "Centre-right", ownership: "Private", reliability: "High", covers: "global", note: "Business news; opinion pages lean right" },
  { id: "fp", name: "Foreign Policy", url: "https://foreignpolicy.com", lean: "Centre", ownership: "Private", reliability: "High", covers: "global", note: "International affairs magazine" },
  { id: "cgtn", name: "CGTN", url: "https://www.cgtn.com", lean: "State-aligned", ownership: "State-controlled", reliability: "Mixed", covers: "global", note: "Chinese state broadcaster; useful for the official line" },
  { id: "rt", name: "RT", url: "https://www.rt.com", lean: "State-aligned", ownership: "State-controlled", reliability: "Low", covers: "global", note: "Russian state broadcaster; useful only for the official line" },
  // Africa
  { id: "allafrica", name: "AllAfrica", url: "https://allafrica.com", lean: "Centre", ownership: "Private", reliability: "Mixed", covers: "Africa", note: "Aggregates African outlets; quality varies by source" },
  { id: "jeuneafrique", name: "Jeune Afrique", url: "https://www.jeuneafrique.com", lean: "Centre", ownership: "Private", reliability: "High", covers: "Africa", note: "French-language, strong on francophone Africa" },
  { id: "eastafrican", name: "The EastAfrican", url: "https://www.theeastafrican.co.ke", lean: "Centre", ownership: "Private", reliability: "High", covers: c("KE UG TZ RW BI SS ET SO DJ ER"), note: "Regional weekly, Nation Media Group" },
  { id: "premiumtimes", name: "Premium Times", url: "https://www.premiumtimesng.com", lean: "Centre", ownership: "Private", reliability: "High", covers: c("NG"), note: "Investigative Nigerian daily" },
  { id: "maverick", name: "Daily Maverick", url: "https://www.dailymaverick.co.za", lean: "Centre-left", ownership: "Private", reliability: "High", covers: c("ZA"), note: "South African news and investigations" },
  // Americas
  { id: "aq", name: "Americas Quarterly", url: "https://www.americasquarterly.org", lean: "Centre", ownership: "Nonprofit", reliability: "High", covers: "Americas", note: "Policy analysis on Latin America" },
  { id: "insightcrime", name: "InSight Crime", url: "https://insightcrime.org", lean: "Centre", ownership: "Nonprofit", reliability: "High", covers: "Americas", note: "Organised crime and security" },
  { id: "folha", name: "Folha de S.Paulo", url: "https://www.folha.uol.com.br", lean: "Centre", ownership: "Private", reliability: "High", covers: c("BR"), note: "Brazilian national daily" },
  { id: "clarin", name: "Clarín", url: "https://www.clarin.com", lean: "Centre-right", ownership: "Private", reliability: "Mixed", covers: c("AR"), note: "Argentine national daily" },
  { id: "globe", name: "The Globe and Mail", url: "https://www.theglobeandmail.com", lean: "Centre", ownership: "Private", reliability: "High", covers: c("CA"), note: "Canadian national daily" },
  { id: "gleaner", name: "The Gleaner", url: "https://jamaica-gleaner.com", lean: "Centre", ownership: "Private", reliability: "High", covers: c("JM"), note: "Jamaican daily, regional Caribbean coverage" },
  // Asia
  { id: "nikkei", name: "Nikkei Asia", url: "https://asia.nikkei.com", lean: "Centre", ownership: "Private", reliability: "High", covers: "Asia", note: "Business and politics across Asia" },
  { id: "scmp", name: "South China Morning Post", url: "https://www.scmp.com", lean: "Centre", ownership: "Private", reliability: "Mixed", covers: "Asia", note: "Hong Kong daily owned by Alibaba" },
  { id: "almonitor", name: "Al-Monitor", url: "https://www.al-monitor.com", lean: "Centre", ownership: "Private", reliability: "High", covers: "Asia", note: "Middle East politics" },
  { id: "hindu", name: "The Hindu", url: "https://www.thehindu.com", lean: "Centre-left", ownership: "Private", reliability: "High", covers: c("IN"), note: "Indian national daily" },
  { id: "dawn", name: "Dawn", url: "https://www.dawn.com", lean: "Centre", ownership: "Private", reliability: "High", covers: c("PK"), note: "Pakistani English-language daily" },
  { id: "straits", name: "The Straits Times", url: "https://www.straitstimes.com", lean: "Centre", ownership: "Private", reliability: "High", covers: c("SG MY ID"), note: "Singapore daily, strong on South-east Asia" },
  { id: "kyodo", name: "Kyodo News", url: "https://english.kyodonews.net", lean: "Centre", ownership: "Cooperative", reliability: "High", covers: c("JP"), note: "Japanese news agency" },
  { id: "yonhap", name: "Yonhap", url: "https://en.yna.co.kr", lean: "Centre", ownership: "Public media", reliability: "High", covers: c("KR KP"), note: "South Korean news agency" },
  { id: "diplomat", name: "The Diplomat", url: "https://thediplomat.com", lean: "Centre", ownership: "Private", reliability: "High", covers: "Asia", note: "Asia-Pacific politics and security magazine" },
  { id: "rappler", name: "Rappler", url: "https://www.rappler.com", lean: "Centre-left", ownership: "Private", reliability: "High", covers: c("PH"), note: "Philippine digital outlet" },
  { id: "haaretz", name: "Haaretz", url: "https://www.haaretz.com", lean: "Left", ownership: "Private", reliability: "High", covers: c("IL PS"), note: "Israeli daily" },
  { id: "arabnews", name: "Arab News", url: "https://www.arabnews.com", lean: "State-aligned", ownership: "Private", reliability: "Mixed", covers: c("SA"), note: "Saudi-owned; close to the official line" },
  { id: "thenational", name: "The National", url: "https://www.thenationalnews.com", lean: "State-aligned", ownership: "State-controlled", reliability: "Mixed", covers: c("AE"), note: "UAE-owned daily" },
  // Europe
  { id: "politico", name: "Politico Europe", url: "https://www.politico.eu", lean: "Centre", ownership: "Private", reliability: "High", covers: "Europe", note: "EU politics" },
  { id: "euractiv", name: "Euractiv", url: "https://www.euractiv.com", lean: "Centre", ownership: "Private", reliability: "High", covers: "Europe", note: "EU policy" },
  { id: "birn", name: "Balkan Insight", url: "https://balkaninsight.com", lean: "Centre", ownership: "Nonprofit", reliability: "High", covers: c("AL BA HR ME MK RS SI BG RO MD"), note: "Balkan Investigative Reporting Network" },
  { id: "lemonde", name: "Le Monde", url: "https://www.lemonde.fr", lean: "Centre-left", ownership: "Private", reliability: "High", covers: c("FR"), note: "French national daily" },
  { id: "spiegel", name: "Der Spiegel", url: "https://www.spiegel.de", lean: "Centre-left", ownership: "Private", reliability: "High", covers: c("DE AT"), note: "German weekly" },
  { id: "faz", name: "Frankfurter Allgemeine", url: "https://www.faz.net", lean: "Centre-right", ownership: "Private", reliability: "High", covers: c("DE"), note: "German national daily" },
  { id: "elpais", name: "El País", url: "https://elpais.com", lean: "Centre-left", ownership: "Private", reliability: "High", covers: c("ES"), note: "Spanish daily, also covers Latin America" },
  { id: "nos", name: "NOS", url: "https://nos.nl", lean: "Centre", ownership: "Public media", reliability: "High", covers: c("NL BE"), note: "Dutch public broadcaster" },
  { id: "kyivindependent", name: "The Kyiv Independent", url: "https://kyivindependent.com", lean: "Centre", ownership: "Private", reliability: "High", covers: c("UA"), note: "Ukrainian English-language outlet" },
  { id: "meduza", name: "Meduza", url: "https://meduza.io/en", lean: "Centre-left", ownership: "Private", reliability: "High", covers: c("RU BY"), note: "Independent Russian outlet working from abroad" },
  // Oceania
  { id: "abc", name: "ABC News (Australia)", url: "https://www.abc.net.au/news", lean: "Centre", ownership: "Public media", reliability: "High", covers: "Oceania", note: "Australian public broadcaster" },
  { id: "rnzpacific", name: "RNZ Pacific", url: "https://www.rnz.co.nz/international/pacific-news", lean: "Centre", ownership: "Public media", reliability: "High", covers: "Oceania", note: "New Zealand public radio, Pacific desk" },
  // Added for wider regional and political spread
  { id: "telegraph", name: "The Telegraph", url: "https://www.telegraph.co.uk", lean: "Centre-right", ownership: "Private", reliability: "High", covers: c("GB"), note: "British daily" },
  { id: "foxnews", name: "Fox News", url: "https://www.foxnews.com", lean: "Right", ownership: "Private", reliability: "Mixed", covers: c("US"), note: "US cable news network" },
  { id: "independent", name: "The Independent", url: "https://www.independent.co.uk", lean: "Centre-left", ownership: "Private", reliability: "High", covers: c("GB"), note: "British online daily" },
  { id: "npr", name: "NPR", url: "https://www.npr.org", lean: "Centre-left", ownership: "Public media", reliability: "High", covers: c("US"), note: "US public radio" },
  { id: "cbc", name: "CBC News", url: "https://www.cbc.ca/news", lean: "Centre-left", ownership: "Public media", reliability: "High", covers: c("CA"), note: "Canadian public broadcaster" },
  { id: "euronews", name: "Euronews", url: "https://www.euronews.com", lean: "Centre", ownership: "Private", reliability: "High", covers: "Europe", note: "Pan-European broadcaster" },
  { id: "timesofisrael", name: "The Times of Israel", url: "https://www.timesofisrael.com", lean: "Centre", ownership: "Private", reliability: "High", covers: c("IL PS"), note: "Israeli online daily" },
  { id: "jpost", name: "The Jerusalem Post", url: "https://www.jpost.com", lean: "Centre-right", ownership: "Private", reliability: "Mixed", covers: c("IL"), note: "Israeli daily" },
  { id: "mee", name: "Middle East Eye", url: "https://www.middleeasteye.net", lean: "Centre-left", ownership: "Private", reliability: "Mixed", covers: c("EG IL PS LB SY JO IQ SA YE IR TR QA AE"), note: "London-based Middle East news site" },
  { id: "anadolu", name: "Anadolu Agency", url: "https://www.aa.com.tr/en", lean: "State-aligned", ownership: "State-controlled", reliability: "Mixed", covers: c("TR"), note: "Turkish state news agency" },
  { id: "tass", name: "TASS", url: "https://tass.com", lean: "State-aligned", ownership: "State-controlled", reliability: "Low", covers: c("RU"), note: "Russian state news agency; useful for the Kremlin's position" },
  { id: "globaltimes", name: "Global Times", url: "https://www.globaltimes.cn", lean: "State-aligned", ownership: "State-controlled", reliability: "Low", covers: c("CN"), note: "Chinese state-run tabloid; useful for Beijing's position" },
  { id: "toi", name: "The Times of India", url: "https://timesofindia.indiatimes.com", lean: "Centre-right", ownership: "Private", reliability: "Mixed", covers: c("IN"), note: "Indian national daily" },
  { id: "japantimes", name: "The Japan Times", url: "https://www.japantimes.co.jp", lean: "Centre", ownership: "Private", reliability: "High", covers: c("JP"), note: "Japanese English-language daily" },
  { id: "bangkokpost", name: "Bangkok Post", url: "https://www.bangkokpost.com", lean: "Centre", ownership: "Private", reliability: "High", covers: c("TH"), note: "Thai English-language daily" },
  { id: "africanews", name: "Africanews", url: "https://www.africanews.com", lean: "Centre", ownership: "Private", reliability: "High", covers: "Africa", note: "Pan-African broadcaster" },
  { id: "mg", name: "Mail & Guardian", url: "https://mg.co.za", lean: "Centre-left", ownership: "Private", reliability: "High", covers: c("ZA"), note: "South African weekly" },
  { id: "mercopress", name: "MercoPress", url: "https://en.mercopress.com", lean: "Centre", ownership: "Private", reliability: "Mixed", covers: "Americas", note: "South Atlantic and Mercosur news agency" },
  { id: "eurasianet", name: "Eurasianet", url: "https://eurasianet.org", lean: "Centre", ownership: "Nonprofit", reliability: "High", covers: c("KZ KG TJ TM UZ AZ AM GE"), note: "Central Asia and the Caucasus" },
  { id: "nationalreview", name: "National Review", url: "https://www.nationalreview.com", lean: "Right", ownership: "Private", reliability: "Mixed", covers: c("US"), note: "US conservative magazine" },
  { id: "thenation", name: "The Nation", url: "https://www.thenation.com", lean: "Left", ownership: "Private", reliability: "Mixed", covers: c("US"), note: "US progressive magazine" },
];

export const LEANS = ["Left", "Centre-left", "Centre", "Centre-right", "Right", "State-aligned"] as const;
