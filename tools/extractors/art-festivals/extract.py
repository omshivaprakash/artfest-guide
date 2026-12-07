"""Build data/art-festivals/ (festivals.json, about.json, logos/) from Wikidata, Wikipedia and Wikimedia Commons.

    python3 tools/extractors/art-festivals/extract.py [cache-dir]         # fetch then build (what the weekly workflow runs)
    python3 tools/extractors/art-festivals/extract.py fetch <cache-dir>   # query the sources (slow, polite)
    python3 tools/extractors/art-festivals/extract.py build <cache-dir>   # write data/art-festivals/

Art events are Wikidata items that are an instance of biennale (Q182683), triennale (Q389581), art fair (Q1792535),
art book fair (Q55604238), periodical exhibition (Q18560545) or contemporary arts festival (Q124312699), plus a short
list of well-known events Wikidata files under other classes (EXTRA). Single editions are left out, and so are items
these classes catch that are not art events (motor shows, conferences, music festivals: see NOT_ART).
Wikidata is CC0. Descriptions quoted from Wikipedia are CC BY-SA and are linked to their article.
Logos and images come only from Wikimedia Commons and keep their own licence, which is stored with each one.
Ported from FilmFest Guide's world-festivals extractor.
"""
import collections, html, json, os, re, sys, time, urllib.parse, urllib.request

SHARD = 'data/art-festivals'
UA = {'User-Agent': 'artfest-guide-data/1.0 (open data project; github.com/omshivaprakash/artfest-guide)'}
CLASSES = 'wd:Q182683 wd:Q389581 wd:Q1792535 wd:Q55604238 wd:Q18560545 wd:Q124312699'
# Well-known art events that Wikidata files only as "art exhibition", "arts festival" or "festival".
EXTRA = 'wd:Q72823 wd:Q4264999 wd:Q96405323 wd:Q6349943 wd:Q5268710 wd:Q19543952 wd:Q120354640 wd:Q110893677 wd:Q318027 wd:Q11256639'
# Items the classes catch that are not art events. Matched against name, description and classes.
NOT_ART = re.compile(r'motor|auto ?show|air ?show|aerospace|cancer|oncolog|conference|congress|bar ?camp|music|folk|bagpipe|vocal|theat|dance|concert|enigmat|entertainment management|\bzine', re.I)
MIDDLE_EAST = {'Iran', 'Iraq', 'Israel', 'Jordan', 'Kuwait', 'Lebanon', 'Oman', 'Qatar', 'Saudi Arabia', 'Syria', 'United Arab Emirates', 'Yemen', 'Bahrain', 'State of Palestine', 'Palestine'}
NORTH = {'United States', 'Canada', 'Greenland'}
EXTRA_REGION = {'Hong Kong': 'Asia', 'Taiwan': 'Asia', 'Macau': 'Asia', 'Kosovo': 'Europe', 'Kingdom of the Netherlands': 'Europe', 'Puerto Rico': 'Latin America', 'Soviet Union': 'Europe', 'Yugoslavia': 'Europe', 'Czechoslovakia': 'Europe', 'West Germany': 'Europe', 'East Germany': 'Europe'}


def get(url, data=None, tries=6):
    for attempt in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, data=data, headers={**UA, 'Accept': 'application/json, application/sparql-results+json'}), timeout=90).read()
        except Exception as error:  # 429 and timeouts: back off and retry
            print('retry', url[:80], error, file=sys.stderr)
            time.sleep(5 * (attempt + 1))
    return None


def sparql(query):
    body = get('https://query.wikidata.org/sparql', urllib.parse.urlencode({'query': query}).encode())
    return json.loads(body)['results']['bindings'] if body else []


def value(binding, key):
    return binding.get(key, {}).get('value')


