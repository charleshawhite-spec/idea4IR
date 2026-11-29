import { COUNTRIES } from "../data/countries";
import type { Region } from "../types";

const REGIONS: Region[] = ["Africa", "Americas", "Asia", "Europe", "Oceania"];

interface Props {
  id: string;
  value: string;
  onChange: (code: string) => void;
  placeholder: string;
  exclude?: string[];
}

/** A plain <select> of all 195 countries grouped by UN region. */
export function CountrySelect({ id, value, onChange, placeholder, exclude = [] }: Props) {
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{placeholder}</option>
      {REGIONS.map((r) => (
        <optgroup key={r} label={r}>
          {COUNTRIES.filter((c) => c.region === r && !exclude.includes(c.code)).map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
              {c.observer ? " (UN observer)" : ""}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
