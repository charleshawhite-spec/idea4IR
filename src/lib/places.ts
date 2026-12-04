/** Countries at war that the war map follows, and how place names are compared. Shared with scripts/gen-places.mjs. */
export const WAR_COUNTRIES = ["UA", "RU", "IL", "PS", "LB", "SY", "IR", "IQ", "YE", "SD", "SS", "MM", "CD", "ML", "BF", "NE", "SO", "HT"];

/** A name without accents, apostrophes or hyphens, so "Khān Yūnis" matches "Khan Yunis" and "Deir al-Balah" matches "Deir al Balah". */
export function plain(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[‘’ʿʾ`']/g, "").replace(/[-–]/g, " ").replace(/\s+/g, " ");
}
