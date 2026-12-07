"""Build data/editions/editions.json: past editions of the art events in data/art-festivals, with their curators and artists.

    python3 tools/extractors/editions/extract.py [cache-dir]         # fetch then build (what the weekly workflow runs)
    python3 tools/extractors/editions/extract.py fetch <cache-dir>
    python3 tools/extractors/editions/extract.py build <cache-dir>

An edition is a Wikidata item that is part of an event's series (P179) or part of it (P361) and has a date or an
ordinal ("56th Venice Biennale"). Pavilions, artworks and categories that are also "part of" an event are skipped.
Dates are kept to the precision Wikidata gives: a day only when Wikidata records the day, so nothing is invented.
Curators come from P1640 on the edition. Artists are the edition's participants (P710) and people whose exhibition
history (P608) names the edition. Wikidata is CC0.
"""
import collections, json, os, re, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'art-festivals'))
from extract import sparql, value  # same polite fetch as the art-festivals extractor

SHARD = 'data/editions'
FESTIVALS = 'data/art-festivals/festivals.json'
qid = lambda uri: uri.rsplit('/', 1)[1] if uri else None
NOT_EDITION = re.compile(r'pavil|painting|sculpture|category|building|raft|artwork|work of art|installation|award|prize', re.I)


def fetch(cache):
    os.makedirs(cache, exist_ok=True)
    keys = [row['id'] for row in json.load(open(FESTIVALS))['festivals']]
    editions, curators, artists = [], [], []
    for i in range(0, len(keys), 150):
        values = ' '.join('wd:' + key for key in keys[i:i + 150])
        editions += sparql(f'''SELECT ?f ?e ?eLabel ?num ?s ?sp ?t ?tp ?d ?dp ?wiki (GROUP_CONCAT(DISTINCT ?cl; separator="; ") AS ?classes) WHERE {{
          VALUES ?f {{ {values} }} ?e wdt:P179|wdt:P361 ?f .
          OPTIONAL {{ ?e wdt:P1545 ?num }}
          OPTIONAL {{ ?e p:P580/psv:P580 [ wikibase:timeValue ?s ; wikibase:timePrecision ?sp ] }}
          OPTIONAL {{ ?e p:P582/psv:P582 [ wikibase:timeValue ?t ; wikibase:timePrecision ?tp ] }}
          OPTIONAL {{ ?e p:P585/psv:P585 [ wikibase:timeValue ?d ; wikibase:timePrecision ?dp ] }}
          OPTIONAL {{ ?e wdt:P31 ?c . ?c rdfs:label ?cl FILTER(LANG(?cl) = "en") }}
          OPTIONAL {{ ?wiki schema:about ?e ; schema:isPartOf <https://en.wikipedia.org/> }}
          SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en,mul,de,fr,it,es,pt". }} }}
          GROUP BY ?f ?e ?eLabel ?num ?s ?sp ?t ?tp ?d ?dp ?wiki''')
        time.sleep(1)
    json.dump(editions, open(f'{cache}/editions.json', 'w'))
    ids = sorted({qid(value(b, 'e')) for b in editions})
    for i in range(0, len(ids), 150):
        values = ' '.join('wd:' + key for key in ids[i:i + 150])
        curators += sparql(f'''SELECT ?e ?p ?pLabel ?cLabel WHERE {{ VALUES ?e {{ {values} }} ?e wdt:P1640 ?p . ?p wdt:P31 wd:Q5 .
          OPTIONAL {{ ?p wdt:P27 ?c }} SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en,mul". }} }}''')
        time.sleep(1)
        artists += sparql(f'''SELECT ?e ?p ?pLabel ?cLabel WHERE {{ VALUES ?e {{ {values} }} {{ ?e wdt:P710 ?p }} UNION {{ ?p wdt:P608 ?e }} ?p wdt:P31 wd:Q5 .
          OPTIONAL {{ ?p wdt:P27 ?c }} SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en,mul". }} }}''')
        time.sleep(1)
    json.dump(curators, open(f'{cache}/curators.json', 'w'))
    json.dump(artists, open(f'{cache}/artists.json', 'w'))


