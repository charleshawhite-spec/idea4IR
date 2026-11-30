import { useEffect, useState } from "react";
import { COUNTRIES } from "../data/countries";
import type { Country } from "../types";

interface Props {
  id: string;
  value: string; // ISO code, or "" for none
  onChange: (code: string) => void;
  placeholder: string;
  exclude?: string[];
}

const SORTED = [...COUNTRIES].sort((a, b) => a.name.localeCompare(b.name));
const fold = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/** The country a partly typed name most likely means: a name starting with it first, then one containing it. */
function bestMatch(text: string, list: Country[]): Country | null {
  const t = fold(text);
  if (!t) return null;
  return list.find((c) => fold(c.name) === t) ?? list.find((c) => fold(c.name).startsWith(t)) ?? list.find((c) => fold(c.name).includes(t)) ?? null;
}

/** A type-ahead country box: suggestions in alphabetical order, and Enter or leaving the box picks the closest country. */
export function CountrySelect({ id, value, onChange, placeholder, exclude = [] }: Props) {
  const list = SORTED.filter((c) => !exclude.includes(c.code));
  const nameOf = (code: string) => COUNTRIES.find((c) => c.code === code)?.name ?? "";
  const [text, setText] = useState(nameOf(value));
  useEffect(() => setText(nameOf(value)), [value]);
  const best = bestMatch(text, list);
  // In a list picker (value stays "") the box empties after each pick; otherwise it shows the chosen name.
  const choose = (c: Country) => {
    onChange(c.code);
    setText(value ? c.name : "");
  };
  const commit = () => {
    if (!text.trim()) return;
    if (best) choose(best);
    else setText(nameOf(value));
  };
  const typing = text.trim() !== "" && best !== null && best.name !== text;
  return (
    <span className="cs">
      <input
        id={id}
        list={`${id}-list`}
        value={text}
        placeholder={placeholder}
        autoComplete="off"
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          // Picking a suggestion from the list fills in the full name: take it at once. Typing "Niger" on the way
          // to "Nigeria" must not, so only a replacement (not a typed letter) counts.
          const kind = (e.nativeEvent as InputEvent).inputType;
          const exact = list.find((c) => c.name === e.target.value);
          if (exact && (kind === undefined || kind === "insertReplacementText")) choose(exact);
          else setText(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          }
        }}
        onBlur={commit}
      />
      <datalist id={`${id}-list`}>{list.map((c) => <option key={c.code} value={c.name} />)}</datalist>
      {typing && <span className="cs-hint">Enter for {best.name}</span>}
    </span>
  );
}
