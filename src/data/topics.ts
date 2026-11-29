// Plain keyword lists used to label a story with a topic. Matching is on word stems.
export const TOPICS: { name: string; words: string[] }[] = [
  { name: "Elections", words: ["election", "vote", "voters", "ballot", "polls", "campaign", "candidate", "referendum"] },
  { name: "Protests and unrest", words: ["protest", "strike", "unrest", "riot", "demonstrat", "clashes", "curfew"] },
  { name: "Conflict and security", words: ["attack", "war", "military", "troops", "killed", "ceasefire", "drone", "missile", "army", "rebels", "militant", "bomb"] },
  { name: "Diplomacy", words: ["united nations", "summit", "talks", "minister", "diplomat", "embassy", "envoy", "resolution", "security council", "treaty", "visit"] },
  { name: "Sanctions and trade", words: ["sanction", "tariff", "trade", "export", "import", "customs"] },
  { name: "Economy and energy", words: ["economy", "inflation", "oil", "gas", "energy", "budget", "debt", "imf", "currency", "investment"] },
  { name: "Rights and civil society", words: ["rights", "ngo", "journalist", "arrest", "detained", "freedom", "court", "law", "activist", "prison"] },
  { name: "Humanitarian", words: ["aid", "refugee", "famine", "flood", "earthquake", "displaced", "humanitarian", "cholera", "hunger", "migrants", "storm"] },
];
