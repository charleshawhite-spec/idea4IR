import type { ActorKind, FocusDraft, Profile } from "../types";

type Suggestion = Omit<FocusDraft, "countries" | "priority"> & { priority?: FocusDraft["priority"] };

const BY_KIND: Record<ActorKind, (sector: string) => Suggestion[]> = {
  country: () => [
    { name: "UN votes and positions", need: "Tell me if any watched country changes its position or vote on UN resolutions we care about.", keywords: ["resolution", "vote", "co-sponsor", "abstain"], priority: "high" },
    { name: "Our citizens abroad", need: "Anything that could put our nationals at risk or disrupt travel: strikes, protests, unrest.", keywords: ["strike", "protest", "travel", "disruption"], priority: "high" },
    { name: "Trade and energy", need: "Changes to tariffs, transit fees or energy deals that affect our trade.", keywords: ["tariff", "energy", "transit", "trade"] },
    { name: "Civil society and human rights", need: "Laws or rhetoric targeting NGOs and foreign-funded civil society.", keywords: ["civil society", "foreign funding", "NGO"] },
    { name: "Elections in the region", need: "Changes to election dates or rules in the countries we watch.", keywords: ["election", "timetable", "polling"] },
  ],
  ngo: (sector) => [
    { name: "Space for NGOs to operate", need: `New laws or registration rules that could restrict our ${sector.toLowerCase()} work.`, keywords: ["foreign funding", "registration", "NGO", "civil society"], priority: "high" },
    { name: "Staff safety", need: "Strikes, protests or travel disruption where our staff work.", keywords: ["strike", "protest", "travel", "disruption"], priority: "high" },
    { name: "Humanitarian access", need: "Changes to permits, visas or access rules for aid staff.", keywords: ["access", "permit", "aid", "visa"] },
    { name: "Donor and funding policy", need: "Donor governments changing aid budgets that fund our programmes.", keywords: ["funding", "donor", "budget"] },
    { name: "Elections and political risk", need: "Election timing changes that could raise political risk for our programmes.", keywords: ["election", "timetable"] },
  ],
  igo: () => [
    { name: "Member-state positions", need: "Shifts in how member states vote or position themselves on resolutions.", keywords: ["resolution", "vote", "position", "abstain"], priority: "high" },
    { name: "Mandate renewals and budget", need: "Anything affecting our mandate, budget or funding from member states.", keywords: ["mandate", "budget", "funding"] },
    { name: "Crises in member states", need: "Unrest, strikes or access problems in member states.", keywords: ["protest", "strike", "disruption", "access"], priority: "high" },
    { name: "Elections in member states", need: "Election timetable changes in member states.", keywords: ["election", "timetable"] },
    { name: "Sanctions and trade measures", need: "Export controls, sanctions or tariffs between member states and others.", keywords: ["sanctions", "export control", "tariff"] },
  ],
  observer: () => [
    { name: "Elections", need: "Elections, referendums and changes to election dates anywhere.", keywords: ["election", "vote", "referendum", "ballot"] },
    { name: "Conflict and security", need: "Fighting, attacks, ceasefires and military moves.", keywords: ["attack", "ceasefire", "military", "troops", "missile"] },
    { name: "Protests and unrest", need: "Protests, strikes and unrest.", keywords: ["protest", "strike", "unrest", "clashes"] },
    { name: "Diplomacy and the UN", need: "Summits, talks, UN votes and resolutions.", keywords: ["summit", "talks", "united nations", "resolution", "security council"] },
    { name: "Humanitarian crises", need: "Disasters, displacement, famine and aid access.", keywords: ["humanitarian", "refugee", "famine", "flood", "earthquake", "aid"] },
  ],
  mnc: (sector) => [
    { name: "Regulation and licensing", need: `New rules for foreign companies in ${sector.toLowerCase()}: licences, data rules, local ownership.`, keywords: ["regulation", "licence", "data localisation", "foreign companies"], priority: "high" },
    { name: "Sanctions and export controls", need: "Export controls or sanctions affecting the countries we trade with.", keywords: ["sanctions", "export control", "dual-use"], priority: "high" },
    { name: "Tariffs and trade", need: "Tariff, customs or transit fee changes on our supply routes.", keywords: ["tariff", "customs", "transit", "trade"] },
    { name: "Operational disruption", need: "Strikes, protests or port closures that could disrupt operations.", keywords: ["strike", "protest", "disruption", "port"] },
    { name: "Elections and policy change", need: "Elections that could change policy toward foreign investors.", keywords: ["election", "timetable", "policy"] },
  ],
};

export function suggestionsFor(profile: Pick<Profile, "kind" | "sector">): FocusDraft[] {
  return BY_KIND[profile.kind](profile.sector).map((s) => ({ ...s, countries: [], priority: s.priority ?? "normal" }));
}
