import type { ActorKind } from "../types";

// Suggested next steps by story topic and reader type. Written by hand, not generated: {c} is the country.
type Steps = Record<ActorKind, string[]>;

const DEFAULT: Steps = {
  country: ["Ask the embassy in {c} for a short assessment", "Check whether this affects any planned visits or talks with {c}"],
  ngo: ["Ask partners in {c} whether this affects their work", "Note it for the next situation update to donors"],
  igo: ["Check whether member states have made statements on {c}", "Flag it to the desk officer covering {c}"],
  mnc: ["Ask the country manager in {c} whether operations are affected", "Note it for the next country risk review of {c}"],
  observer: ["Follow {c} for a few days to see how the story develops", "Compare how outlets with different leans report it"],
};

export const NEXT_STEPS: Record<string, Steps> = {
  Elections: {
    country: ["Prepare a short note on the likely outcome in {c} and what it means for relations", "Plan congratulation or statement lines for the result in {c}"],
    ngo: ["Check whether election-period rules in {c} limit civil society activity", "Review staff security plans for election day in {c}"],
    igo: ["Check whether an observation mission to {c} is planned or requested", "Brief on the main parties' positions on the organisation"],
    mnc: ["Review how the main candidates' policies would affect business in {c}", "Prepare for possible unrest around the vote in {c}"],
    observer: ["Look up the election date and the main candidates in {c}", "Follow the results as they come in"],
  },
  "Protests and unrest": {
    country: ["Review travel advice for {c}", "Check the safety of nationals and embassy staff in {c}"],
    ngo: ["Check on the safety of staff and partners in {c}", "Document any reports of rights abuses against protesters"],
    igo: ["Check whether the organisation has called for restraint in {c}", "Watch for requests for mediation or monitoring"],
    mnc: ["Check the safety of staff and sites in {c}", "Prepare for disruption to transport and supply in {c}"],
    observer: ["Look for reporting from local outlets in {c}", "Watch whether the protests spread to other cities"],
  },
  "Conflict and security": {
    country: ["Review the security of the embassy and nationals in {c}", "Prepare a position for any Security Council discussion of {c}"],
    ngo: ["Review the security plan for staff in {c}", "Prepare for a rise in humanitarian needs in {c}"],
    igo: ["Check what the mandate allows the organisation to do in {c}", "Prepare a briefing for member states on {c}"],
    mnc: ["Review evacuation and continuity plans for {c}", "Check sanctions or export rules that may follow"],
    observer: ["Check reporting on civilian harm in {c}", "Compare what each side says about the events"],
  },
  Diplomacy: {
    country: ["Check whether your government should take a position on this", "Brief the minister ahead of any contact with {c}"],
    ngo: ["Look for a chance to raise your issue in these talks", "Ask partners how this changes the situation in {c}"],
    igo: ["Check whether the organisation has a role in these talks", "Prepare talking points for meetings with {c}"],
    mnc: ["Check whether trade or investment terms with {c} could change", "Ask government relations staff to follow the talks"],
    observer: ["Read what each government said in its own statement", "Follow the next round of talks"],
  },
  "Sanctions and trade": {
    country: ["Check whether you are expected to align with these measures", "Assess the effect on trade with {c}"],
    ngo: ["Check whether the measures affect payments or supplies to {c}", "Ask about humanitarian exemptions"],
    igo: ["Check how the measures affect programmes in {c}", "Note the legal basis and the review date"],
    mnc: ["Ask compliance to check exposure to {c}", "Review contracts and suppliers linked to {c}"],
    observer: ["Look up who is sanctioned and why", "Watch how {c} responds"],
  },
  "Economy and energy": {
    country: ["Assess the effect on trade and energy ties with {c}", "Ask the economic section in {c} for a short note"],
    ngo: ["Check whether prices or shortages hit the people you serve in {c}", "Adjust the budget for higher local costs"],
    igo: ["Check whether {c} has asked for support", "Note it for the next regional economic outlook"],
    mnc: ["Check the effect on costs, currency and demand in {c}", "Review energy and supply contracts linked to {c}"],
    observer: ["Look at how prices are changing in {c}", "Follow what the central bank or government does next"],
  },
  "Rights and civil society": {
    country: ["Consider raising this with {c} through diplomatic channels", "Check whether like-minded governments plan a joint statement"],
    ngo: ["Check whether new rules affect your registration or funding in {c}", "Contact partners and offer support"],
    igo: ["Check whether this should be raised with the human rights mechanisms", "Prepare a note for the next review of {c}"],
    mnc: ["Check whether this affects your staff or suppliers in {c}", "Review your human rights due diligence for {c}"],
    observer: ["Look for statements from rights groups on {c}", "Follow whether the decision is challenged"],
  },
  Humanitarian: {
    country: ["Check whether {c} has asked for assistance", "Consider a funding contribution or relief supplies"],
    ngo: ["Assess whether you can respond in {c} and what you need", "Coordinate with the humanitarian clusters for {c}"],
    igo: ["Check whether an appeal for {c} has been launched", "Coordinate with UN agencies working in {c}"],
    mnc: ["Check the safety of staff and their families in {c}", "Consider in-kind support through established agencies"],
    observer: ["Look up the latest situation report on {c}", "Find out which agencies are responding"],
  },
};

export function nextStepsFor(topic: string | null, kind: ActorKind, countryName: string): string[] {
  const steps = (topic !== null ? NEXT_STEPS[topic] : undefined) ?? DEFAULT;
  return [...new Set([...steps[kind], ...DEFAULT[kind]])].slice(0, 3).map((s) => s.replaceAll("{c}", countryName));
}
