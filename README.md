# Early Warning Brief

A prototype website for a multilingual political early-warning brief. You choose who you are (a government, an NGO, an international organisation or a multinational company), pick the countries you watch and the focus areas you care about, and get ranked alerts with claim-level sourcing, a sources list and a one-page note.

> **Prototype.** Countries, organisations and the source catalogue are real. **Every alert is a made-up sample scenario**, shown on your watchlist countries to demonstrate the format. Nothing is quoted from or attributed to any real government or organisation as fact. A banner on every page says so.

## Run it

Needs Node.js 20 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
npm run news       # fetches today's headlines into public/news/ (needed for the Headlines page)
npm run build      # type-checks, then writes the static site to dist/
npm run preview    # serves dist/ locally
```

`dist/` is a plain static site. It can go on any static host with no server config, because pages use `#name` links.

### Deploy to GitHub Pages

`.github/workflows/deploy.yml` fetches headlines, builds and publishes the site on every push to `main`, every morning at 05:00 UTC, and on demand from the Actions tab. Turn it on once under the repository's **Settings > Pages > Source: GitHub Actions**.

## Pages

| Link | Page |
|---|---|
| `#home` | Landing page |
| `#setup` | Who are you: kind of organisation, details, countries to watch, starting focus areas |
| `#alerts` | Plain-words box, watchlist filter, ranked alerts, alert detail with claims and citations |
| `#news` | Real headlines from the last 24 hours naming your watched countries, with the outlets' own preview images and links |
| `#focus` | Edit focus areas: name, your words, keywords, countries, priority, on/off, your own sources |
| `#sources` | Recommended outlets for your watchlist with lean, ownership and reliability, your news-mix bar, records and data, and sources you added |
| `#note` | Daily note of matching alerts, copyable as text |
| `#about` | How it works, ideas taken from other tools, and what is real versus simulated |
| `#settings` | Profile, theme (system, light, dark), language, delivery preferences |

## Project structure

```
src/
  types.ts               shared types
  data/
    countries.ts         195 countries (generated, see below)
    actors.ts            organisation kinds, sectors, real IGOs with a starting watchlist
    catalogue.ts         real public records and datasets
    outlets.ts           real news outlets with ownership and an estimated lean
    focusSuggestions.ts  suggested focus areas per kind of organisation
    sampleAlerts.ts      sample alert templates (made-up scenarios)
  lib/
    store.tsx            app state (React context), saved to localStorage
    relevance.ts         scores and ranks alerts against focus areas
    draft.ts             plain words -> focus area (simulated, keyword matching)
    countries.ts         country lookups
    route.ts             #hash routing
    i18n.ts              interface text in Arabic, Chinese, English, French, Russian and Spanish
    outlets.ts           outlet recommendations for a watchlist
    useAlerts.ts         ranked alerts for the current profile
  components/            header, footer, badges, country picker, plain-words box
  pages/                 one file per page
scripts/gen-countries.mjs  regenerates src/data/countries.ts
```

## Data choices

- **Countries:** the 193 UN member states plus the two UN observer states (Holy See, State of Palestine), grouped by UN M49 sub-region. Names come from Unicode CLDR via Node's `Intl.DisplayNames`, with a few overrides. Regenerate with `npm run gen:countries`. Territories with disputed UN status are not listed; add them in `scripts/gen-countries.mjs` if needed.
- **IGOs:** real organisations. The countries they preselect are a suggested starting watchlist, not an official membership list.
- **Alerts:** nine templates in `src/data/sampleAlerts.ts`, spread over the watchlist. They are paraphrase only and labelled as samples everywhere they appear.
- **Outlet lean:** a rough estimate made for this prototype, not a verified rating and not taken from any rating service. Ownership is public information. A real version should license ratings or publish its own method.
- **State:** profile and focus areas live in the browser's localStorage. No backend, no accounts.

## Headlines

`scripts/fetch-news.mjs` asks the free [GDELT DOC 2.0 API](https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/) for English-language articles from the last 24 hours that name each country, keeps up to 12 per country, and writes them to `public/news/`. Each item keeps the outlet's title, link, domain and its own preview image, which is shown with a credit and links back to the article. Headlines are real but not checked; they are never attached to the sample alerts.

## Languages

Menus, headings and the home page are translated into the six official UN languages, with right-to-left layout for Arabic. The translations were drafted by Claude and need review by native speakers. Alert text and sample data are English only.

## What is simulated

- All alerts and their evidence items.
- Turning your own words into a focus area (`src/lib/draft.ts`) uses keyword and country matching. A real version would use a language model.
- Relevance ranking is keyword matching on alert text and related terms. When a focus area names countries, matching sample alerts are also placed on those countries.
- Nothing is fetched, translated or analysed. Sources you add are stored but not read.
- Delivery settings (digest time, instant alerts) are saved but nothing is sent.
- The home page screenshot is of this app showing sample alerts.

## Next steps

1. Turn real headlines into checked alerts: group articles about the same development and split them into claims.
2. Replace `draft.ts` and alert writing with a language model, keeping claim-level citations.
3. Accounts and shared focus areas for a team.
