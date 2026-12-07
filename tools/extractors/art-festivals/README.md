# art-festivals

Every biennale, triennale and art fair on Wikidata, with types, descriptions and logos. Ported from FilmFest Guide's world-festivals extractor.

- **Sources:** Wikidata (CC0): items that are a biennale (Q182683), triennale (Q389581), art fair (Q1792535), art book fair (Q55604238), periodical exhibition (Q18560545) or contemporary arts festival (Q124312699), plus `EXTRA` well-known events filed under other classes. Single editions and non-art items (`NOT_ART`: motor shows, conferences, music) are left out. English Wikipedia (CC BY-SA 4.0) for descriptions; Wikimedia Commons for logos.
- **Output:** `data/art-festivals/festivals.json`, `about.json` (descriptions by id) and `logos/<id>.webp`.
- **Run:** `python3 tools/extractors/art-festivals/extract.py [cache-dir]`; `fetch` or `build <cache-dir>` run one step. Needs Pillow for logos (at most 60 new logos a run).
- **Fields added for art:** `every` (years between editions, from the classes, name and description), `types` (Biennale, Triennale, Art fair, Photography, Architecture and design…).
- **Safety:** refuses to write if it finds over 5% fewer events than the published list, and keeps last week's descriptions wherever Wikipedia rate-limited this run.
