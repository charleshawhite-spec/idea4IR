import type { ActorKind, Profile } from "../types";
import { COUNTRIES } from "./countries";

export const ACTOR_KINDS: { kind: ActorKind; label: string; blurb: string }[] = [
  { kind: "country", label: "A government", blurb: "Foreign ministry, embassy network or another state body." },
  { kind: "ngo", label: "An NGO", blurb: "A non-governmental organisation working across borders." },
  { kind: "igo", label: "An international organisation", blurb: "An intergovernmental body such as the AU, ASEAN or a UN agency." },
  { kind: "mnc", label: "A multinational company", blurb: "A company with operations, staff or supply chains abroad." },
  { kind: "observer", label: "No one in particular, just observing", blurb: "No country or organisation. Follow the news for every country." },
];

/** The profile for observer mode: no organisation, every country watched. */
export const OBSERVER: Profile = { kind: "observer", name: "Observer", sector: "Observer", homeCode: null, watch: COUNTRIES.map((c) => c.code) };

export const NGO_SECTORS = ["Humanitarian aid", "Human rights", "Development", "Health", "Environment and climate", "Peacebuilding"];
export const MNC_SECTORS = ["Energy", "Mining and metals", "Technology", "Finance", "Shipping and logistics", "Agriculture and food", "Pharmaceuticals", "Manufacturing"];

const region = (r: string) => COUNTRIES.filter((c) => c.region === r).map((c) => c.code);
const codes = (s: string) => s.split(" ");

// Real intergovernmental organisations. `startWatch` is only a suggested starting watchlist, not a membership list.
export const IGOS: { name: string; startWatch: string[] }[] = [
  { name: "African Union", startWatch: region("Africa") },
  { name: "ASEAN", startWatch: codes("BN KH ID LA MY MM PH SG TH TL VN") },
  { name: "CARICOM", startWatch: codes("AG BS BB BZ DM GD GY HT JM KN LC VC SR TT") },
  { name: "ECOWAS", startWatch: codes("BJ CV CI GM GH GN GW LR NG SN SL TG") },
  { name: "European Union", startWatch: codes("AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE") },
  { name: "Gulf Cooperation Council", startWatch: codes("BH KW OM QA SA AE") },
  { name: "League of Arab States", startWatch: codes("DZ BH KM DJ EG IQ JO KW LB LY MR MA OM PS QA SA SO SD SY TN AE YE") },
  { name: "NATO", startWatch: codes("AL BE BG CA HR CZ DK EE FI FR DE GR HU IS IT LV LT LU ME NL MK NO PL PT RO SK SI ES SE TR GB US") },
  { name: "Organization of American States", startWatch: region("Americas") },
  { name: "Pacific Islands Forum", startWatch: region("Oceania") },
  { name: "SADC", startWatch: codes("AO BW KM CD SZ LS MG MW MU MZ NA SC ZA TZ ZM ZW") },
  { name: "A UN agency or programme", startWatch: [] },
];