def fetch_kinds(cache, keys=None):
    keys = keys or sorted(json.load(open(f'{cache}/ids.json')))
    kinds = []
    for i in range(0, len(keys), 400):
        values = ' '.join('wd:' + key for key in keys[i:i + 400])
        kinds += sparql(f'''SELECT ?f ?kLabel WHERE {{ VALUES ?f {{ {values} }} {{ ?f wdt:P31 ?k }} UNION {{ ?f wdt:P136 ?k }}
          SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en". }} }}''')
        time.sleep(0.5)
    json.dump(kinds, open(f'{cache}/kinds.json', 'w'))


def fetch_years(cache, keys=None):
    """Founding-year fallbacks (start time, official opening, the date of an edition numbered 1) and the year a festival ended."""
    keys = keys or sorted(json.load(open(f'{cache}/ids.json')))
    years = []
    for i in range(0, len(keys), 300):
        values = ' '.join('wd:' + key for key in keys[i:i + 300])
        years += sparql(f'''SELECT ?f (MIN(YEAR(?s)) AS ?start) (MIN(YEAR(?e1)) AS ?first) (MAX(YEAR(?d)) AS ?ended) WHERE {{ VALUES ?f {{ {values} }}
          OPTIONAL {{ ?f wdt:P580|wdt:P1619 ?s }}
          OPTIONAL {{ ?ed p:P179|p:P361 ?st . ?st ps:P179|ps:P361 ?f ; pq:P1545 "1" . ?ed wdt:P585|wdt:P580|wdt:P571 ?e1 }}
          OPTIONAL {{ ?f wdt:P576|wdt:P582|wdt:P3999 ?d }} }} GROUP BY ?f''')
        time.sleep(0.5)
    json.dump(years, open(f'{cache}/years.json', 'w'))


def fetch_states(cache, keys=None):
    """State or province: the current first-level division (Q10864048) of the festival's country that holds its place."""
    keys = keys or sorted(json.load(open(f'{cache}/ids.json')))
    states = []
    for i in range(0, len(keys), 300):
        values = ' '.join('wd:' + key for key in keys[i:i + 300])
        # The state's own country is checked in build(); joining on it here makes Wikidata time out.
        states += sparql(f'''SELECT ?f ?stateLabel ?scLabel WHERE {{ VALUES ?f {{ {values} }} ?f wdt:P276|wdt:P131|wdt:P159 ?place .
          ?place wdt:P131* ?state . ?state wdt:P31/wdt:P279* wd:Q10864048 . OPTIONAL {{ ?state wdt:P17 ?sc }} FILTER NOT EXISTS {{ ?state wdt:P576 [] }}
          SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en". }} }}''')
        time.sleep(0.5)
    json.dump(states, open(f'{cache}/states.json', 'w'))


