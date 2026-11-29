import { COUNTRIES } from "../data/countries";
import type { FocusDraft } from "../types";

// Turns plain words into a focus area with keyword and country matching.
// A language model would do this better; that needs an API key and a server.

const STOP = new Set(
  "about above after again against also because been before being below between both could does doing down during each from further have having here into just like more most much need only other over same should some such than that their them then there these they this those through under until very want warn what when where which while will with would your know tell anything something whether keep watch track monitor changes change please news region country countries sign signs happen happens others".split(" "),
);

export function draftFromWords(words: string, watch: string[]): FocusDraft {
  const raw = words.trim();
  if (!raw) throw new Error("draftFromWords needs some text");
  const lower = raw.toLowerCase();
  const named = COUNTRIES.filter((c) => lower.includes(c.name.toLowerCase()));
  const countries = named.map((c) => c.code).filter((code) => watch.includes(code));
  const countryWords = new Set(named.flatMap((c) => c.name.toLowerCase().split(" ")));
  const keywords = [...new Set((lower.match(/[\p{L}\d-]+/gu) ?? []).filter((w) => w.length >= 4 && !STOP.has(w) && !countryWords.has(w)))].slice(0, 6);
  const stripped = raw.replace(/^(please\s+)?(warn|tell|alert|notify|let)\s+(me|us)\s+(if|when|about|know)?\s*/i, "");
  const name = stripped.charAt(0).toUpperCase() + stripped.slice(1);
  return { name: name.length > 48 ? name.slice(0, 46).replace(/\s+\S*$/, "") + "…" : name, need: raw, keywords, countries, priority: "normal" };
}
