# Early Warning Brief

A website for a political early-warning brief built on real news. You choose who you are (a government, an NGO, an international organisation or a multinational company), pick the countries you watch and the focus areas you care about, and get ranked alerts with claim-level sourcing, a sources list and a one-page note.

> **Prototype running on real news.** Every story, headline, image and link comes from a real article in an outlet's own RSS feed, collected every hour. Grouping and ranking are automatic word matching and are not checked by an editor. The top stories carry a short AI summary (Google Gemini, free tier), written only from the headlines and feed summaries of their linked articles and labelled as AI-written.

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

`.github/workflows/deploy.yml` fetches headlines, builds and publishes the site on every push to `main`, every hour, and on demand from the Actions tab. Turn it on once under the repository's **Settings > Pages > Source: GitHub Actions**.

## Pages

| Link | Page |
|---|---|
| `#home` | Landing page with today's most-reported stories |
| `#setup` | Who are you: a government, NGO, international organisation, company, or just observing (every country, focus areas optional) |
| `#alerts` | Today's stories for your watchlist, ranked by your focus areas, with who reported each story, a lean bar, the articles and the outlets' images |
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
    feeds.json           RSS feeds read every hour (outlet id + URL)
    topics.ts            keyword lists that label a story's topic
  lib/
    store.tsx            app state (React context), saved to localStorage
    relevance.ts         scores and ranks alerts against focus areas
    draft.ts             plain words -> focus area (simulated, keyword matching)
    countries.ts         country lookups
    route.ts             #hash routing
    i18n.ts              interface text in Arabic, Chinese, English, French, Russian and Spanish
    outlets.ts           outlet recommendations for a watchlist
    news.ts              loads news/articles.json and builds today's ranked brief
    stories.ts           groups articles into stories
    text.ts              stem matching
  components/            header, footer, badges, country picker, plain-words box
  pages/                 one file per page
scripts/gen-countries.mjs  regenerates src/data/countries.ts
```

## Data choices

- **Countries:** the 193 UN member states plus the two UN observer states (Holy See, State of Palestine), grouped by UN M49 sub-region. Names come from Unicode CLDR via Node's `Intl.DisplayNames`, with a few overrides. Regenerate with `npm run gen:countries`. Territories with disputed UN status are not listed; add them in `scripts/gen-countries.mjs` if needed.
- **IGOs:** real organisations. The countries they preselect are a suggested starting watchlist, not an official membership list.
- **Outlet lean:** a rough estimate made for this prototype, not a verified rating and not taken from any rating service. Ownership is public information. A real version should license ratings or publish its own method.
- **State:** profile and focus areas live in the browser's localStorage. No backend, no accounts.

## News

`scripts/fetch-news.mjs` reads every feed in `src/data/feeds.json`, keeps articles from the last three days, tags each with the countries its headline or summary names, and writes `public/news/articles.json`. A feed that cannot be read is skipped for that hour with a warning in the run log; the run fails, listing every broken feed, if more than a quarter fail. Each article keeps its title, summary, link, outlet and the outlet's own image, which the site shows with a credit and a link back.

To add an outlet: add it to `src/data/outlets.ts` (with ownership and an estimated lean), then add its feed URL to `feeds.json`.

## Languages

Menus, headings and the home page are translated into the six official UN languages, with right-to-left layout for Arabic. The translations were drafted by Claude and need review by native speakers. Article text is shown in the language of the feed, English for now.

## What is automatic and not yet checked

- Grouping articles into stories and ranking them use word matching. Some stories will be split or merged wrongly.
- Countries are tagged by name matching, so a passing mention counts.
- Feeds are English-language for now.
- Turning your own words into a focus area (`src/lib/draft.ts`) uses keyword and country matching.
- Delivery settings are saved but nothing is sent.

## Next steps

1. **Sanctions watch**: done. `scripts/fetch-sanctions.mjs` reads the OFAC, UN, EU and UK lists hourly and flags listed names that appear in the news, with a confidence level; see the Sanctions page for the matching rules.
1. **AI summaries**: done. `scripts/summarize.mjs` runs in the hourly deploy with the repository secret `GEMINI_API_KEY` (never in the browser) and writes `public/news/summaries.json`. Stories whose articles have not changed keep their summary. Keep billing off on the key's Google project so the free tier cannot charge.
2. Feeds in local languages (Arabic, French, Spanish, Russian, Chinese) with translation.
3. Email digest and instant alerts using the saved delivery settings.
4. Accounts and shared focus areas for a team.

## Newsletter

`.github/workflows/newsletter.yml` runs `scripts/send-newsletter.mjs` every day at 06:30 UTC and emails the 10 most-reported stories through [Buttondown](https://buttondown.com) (free up to 100 subscribers). Buttondown keeps the subscriber list; the sign-up form in the footer posts straight to it. The API key is the repository secret `BUTTONDOWN_API_KEY`. Run the workflow by hand from the Actions tab to preview the email in the log; tick "send" to really send it.
