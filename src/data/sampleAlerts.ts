import type { ActorKind, Alert, Country } from "../types";

// SAMPLE SCENARIOS. Every event below is invented to show what an alert looks like.
// They are applied to the user's real watchlist countries, so the UI labels each one as a sample.
// Text is paraphrase only: no quotes are attributed to any real government or organisation.

type Template = Omit<Alert, "id" | "country" | "title" | "summary" | "impact"> & {
  title: (c: string) => string;
  summary: (c: string) => string;
  impact: Record<ActorKind, (c: string) => string>;
};

const TEMPLATES: Template[] = [
  {
    topic: "UN position", level: "priority",
    tags: ["united nations", "general assembly", "diplomacy", "foreign policy", "multilateral"],
    title: (c) => `${c} signals it may abstain on a UN draft resolution it co-sponsored`,
    summary: (c) => `${c}'s foreign ministry says its position on a General Assembly draft resolution is under review, a month after co-sponsoring it. The vote is due in December.`,
    before: "Listed as a co-sponsor of the draft resolution.",
    now: "Position under review; an abstention is not ruled out.",
    claims: [
      { text: "It co-sponsored the draft resolution last month.", status: "onrecord", refs: [2] },
      { text: "Its position is now under review and it may abstain.", status: "confirmed", refs: [1, 3] },
      { text: "The change is linked to a bilateral trade deal.", status: "single", refs: [4], note: "Rests on unnamed officials in one outlet." },
      { text: "Neighbours that often vote with it may follow.", status: "analysis", refs: [2], note: "Based on past voting alignment." },
    ],
    evidence: [
      { source: "Foreign ministry press briefing", daysAgo: 2, text: "Ministry spokesperson says the position on the draft resolution is under review." },
      { source: "UN co-sponsor list", daysAgo: 1, text: "Revised co-sponsor list no longer includes the country." },
      { source: "International wire service", daysAgo: 1, text: "Report on the possible abstention, citing the ministry briefing." },
      { source: "National daily newspaper", daysAgo: 1, text: "Unnamed officials link the review to a new trade agreement." },
    ],
    confidence: 3, confidenceNote: "Two independent records confirm the shift. The motive is the weakest part.",
    impact: {
      country: (c) => `If you count on ${c}'s vote, an abstention narrows your margin.`,
      ngo: () => "Your advocacy on this resolution may need an updated target list.",
      igo: () => "Shifting member positions affect the consensus you are building.",
      mnc: (c) => `Low direct impact. A possible sign of ${c} realigning its trade partners.`,
    },
    steps: ["Ask the relevant desk or office for a read-out before the vote.", "Prepare wording that addresses the likely concern.", "Re-check the voting intentions of close neighbours."],
  },
  {
    topic: "Civic space", level: "priority",
    tags: ["human rights", "law", "parliament", "democracy", "freedom", "funding"],
    title: (c) => `Draft law on foreign-funded organisations tabled in ${c}`,
    summary: (c) => `A draft law in ${c} would require NGOs and other civil society groups receiving foreign funding to register as foreign-funded and report quarterly. A first reading is scheduled.`,
    before: "No specific registration rules for foreign funding.",
    now: "Draft law tabled; first reading scheduled.",
    claims: [
      { text: "The draft law has been tabled in parliament.", status: "confirmed", refs: [1, 2] },
      { text: "A first reading is scheduled this month.", status: "single", refs: [2], note: "Date comes from one outlet." },
      { text: "Organisations with any foreign funding would be covered.", status: "onrecord", refs: [1] },
    ],
    evidence: [
      { source: "Parliament bill register", daysAgo: 3, text: "Bill text lists a registration duty for organisations with foreign funding." },
      { source: "National daily newspaper", daysAgo: 2, text: "Report gives the planned date of the first reading." },
    ],
    confidence: 2, confidenceNote: "The bill is on the record. The timing is less certain.",
    impact: {
      country: () => "Grants you fund to civil society groups here could fall under the law.",
      ngo: (c) => `Your registration and reporting in ${c} may change; partners could lose funding.`,
      igo: () => "Implementing partners in this country may face new reporting duties.",
      mnc: () => "Low direct impact, but corporate foundations funding local groups could be covered.",
    },
    steps: ["List programmes and partners the law would cover.", "Coordinate with other funders before the first reading.", "Ask partners to review contingency plans."],
  },
  {
    topic: "Trade and energy", level: "watch",
    tags: ["customs", "border", "import", "shipping", "oil", "gas", "fuel", "economy", "investment", "port"],
    title: (c) => `${c} reviews transit fees and tariffs on energy shipments`,
    summary: (c) => `${c}'s transport ministry says transit fees and tariffs on foreign energy shipments will be re-evaluated, after earlier promising stable rates. A new trade tariff could start in January.`,
    before: "Rates promised to stay stable through next year.",
    now: "Fees and tariffs to be re-evaluated.",
    claims: [
      { text: "Transit fees on energy shipments will be re-evaluated.", status: "onrecord", refs: [1] },
      { text: "A new tariff could start in January.", status: "single", refs: [2] },
    ],
    evidence: [
      { source: "Transport ministry notice", daysAgo: 1, text: "Notice announcing a review of transit fees for foreign energy shipments." },
      { source: "Business newspaper", daysAgo: 1, text: "Report on a possible January start date." },
    ],
    confidence: 2, confidenceNote: "One official source. Waiting for a second.",
    impact: {
      country: () => "Higher costs for energy imports routed through this country.",
      ngo: () => "Low direct impact; could raise fuel costs for field operations.",
      igo: () => "Relevant to regional trade agreements you oversee.",
      mnc: (c) => `Shipping and energy costs through ${c} may rise from January.`,
    },
    steps: ["Keep on watch. Re-check for a second source."],
  },
  {
    topic: "Elections", level: "watch",
    tags: ["democracy", "opposition", "government", "politics", "election date"],
    title: (c) => `${c}'s election authority publishes a revised election timetable`,
    summary: (c) => `${c}'s election commission has published a revised timetable that moves the polling date by six weeks, citing logistics.`,
    before: "Polling date set for early next year.",
    now: "Polling moved back six weeks.",
    claims: [
      { text: "The polling date has moved by six weeks.", status: "onrecord", refs: [1] },
      { text: "The opposition calls the change political.", status: "single", refs: [2] },
      { text: "The delay lengthens a period of policy uncertainty.", status: "analysis", refs: [1] },
    ],
    evidence: [
      { source: "Election commission notice", daysAgo: 4, text: "Revised election timetable with the new polling date." },
      { source: "Opposition party statement", daysAgo: 3, text: "Statement criticising the timing of the change." },
    ],
    confidence: 3, confidenceNote: "The new date is official. Reactions are partisan.",
    impact: {
      country: () => "Plan high-level visits and agreements around the new date.",
      ngo: () => "Programmes tied to the election calendar need new dates.",
      igo: () => "Any observation mission plans need to shift.",
      mnc: () => "Investment decisions waiting on the election face a longer pause in policy.",
    },
    steps: ["Update the calendar of visits and deadlines.", "Watch for unrest around the change."],
  },
  {
    topic: "Unrest", level: "priority",
    tags: ["security", "safety", "citizens", "airport", "logistics", "supply chain", "travel advice", "unrest"],
    title: (c) => `Nationwide transport strike announced in ${c}`,
    summary: (c) => `Unions in ${c} have announced a three-day transport strike next week, including ports and airports, with protests planned in the capital.`,
    before: "Wage talks ongoing.",
    now: "Three-day strike and protests announced.",
    claims: [
      { text: "A three-day strike has been announced.", status: "confirmed", refs: [1, 2] },
      { text: "Ports and airports will be affected.", status: "onrecord", refs: [1] },
      { text: "Travel disruption is likely for at least four days.", status: "analysis", refs: [1, 2] },
    ],
    evidence: [
      { source: "Union confederation statement", daysAgo: 1, text: "Strike call listing transport, ports and airports." },
      { source: "Public broadcaster", daysAgo: 1, text: "Report on the strike and planned protest route." },
    ],
    confidence: 3, confidenceNote: "Announced on the record and widely reported.",
    impact: {
      country: () => "Your nationals may face travel disruption; consider travel advice.",
      ngo: () => "Staff movement and supply deliveries may stop for several days.",
      igo: () => "Meetings and missions planned next week may need to move.",
      mnc: () => "Expect port and logistics disruption; check stock and staff travel.",
    },
    steps: ["Check staff and citizens' travel next week.", "Prepare a short travel notice."],
  },
  {
    topic: "Humanitarian access", level: "watch",
    tags: ["humanitarian", "refugees", "migration", "staff", "border", "aid workers"],
    title: (c) => `${c} tightens permits for international aid staff`,
    summary: (c) => `New rules in ${c} require international aid staff to hold a work permit before arrival, replacing the visa on arrival. Processing is expected to take four to six weeks.`,
    before: "Visa on arrival for aid staff.",
    now: "Work permit required before arrival.",
    claims: [
      { text: "Aid staff now need a work permit before arrival.", status: "onrecord", refs: [1] },
      { text: "Processing takes four to six weeks.", status: "single", refs: [2] },
    ],
    evidence: [
      { source: "Interior ministry decree", daysAgo: 5, text: "Decree on work permits for staff of international organisations." },
      { source: "Humanitarian coordination update", daysAgo: 3, text: "Update estimating permit processing times." },
    ],
    confidence: 2, confidenceNote: "The rule is official; processing times are an estimate.",
    impact: {
      country: () => "Aid programmes you fund here may face staffing delays.",
      ngo: () => "Plan staff rotations six weeks earlier.",
      igo: () => "Your agencies' surge deployments may be delayed.",
      mnc: () => "Low direct impact.",
    },
    steps: ["Check who needs to travel in the next two months.", "Raise access concerns through the coordination forum."],
  },
  {
    topic: "Regulation", level: "watch",
    tags: ["technology", "digital", "privacy", "investment", "business", "compliance", "licence"],
    title: (c) => `${c} drafts data localisation rules for foreign companies`,
    summary: (c) => `${c} has published draft regulation requiring foreign companies to store customer data inside the country and to hold a new operating licence. Consultation is open for 30 days.`,
    before: "No data localisation requirement.",
    now: "Draft regulation out for consultation.",
    claims: [
      { text: "Draft rules require local data storage and a new licence.", status: "onrecord", refs: [1] },
      { text: "Consultation is open for 30 days.", status: "onrecord", refs: [1] },
      { text: "Foreign companies will lobby to soften the rules.", status: "analysis", refs: [2] },
    ],
    evidence: [
      { source: "Digital ministry consultation page", daysAgo: 2, text: "Draft regulation and consultation deadline." },
      { source: "Business association statement", daysAgo: 1, text: "Association says it will respond to the consultation." },
    ],
    confidence: 3, confidenceNote: "Official draft. The final version may change.",
    impact: {
      country: () => "Relevant to trade talks and your companies operating there.",
      ngo: () => "Beneficiary data you hold may need to be stored locally.",
      igo: () => "Data you process for programmes here may be covered.",
      mnc: (c) => `You may need local data storage and a new licence in ${c}.`,
    },
    steps: ["Ask legal to assess the draft.", "Decide whether to respond to the consultation."],
  },
  {
    topic: "Export controls", level: "watch",
    tags: ["sanctions", "export", "technology", "customs", "defence", "compliance"],
    title: (c) => `${c} updates its export-control list for dual-use goods`,
    summary: (c) => `${c} has added new categories of dual-use goods to its export-control list, requiring a licence for exports to several destinations. Sanctions lawyers expect more changes.`,
    before: "Previous export-control list.",
    now: "New dual-use categories need an export licence.",
    claims: [
      { text: "New dual-use categories now need an export licence.", status: "onrecord", refs: [1] },
      { text: "More changes are expected this year.", status: "analysis", refs: [2] },
    ],
    evidence: [
      { source: "Official gazette", daysAgo: 6, text: "Amendment to the national export-control list." },
      { source: "Law firm client note", daysAgo: 4, text: "Note on the amendment and likely follow-up." },
    ],
    confidence: 2, confidenceNote: "The amendment is official. Forecasts are opinion.",
    impact: {
      country: () => "Check whether your trade with this country is covered.",
      ngo: () => "Equipment shipments (for example radios or drones) may need licences.",
      igo: () => "Relevant to sanctions coordination between members.",
      mnc: () => "Check your product list against the new categories.",
    },
    steps: ["Compare the new categories against your shipments."],
  },
  {
    topic: "Aid budget", level: "watch",
    tags: ["development", "donor", "aid", "funding", "budget", "grants"],
    title: (c) => `${c} announces cuts to its development aid budget`,
    summary: (c) => `${c}'s draft budget cuts development aid by 15 percent next year, with multilateral funding and civil society grants among the lines reduced. Parliament votes on the budget next month.`,
    before: "Aid budget stable for three years.",
    now: "15 percent cut proposed in the draft budget.",
    claims: [
      { text: "The draft budget cuts development aid by 15 percent.", status: "onrecord", refs: [1] },
      { text: "Multilateral and civil society funding are among the cuts.", status: "confirmed", refs: [1, 2] },
      { text: "Parliament may soften the cut.", status: "analysis", refs: [2] },
    ],
    evidence: [
      { source: "Finance ministry draft budget", daysAgo: 3, text: "Budget tables for development cooperation." },
      { source: "Parliamentary committee hearing", daysAgo: 2, text: "Committee discussion of the aid lines." },
    ],
    confidence: 3, confidenceNote: "Figures come from the official draft budget.",
    impact: {
      country: () => "Joint programmes with this donor may lose funding.",
      ngo: () => "Grants from this donor may shrink next year.",
      igo: () => "Voluntary contributions to your budget may fall.",
      mnc: () => "Low direct impact.",
    },
    steps: ["Map which programmes depend on this funding.", "Engage before the parliamentary vote."],
  },
];

export const TEMPLATE_COUNT = TEMPLATES.length;

/** Builds sample alert `index` for one country. The id is unique per template and country. */
export function buildAlert(index: number, country: Country, kind: ActorKind): Alert {
  const t = TEMPLATES[index];
  if (!t) throw new Error(`No sample template ${index}`);
  return { ...t, id: `s${index + 1}-${country.code}`, country, title: t.title(country.name), summary: t.summary(country.name), impact: t.impact[kind](country.name) };
}