def day(stamp, precision):
    """'2015-05-09' when Wikidata records the day, '2015-05' for a month, None otherwise."""
    if not stamp or not precision or int(precision) < 10:
        return None
    return stamp[:10] if int(precision) >= 11 else stamp[:7]


def year_of(b):
    for key, precision in (('s', 'sp'), ('d', 'dp')):
        if value(b, key) and int(value(b, precision) or 0) >= 9:
            return int(value(b, key)[:4])
    found = re.search(r'\b(1[789]\d\d|20\d\d)\b', value(b, 'eLabel') or '')
    return int(found[1]) if found else None


assert day('2015-05-09T00:00:00Z', '11') == '2015-05-09' and day('2026-01-01T00:00:00Z', '9') is None


def build(cache, root=SHARD):
    festivals = {}
    for b in sorted(json.load(open(f'{cache}/editions.json')), key=lambda b: json.dumps(b, sort_keys=True)):
        label, classes = value(b, 'eLabel') or '', value(b, 'classes') or ''
        year = year_of(b)
        if not year or NOT_EDITION.search(classes) or re.fullmatch(r'Q\d+', label) or year > int(time.strftime('%Y')) + 2:
            continue
        fid, eid = qid(value(b, 'f')), qid(value(b, 'e'))
        row = {'id': eid, 'year': year, 'name': label}
        if value(b, 'num') and value(b, 'num').isdigit():
            row['number'] = int(value(b, 'num'))
        start = day(value(b, 's'), value(b, 'sp')) or day(value(b, 'd'), value(b, 'dp'))
        end = day(value(b, 't'), value(b, 'tp'))
        if start and len(start) == 10:
            row['start'] = start
        if end and len(end) == 10 and start and end >= start:
            row['end'] = end
        if value(b, 'wiki'):
            row['wiki'] = value(b, 'wiki')
        festivals.setdefault(fid, {}).setdefault(eid, row)
    people, links = {}, collections.defaultdict(lambda: collections.defaultdict(set))
    for role, path in (('curators', 'curators.json'), ('artists', 'artists.json')):
        for b in json.load(open(f'{cache}/{path}')):
            pid, name = qid(value(b, 'p')), value(b, 'pLabel')
            if not name or re.fullmatch(r'Q\d+', name):
                continue
            person = people.setdefault(pid, {'name': name})
            if value(b, 'cLabel') and not re.fullmatch(r'Q\d+', value(b, 'cLabel')):
                person.setdefault('country', value(b, 'cLabel'))
            links[qid(value(b, 'e'))][role].add(pid)
    out = {}
    for fid, rows in festivals.items():
        for row in rows.values():
            for role in ('curators', 'artists'):
                if links[row['id']][role]:
                    row[role] = sorted(links[row['id']][role])
        out[fid] = sorted(rows.values(), key=lambda row: (-row['year'], -(row.get('number') or 0)))
    used = {pid for rows in out.values() for row in rows for role in ('curators', 'artists') for pid in row.get(role, [])}
    result = {'source': 'Wikidata (CC0)', 'retrieved': time.strftime('%Y-%m-%d'), 'count': sum(map(len, out.values())),
              'festivals': dict(sorted(out.items())), 'people': {pid: people[pid] for pid in sorted(used)}}
    path = os.path.join(root, 'editions.json')
    if os.path.exists(path) and result['count'] < json.load(open(path))['count'] * 0.95:
        sys.exit(f"Refusing to write {result['count']} editions: the fetch looks incomplete")
    os.makedirs(root, exist_ok=True)
    json.dump(result, open(path, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(result['count'], 'editions for', len(out), 'events,', len(used), 'people')


if __name__ == '__main__':
    if len(sys.argv) > 2:
        {'fetch': fetch, 'build': build}[sys.argv[1]](sys.argv[2])
    else:
        cache = sys.argv[1] if len(sys.argv) > 1 else '.cache/editions'
        fetch(cache)
        build(cache)
