# editions

Past editions of the events in `data/art-festivals/`, with dates, curators and artists, from Wikidata (CC0).

- **Editions:** items that are part of an event's series (P179) or part of it (P361) and have a date or an ordinal in their name. Pavilions, artworks and categories are skipped.
- **Dates:** start (P580) and end (P582) are kept only when Wikidata records the day; a year-only date gives just the year. Nothing is filled in by guesswork.
- **People:** curators from P1640; artists from the edition's participants (P710) and from people whose exhibition history (P608) names the edition. Country is the person's citizenship (P27), for the map.
- **Output:** `data/editions/editions.json` (`festivals`: event id → editions, newest first; `people`: id → name and country).
- **Run:** `python3 tools/extractors/editions/extract.py [cache-dir]`, weekly after art-festivals.
