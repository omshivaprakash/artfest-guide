# ArtFest Guide

**One free guide to art biennales, triennials and art fairs, starting with India: when they are on, every past edition we can find, who curated them and which artists showed.**

Open it here: **https://omshivaprakash.github.io/artfest-guide/**
Works on any phone or laptop. No account, no ads, no app store. You can install it like an app, and it keeps working without internet after your first visit.

It is a companion to **[FilmFest Guide](https://omshivaprakash.github.io/filmfest-guide/)** (film festivals) and **[LitFest Guide](https://omshivaprakash.github.io/litfest-speaker-guide/)** (literature festivals), and is built the same way.

## What you can do with it

| You want to… | Where to go |
|---|---|
| See what is on now and next, the big events and the numbers | **Home** (the **All** chip) |
| Open Venice, documenta, São Paulo, Art Basel, Gwangju, Kochi-Muziris, India Art Fair or Serendipity | The chips under the title |
| See an event's editions, with dates, curators and artists | An event's **Editions** tab |
| Find curators and artists who return across events | **Explore → Curators** and **Explore → Artists** |
| See the year as a calendar | **Explore → Calendar** |
| Find any event by country, state, city or type | **Explore → World events** |
| Browse events that are no longer held | **Explore → No longer held** |
| Map events, or where artists come from | **Explore → Map** |

Menus can be shown in **Kannada** or **Hindi** (beta) from the home page or About.

## Where the data comes from

- **Events** (`data/art-festivals/`): every biennale, triennale, art fair, art book fair, periodical exhibition and contemporary arts festival on [Wikidata](https://www.wikidata.org/) (CC0), with two-sentence descriptions from English Wikipedia (CC BY-SA 4.0) and logos from Wikimedia Commons (each with its own licence). Refreshed weekly by `tools/extractors/art-festivals/`.
- **Editions, curators and artists** (`data/editions/`): Wikidata items that are part of an event's series, with their dates, curators (P1640) and artists (participants, and artists whose exhibition history names the edition). Refreshed weekly by `tools/extractors/editions/`.
- **Hand list** (`data/hand/hand.json`): Indian events Wikidata misses or places wrongly (India Art Fair, Chitra Santhe, Art Mumbai), usual months, how often an event is held and its latest edition where Wikidata is behind, and a few place fixes. Checked against the events' own sites.

### Dates are never invented
The calendar shows exact days only where Wikidata records an edition's start and end days. Everything else is labelled: "usually in June–September" comes from the usual months, and "expected 2027" from the latest known edition plus how often the event is held. A biennale with no known edition is left off the calendar rather than guessed.

### What stays thin
Wikidata is uneven. documenta lists nearly 1,900 artists; many biennales have no editions at all, Venice records only one curator, and Indian events have almost nothing beyond their names. Fixing an item on Wikidata brings it here within a week.

## How it is built

Plain static files at the repository root, served by GitHub Pages from `main`: `index.html`, `app.js`, `calendar.js`, `i18n.js`, `geo.js`, `style.css`, Fraunces and Inter fonts, a manifest and a service worker. No build step.

- `node check.mjs` validates the data (run on every push by `.github/workflows/check.yml`).
- Each extractor has a weekly workflow that calls the shared `.github/workflows/extract.yml`, which commits the shard only when it changed and stamps `data/<name>/sync.json` for the Data freshness panel.
- `node tools/og-card.mjs` redraws the link preview `assets/og.jpg` from screenshots of the site.

## Licence

Code: MIT. Data: CC BY 4.0 for our compilations; see [LICENSE-DATA.md](LICENSE-DATA.md). Wikidata is CC0, Wikipedia text CC BY-SA 4.0, and logos keep their own licences.

Not affiliated with, endorsed by or sponsored by any event. Corrections and removal requests: [open an issue](https://github.com/omshivaprakash/artfest-guide/issues/new).
