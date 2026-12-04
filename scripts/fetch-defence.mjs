// Writes public/news/defence.json: military spending and arms trade per country. The figures are SIPRI's
// (Stockholm International Peace Research Institute), served by the World Bank's free API, latest year per country.
// Arms trade is in SIPRI trend-indicator values (TIV): a measure of transferred military capability, not of price.
import { get, writeNews } from "./lib/http.mjs";

const INDICATORS = {
  spending: "MS.MIL.XPND.CD", // current US$
  share: "MS.MIL.XPND.GD.ZS", // % of GDP
  exports: "MS.MIL.XPRT.KD", // TIV
  imports: "MS.MIL.MPRT.KD", // TIV
};

const byCountry = {};
for (const [key, id] of Object.entries(INDICATORS)) {
  const [meta, list] = await (await get(`https://api.worldbank.org/v2/country/all/indicator/${id}?format=json&mrnev=1&per_page=400`)).json();
  if (!Array.isArray(list) || meta.pages > 1) throw new Error(`World Bank ${id} returned an unexpected answer`);
  for (const d of list) {
    if (d.value === null || !/^[A-Z]{2}$/.test(d.country.id)) continue;
    (byCountry[d.country.id] ??= {})[key] = { value: d.value, year: Number(d.date) };
  }
}
writeNews("defence.json", { byCountry });
console.log(`Wrote SIPRI defence figures for ${Object.keys(byCountry).length} countries`);