def fetch(cache):
    os.makedirs(cache, exist_ok=True)
    ids = {value(b, 'f').rsplit('/', 1)[1]: int(value(b, 'links')) for b in sparql(
        f'SELECT ?f ?links WHERE {{ {{ VALUES ?c {{ {CLASSES} }} ?f wdt:P31 ?c . }} UNION {{ VALUES ?f {{ {EXTRA} }} }} '
        f'FILTER NOT EXISTS {{ ?f wdt:P31 wd:Q27968055 }} FILTER NOT EXISTS {{ ?f wdt:P31 wd:Q109301270 }} '
        f'FILTER NOT EXISTS {{ ?f wdt:P179 [] }} FILTER NOT EXISTS {{ ?f wdt:P393 [] }} ?f wikibase:sitelinks ?links . }}')}
    json.dump(ids, open(f'{cache}/ids.json', 'w'))
    details, wiki, keys = [], {}, sorted(ids)
    for i in range(0, len(keys), 300):
        values = ' '.join('wd:' + key for key in keys[i:i + 300])
        details += sparql(f'''SELECT ?f ?fLabel ?fDescription ?countryLabel ?pcountryLabel ?placeLabel ?c1 ?c2 ?web ?logo ?inception WHERE {{
          VALUES ?f {{ {values} }}
          OPTIONAL {{ ?f wdt:P17 ?country }}
          OPTIONAL {{ ?f wdt:P276|wdt:P131|wdt:P159 ?place . OPTIONAL {{ ?place wdt:P625 ?c2 }} OPTIONAL {{ ?place wdt:P17 ?pcountry }} }}
          OPTIONAL {{ ?f wdt:P625 ?c1 }} OPTIONAL {{ ?f wdt:P856 ?web }} OPTIONAL {{ ?f wdt:P154 ?logo }} OPTIONAL {{ ?f wdt:P571 ?inception }}
          SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en,mul,fr,es,de,it,pt,hi,ru,ja,zh". }} }}''')
        for b in sparql(f'SELECT ?f ?t WHERE {{ VALUES ?f {{ {values} }} ?a schema:about ?f ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?t . }}'):
            wiki[value(b, 'f').rsplit('/', 1)[1]] = value(b, 't')
        time.sleep(0.5)
    json.dump(details, open(f'{cache}/details.json', 'w'))
    fetch_states(cache, keys)
    fetch_kinds(cache, keys)
    fetch_years(cache, keys)
    json.dump(wiki, open(f'{cache}/enwiki.json', 'w'))
    json.dump(sparql('SELECT ?l ?c WHERE { ?k wdt:P31 wd:Q6256 ; wdt:P625 ?c ; rdfs:label ?l . FILTER(LANG(?l)="en") }'), open(f'{cache}/countries.json', 'w'))
    json.dump(sparql('SELECT ?l ?contLabel WHERE { ?k wdt:P31 wd:Q6256 ; wdt:P30 ?cont ; rdfs:label ?l . FILTER(LANG(?l)="en") SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }'), open(f'{cache}/continents.json', 'w'))

    # Wikipedia: opening sentences and the page image, 20 titles per request.
    by_title, info = {t: q for q, t in wiki.items()}, {}
    titles = list(by_title)
    for i in range(0, len(titles), 20):
        body = get('https://en.wikipedia.org/w/api.php?' + urllib.parse.urlencode(dict(action='query', prop='pageimages|extracts', exintro=1, explaintext=1, exsentences=2, piprop='name', redirects=1, format='json', formatversion=2, titles='|'.join(titles[i:i + 20]))))
        query = json.loads(body).get('query', {}) if body else {}
        renamed = {x['to']: x['from'] for x in query.get('normalized', []) + query.get('redirects', [])}
        for page in query.get('pages', []):
            title = page.get('title')
            original = renamed.get(renamed.get(title, title), renamed.get(title, title))
            qid = by_title.get(original) or by_title.get(title)
            if qid:
                info[qid] = {'extract': page.get('extract'), 'image': page.get('pageimage'), 'title': title}
        time.sleep(1)
    json.dump(info, open(f'{cache}/wpinfo.json', 'w'))

    # Commons: licence, author and a 250px thumbnail for each logo or page image. Files that are not on Commons are skipped.
    logos = {}
    for b in details:
        qid, logo = value(b, 'f').rsplit('/', 1)[1], value(b, 'logo')
        if logo:
            logos.setdefault(qid, urllib.parse.unquote(logo.rsplit('/', 1)[1]).replace('_', ' '))
    for qid, page in info.items():
        if page.get('image'):
            logos.setdefault(qid, page['image'].replace('_', ' '))
    files, meta = sorted(set(logos.values())), {}
    for i in range(0, len(files), 40):
        body = get('https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(dict(action='query', prop='imageinfo', iiprop='url|extmetadata|mime', iiurlwidth=250, iiextmetadatafilter='LicenseShortName|LicenseUrl|Artist', format='json', formatversion=2, titles='|'.join('File:' + f for f in files[i:i + 40]))))
        for page in (json.loads(body).get('query', {}).get('pages', []) if body else []):
            if page.get('imageinfo'):
                ii, m = page['imageinfo'][0], page['imageinfo'][0].get('extmetadata', {})
                meta[page['title'][5:]] = {'thumb': ii.get('thumburl'), 'page': ii.get('descriptionurl'), 'mime': ii.get('mime'),
                                           'license': m.get('LicenseShortName', {}).get('value'), 'licenseUrl': m.get('LicenseUrl', {}).get('value'), 'artist': m.get('Artist', {}).get('value')}
        time.sleep(1)
    json.dump({'want': logos, 'meta': meta}, open(f'{cache}/images.json', 'w'))
    os.makedirs(f'{cache}/img', exist_ok=True)
    budget = 60  # new logos per run; Commons rate-limits image downloads, so the rest wait for next week
    for qid, name in logos.items():
        m, out = meta.get(name), f'{cache}/img/{qid}.bin'
        if not m or not m.get('thumb') or not m.get('license') or not m['mime'].startswith('image/') or os.path.exists(out) or os.path.exists(f'{SHARD}/logos/{qid}.webp'):
            continue
        if budget <= 0:
            break
        budget -= 1
        data = get(m['thumb'].split('?')[0].replace('thumb.wikimedia.org', 'upload.wikimedia.org'), tries=2)
        if data:
            open(out, 'wb').write(data)
        time.sleep(2)


def point(text):
    match = re.match(r'Point\(([-\d.eE]+) ([-\d.eE]+)\)', text or '')
    return [round(float(match[1]), 3), round(float(match[2]), 3)] if match else None


def plain(text):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', text or ''))).strip()


# Event types from Wikidata classes and genres plus words in the name and description.
TYPES = [
    ('Biennale', r'bienn|bienal|biënnale|biennal'),
    ('Triennale', r'trienn|trienal'),
    ('Art fair', r'art fair|kunstmesse|art book fair|\bfair\b|foire|feria'),
    ('Contemporary art', r'contemporary'),
    ('Architecture and design', r'architect|urbanis|design|interior'),
    ('Photography', r'photo|image|fotogra'),
    ('Digital and media art', r'digital|media art|new media|video|electronic|light art|sound art'),
    ('Sculpture and land art', r'sculpt|land art|public art|skulptur'),
    ('Prints, posters and graphics', r'print|poster|graphic|plakat|engrav'),
    ('Craft, textile and ceramics', r'craft|textile|tapestr|ceramic|quilt|glass'),
    ('Women artists', r'women|woman|female|femin'),
    ('Performance', r'performance|action art|performa\b'),
    ('Painting and drawing', r'painting|drawing|watercolou?r'),
]


def every_of(row, kinds):
    """How often it is held, in years, from its classes, name and description. None when nothing says."""
    text = ' '.join([row['name'], row.get('desc', '')] + kinds).lower()
    for years, pattern in ((10, r'decenn|every ten years'), (5, r'quinquenn|every five years|documenta'), (4, r'quadrenn'), (3, r'trienn|trienal'), (2, r'bienn|bienal|biënnale|biennal'), (1, r'annual|yearly|art fair|art book fair|\bfair\b')):
        if re.search(pattern, text):
            return years
    return None


assert every_of({'name': 'Gwangju Biennale'}, []) == 2 and every_of({'name': 'Art Basel', 'desc': 'Swiss annual art fair'}, []) == 1


def to_webp(source, target):
    """Flatten onto white and shrink to fit 160 px. Skips files Pillow cannot read."""
    try:
        from PIL import Image
        with Image.open(source) as image:
            image = image.convert('RGBA')
            flat = Image.new('RGB', image.size, 'white')
            flat.paste(image, mask=image.getchannel('A'))
            flat.thumbnail((160, 160))
            flat.save(target, 'WEBP', quality=78)
    except Exception as error:
        print('skip logo', source, error, file=sys.stderr)


def infer_places(rows):
    """Fill state (and city) from a city or state named in the festival's own name or description, using places other festivals in the same country already have."""
    votes = collections.defaultdict(collections.Counter)
    states = collections.defaultdict(set)
    for row in rows:
        if row.get('state'):
            states[row['country']].add(row['state'])
            if row.get('city') and row['city'] != row['state']:
                votes[(row['country'], row['city'])][row['state']] += 1
    cities = collections.defaultdict(dict)
    for (country, city), counter in votes.items():
        state, count = counter.most_common(1)[0]
        if len(city) > 3 and count >= 2 and count >= 0.8 * sum(counter.values()):
            cities[country][city] = state
    found = 0
    for row in rows:
        if row.get('state'):
            continue
        text = row['name'] + ' ' + row.get('desc', '')
        named = lambda place: re.search(r'(?<!\w)' + re.escape(place) + r'(?!\w)', text)
        by_city = {city: state for city, state in cities[row['country']].items() if named(city)}
        hits = set(by_city.values()) | {state for state in states[row['country']] if named(state)}
        if len(hits) == 1:
            row['state'] = hits.pop()
            if not row.get('city') and len(by_city) == 1:
                row['city'] = next(iter(by_city))
            found += 1
    return found


STATE_NAMES = {'National Capital Territory of Delhi': 'Delhi'}  # the name people search for


# Hand corrections to Wikidata: ('defunct' | 'hiatus', year it stopped), or None for an event Wikidata wrongly marks as ended.
STATUS = {
    'Q262478': ('defunct', 1880),  # Paris Salon: Wikidata's description says 1667 to 1880, but no end date is recorded
}


def founded_in(text):
    """A founding year stated in a Wikipedia intro ("established in 1985"), else None."""
    found = re.search(r'\b(?:founded|established|first held|inaugurated|launched|created|started|began)\b[^.]{0,30}?\bin (1[89]\d\d|20\d\d)\b', text or '', re.I)
    return int(found[1]) if found else None


assert founded_in('It was founded in 1985 by X.') == 1985 and founded_in('It was established by the city in 2003.') == 2003
assert founded_in('It has been held in Goa since 2004.') is None


def add_years(rows, years, about):
    """Backfill since (start time, edition 1, the Wikipedia intro) and set status for ended festivals."""
    now = int(time.strftime('%Y'))
    by_id = {value(b, 'f').rsplit('/', 1)[1]: b for b in years}
    for row in rows:
        b = by_id.get(row['id'], {})
        if not row.get('since'):
            year = next((int(value(b, k)) for k in ('start', 'first') if value(b, k)), None) or founded_in(about.get(row['id']))
            if year and 1700 <= year <= now:
                row['since'] = year
        ended = value(b, 'ended')
        if ended and int(ended) <= now:
            row['status'], row['ended'] = 'defunct', int(ended)
        if row['id'] in STATUS:
            row.pop('status', None), row.pop('ended', None)
            if STATUS[row['id']]:
                row['status'], row['ended'] = STATUS[row['id']]


def types_of(row, kinds):
    text = ' '.join([row['name'], row.get('desc', '')] + kinds).lower()
    return [name for name, pattern in TYPES if re.search(pattern, text, re.I)]


FORMER = {'Czechoslovakia', 'Soviet Union', 'Yugoslavia', 'West Germany', 'East Germany', 'Socialist Federal Republic of Yugoslavia', 'Kingdom of Italy', 'Russian Empire', 'Serbia and Montenegro'}


def build(cache, root=None):
    root = root or SHARD
    ids = json.load(open(f'{cache}/ids.json'))
    wp = json.load(open(f'{cache}/wpinfo.json'))
    wiki = json.load(open(f'{cache}/enwiki.json'))
    images = json.load(open(f'{cache}/images.json'))
    centres = {value(b, 'l'): point(value(b, 'c')) for b in json.load(open(f'{cache}/countries.json'))}
    continents = {}
    for b in json.load(open(f'{cache}/continents.json')):
        continents.setdefault(value(b, 'l'), []).append(value(b, 'contLabel'))

    def region(country):
        if country == 'India':
            return 'India'
        if country in EXTRA_REGION:
            return EXTRA_REGION[country]
        if country in MIDDLE_EAST:
            return 'Middle East'
        found = continents.get(country, [])
        for preferred in ('Europe', 'Africa', 'South America', 'North America', 'Asia', 'Indian subcontinent', 'Oceania', 'Insular Oceania', 'Eurasia'):
            if preferred in found:
                return {'South America': 'Latin America', 'North America': 'North America' if country in NORTH else 'Latin America',
                        'Indian subcontinent': 'Asia', 'Insular Oceania': 'Oceania', 'Eurasia': 'Europe'}.get(preferred, preferred)
        return 'Other'

    kinds = collections.defaultdict(list)
    for b in json.load(open(f'{cache}/kinds.json')):
        kinds[value(b, 'f').rsplit('/', 1)[1]].append(value(b, 'kLabel') or '')
    states = collections.defaultdict(set)
    if os.path.exists(f'{cache}/states.json'):
        for b in json.load(open(f'{cache}/states.json')):
            label = value(b, 'stateLabel')
            if label and not re.fullmatch(r'Q\d+', label):
                states[value(b, 'f').rsplit('/', 1)[1]].add((label, value(b, 'scLabel')))
    festivals = {}
    # Sorted so that festivals with several places or countries pick the same one on every run.
    for b in sorted(json.load(open(f'{cache}/details.json')), key=lambda b: json.dumps(b, sort_keys=True)):
        qid = value(b, 'f').rsplit('/', 1)[1]
        row = festivals.setdefault(qid, {'id': qid})
        for key, field in (('name', 'fLabel'), ('desc', 'fDescription'), ('country', 'countryLabel'), ('city', 'placeLabel'), ('url', 'web')):
            text = value(b, field)
            if text and not re.fullmatch(r'Q\d+', text):
                if key == 'country' and row.get('country') in FORMER:
                    row['country'] = text  # prefer the present-day country
                row.setdefault(key, text)
        if not row.get('country') and value(b, 'pcountryLabel') and not re.fullmatch(r'Q\d+', value(b, 'pcountryLabel')):
            row['country'] = value(b, 'pcountryLabel')  # Wikidata often gives only the venue's country
        row.setdefault('ll', point(value(b, 'c1')) or point(value(b, 'c2')))
        year = re.match(r'-?\d+', value(b, 'inception') or '')
        if year:
            row.setdefault('since', int(year[0]))

    out_dir = os.path.join(root, 'logos')
    os.makedirs(out_dir, exist_ok=True)
    result = []
    for qid, row in festivals.items():
        if not row.get('name') or not row.get('country') or re.fullmatch(r'Q\d+', row['name']):
            continue
        if NOT_ART.search(' '.join([row['name'], row.get('desc', '')] + kinds[qid])) and f'wd:{qid}' not in EXTRA.split():
            continue
        if re.search(r'\b\d+(st|nd|rd|th)\b|\b(1[89]|20)\d\d\b|\s\d{1,2}$|^[IVXL]+ ', row['name']):
            continue  # a single edition ("14th Dakar Biennale", "Malta Biennale 2024", "Manifesta 11", "VI International Biennial")
        if not row.get('ll'):
            if not centres.get(row['country']):
                continue
            row['ll'], row['approx'] = centres[row['country']], True  # placed at the country centre
        if not row['ll']:
            del row['ll']
        row['region'] = region(row['country'])
        if row.get('city') == row['country']:
            del row['city']  # Wikidata often gives the country as the place
        names = {label for label, country in states[qid] if country == row['country'] and label != row['country']}  # Georgia the country also matches as its own "state"
        if names:
            row['state'] = min(names, key=lambda name: (len(name), name))
            row['state'] = STATE_NAMES.get(row['state'], row['state'])  # several matches are usually a region and its province; the short name reads best
        found = types_of(row, kinds[qid])
        if found:
            row['types'] = found
        every = every_of(row, kinds[qid])
        if every:
            row['every'] = every
        row['links'] = ids.get(qid, 0)
        page = wp.get(qid, {})
        if page.get('title') and page['title'] in (row.get('city'), row['country']):
            pass  # the sitelink redirects to the host city's article (Tbilisi IFF), which is not about the festival
        elif page.get('extract'):
            row['about'] = page['extract'].strip()
            row['wiki'] = 'https://en.wikipedia.org/wiki/' + urllib.parse.quote((page.get('title') or wiki[qid]).replace(' ', '_'))
        elif qid in wiki:
            row['wiki'] = 'https://en.wikipedia.org/wiki/' + urllib.parse.quote(wiki[qid].replace(' ', '_'))
        name = images['want'].get(qid)
        meta = images['meta'].get(name or '')
        source = f'{cache}/img/{qid}.bin'
        target = os.path.join(out_dir, f'{qid}.webp')
        if meta and meta.get('license') and (os.path.exists(source) or os.path.exists(target)):
            if not os.path.exists(target):
                to_webp(source, target)
            if os.path.exists(target):
                row['logo'] = {'file': f'{SHARD}/logos/{qid}.webp', 'source': meta['page'], 'credit': plain(meta.get('artist')) or 'Wikimedia Commons', 'license': meta['license'], 'licenseUrl': meta.get('licenseUrl')}
        result.append(row)
    infer_places(result)
    old = os.path.join(root, 'about.json')
    about = {**(json.load(open(old)) if os.path.exists(old) else {}), **{row['id']: row['about'] for row in result if 'about' in row}}
    add_years(result, json.load(open(f'{cache}/years.json')) if os.path.exists(f'{cache}/years.json') else [], about)
    result.sort(key=lambda r: (-r['links'], r['name']))
    # A scheduled run that lost batches to rate limits must not shrink the published list.
    previous = os.path.join(root, 'festivals.json')
    if os.path.exists(previous):
        before = len(json.load(open(previous))['festivals'])
        if len(result) < before * 0.95:
            sys.exit(f'Refusing to write {len(result)} festivals over {before}: the fetch looks incomplete')
    # Descriptions load only when a festival is opened, which keeps the list and maps light.
    about = {row['id']: row.pop('about') for row in result if 'about' in row}
    # Keep last run's description where Wikipedia rate-limited this one.
    old_about = os.path.join(root, 'about.json')
    if os.path.exists(old_about):
        for qid, text in json.load(open(old_about)).items():
            if qid != 'count' and qid not in about and any(row['id'] == qid for row in result):
                about[qid] = text
    about = dict(sorted(about.items()))
    about['count'] = 0  # counted in festivals.json
    with open(os.path.join(root, 'about.json'), 'w') as handle:
        json.dump(about, handle, ensure_ascii=False, separators=(',', ':'))
    with open(os.path.join(root, 'festivals.json'), 'w') as handle:
        json.dump({'source': 'Wikidata (CC0), English Wikipedia (CC BY-SA 4.0) and Wikimedia Commons', 'retrieved': time.strftime('%Y-%m-%d'), 'count': len(result), 'festivals': result}, handle, ensure_ascii=False, separators=(',', ':'))
    print(len(result), 'festivals,', sum('logo' in r for r in result), 'with images')


if __name__ == '__main__':
    if len(sys.argv) > 2:
        {'fetch': fetch, 'kinds': fetch_kinds, 'states': fetch_states, 'years': fetch_years, 'build': build}[sys.argv[1]](sys.argv[2])
    else:
        cache = sys.argv[1] if len(sys.argv) > 1 else '.cache/art-festivals'
        os.makedirs(cache, exist_ok=True)
        fetch(cache)
        build(cache)
