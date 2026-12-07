// ArtFest Guide: the FilmFest Guide shell for art biennales, triennials and fairs. Plain files, no build step.
const byId = id => document.getElementById(id);
const search = byId('search');
const facet = byId('facet');
const kind = byId('kind');
const [country, state, city] = ['country', 'state', 'city'].map(byId);
const detail = byId('detail');
const content = byId('detail-content');
const results = byId('results');

const festivalTabs = { discover: 'Discover', editions: 'Editions', artists: 'Artists', curators: 'Curators' };
const homeTabs = { overview: 'Overview', now: 'On now', festivals: 'In the guide', explore: 'Explore', numbers: 'Numbers', notable: 'Notable events', data: 'Data' };
const exploreTabs = { map: 'Map', calendar: 'Calendar', curators: 'Curators', artists: 'Artists', world: 'World events', past: 'No longer held' };
const listViews = ['editions', 'artists', 'curators', 'world', 'past'];
const UNTYPED = 'No type recorded';

const regionOf = record => (record.country === 'India' ? 'India' : record.region);
const cityOf = record => (record.city !== record.state ? record.city : '');
const placeOf = record => unique([record.city, record.state, record.country].filter(Boolean)).join(', ');
const isHeld = record => !['defunct', 'hiatus'].includes(record.status);
const statusText = record => ({ defunct: `No longer held${record.ended ? ` (ended ${record.ended})` : ''}`, hiatus: `On hiatus${record.ended ? ` since ${record.ended}` : ''}` })[record.status];
const everyText = record => ({ 1: 'Held every year', 2: 'Held every two years', 3: 'Held every three years', 4: 'Held every four years', 5: 'Held every five years', 10: 'Held every ten years' })[record.every] || '';
const lifespan = record => (record.since && record.ended ? (record.since === record.ended ? String(record.since) : `${record.since}–${record.ended}`) : record.ended ? `ended ${record.ended}` : '');
const shortName = record => record.short || record.name;
let festivalId = '';
let view = 'home';
let homeTab = 'overview';

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function button(text, className, action) {
  const node = element('button', text, className);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}
function source(url, label) {
  const link = element('a', label, 'source');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}
function options(select, values, defaultLabel) {
  const previous = select.value;
  select.replaceChildren(new Option(defaultLabel, ''), ...values.map(([value, label]) => new Option(label, value)));
  select.value = values.some(([value]) => String(value) === previous) ? previous : '';
}
const unique = values => [...new Set(values)];
const normalize = value => String(value).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const number = value => value.toLocaleString('en-IN');
const initials = name => name.split(/\s+/).slice(0, 2).map(part => part[0]).join('');
const plural = (count, word) => `${number(count)} ${word}${count === 1 ? '' : 's'}`;
const capital = text => (text ? text.charAt(0).toUpperCase() + text.slice(1) : '');
function thumbnail(fallback, photo, className = 'thumbnail') {
  const frame = element('span', fallback, className);
  if (photo?.file) {
    const img = element('img');
    img.src = photo.file;
    img.alt = '';
    img.loading = 'lazy';
    img.addEventListener('error', () => img.remove());
    frame.textContent = '';
    frame.append(img);
  }
  return frame;
}

async function start() {
  const optional = url => fetch(url).then(reply => (reply.ok ? reply.json() : null)).catch(() => null);
  const [list, editionData, hand] = await Promise.all([fetch('data/art-festivals/festivals.json').then(reply => reply.json()), optional('data/editions/editions.json'), optional('data/hand/hand.json')]);
  const records = list.festivals;
  // Hand overlay: corrects or adds to a Wikidata record by id, or adds a whole record Wikidata lacks.
  for (const [id, fields] of Object.entries(hand?.festivals || {})) {
    const known = records.find(record => record.id === id);
    if (known) Object.assign(known, fields);
    else records.push({ id, links: 0, ...fields, hand: true });
  }
  const people = editionData?.people || {};
  for (const record of records) {
    [record.lon, record.lat] = record.ll || [0, 0];
    record.editions = editionData?.festivals?.[record.id] || [];
  }
  const festivalMap = new Map(records.map(record => [record.id, record]));
  const guide = (hand?.guide || []).map(id => festivalMap.get(id)).filter(Boolean);
  const regions = unique(records.map(regionOf)).filter(Boolean).sort();

  // People: every curator and artist credit, per edition.
  const credits = new Map();  // person id -> [{ record, edition, role }]
  for (const record of records) for (const edition of record.editions) for (const [role, key] of [['Curator', 'curators'], ['Artist', 'artists']]) {
    for (const pid of edition[key] || []) {
      if (!credits.has(pid)) credits.set(pid, []);
      credits.get(pid).push({ record, edition, role });
    }
  }
  const personName = pid => people[pid]?.name || pid;
  const editionLabel = (record, edition) => `${shortName(record)} ${edition.year}`;

  let calendar;
  function calendarEntries() {
    calendar ||= records.filter(isHeld).map(record => ({ record, guide: guide.includes(record), when: festivalWhen(record) })).filter(entry => entry.when);
    return calendar;
  }
  const whenOf = record => calendarEntries().find(entry => entry.record === record)?.when;
  const whenBadge = when => element('span', when.text, `when ${when.status}`);
  const openRecord = record => (record.editions.length || guide.includes(record) ? go(record.id, 'discover') : showWorld(record));
  function whenChip(entry) {
    const chip = button('', `wchip ${entry.when.status}`, () => openRecord(entry.record));
    chip.append(element('b', shortName(entry.record)), element('span', entry.when.brief));
    chip.title = `${entry.record.name} · ${entry.when.text}`;
    return chip;
  }
  // Within a group, sure dates and guide events first, then the best known (most Wikipedia languages).
  const rank = (a, b) => b.when.sure - a.when.sure || Boolean(b.guide) - Boolean(a.guide) || (b.record.links || 0) - (a.record.links || 0);
  const onNow = () => calendarEntries().filter(entry => ['now', 'month'].includes(entry.when.status)).sort(rank);
  const comingNext = () => calendarEntries().filter(entry => entry.when.status === 'next').sort((a, b) => a.when.start - b.when.start || rank(a, b));
  const panel = (heading, ...children) => {
    const box = element('div', '', 'panel');
    box.append(element('h5', heading), ...children);
    return box;
  };
  function renderCalendar() {
    const today = new Date();
    byId('cal-sub').textContent = `As of ${today.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}. Exact dates appear only where Wikidata records an edition’s days. “Usually” and “expected” come from past editions and how often an event is held, so check its own site before you travel.`;
    const recent = calendarEntries().filter(entry => entry.when.status === 'over' && today - entry.when.end < 60 * 864e5).sort((a, b) => b.when.end - a.when.end);
    const summary = [['Happening now', onNow(), 'Nothing on record for today.'], ['Coming next', comingNext(), 'Nothing on record yet.'], ['Just finished', recent, 'Nothing in the last two months.']].map(([heading, entries, empty]) => {
      const box = panel(heading, ...(entries.length ? [element('div', '', 'wchips')] : [element('p', empty, 'meta')]));
      box.querySelector('.wchips')?.append(...entries.slice(0, 8).map(whenChip));
      return box;
    });
    byId('cal-summary').replaceChildren(...summary);
    // Twelve months from this one; each event sits in the month its next (or current) run starts.
    const first = new Date(today.getFullYear(), today.getMonth(), 1);
    const months = Array.from({ length: 12 }, (_, index) => new Date(first.getFullYear(), first.getMonth() + index, 1));
    const key = date => date.getFullYear() * 12 + date.getMonth();
    const byMonth = new Map(months.map(date => [key(date), []]));
    for (const entry of calendarEntries()) byMonth.get(key(['now', 'month'].includes(entry.when.status) ? today : entry.when.start))?.push(entry);
    byId('cal-months').replaceChildren(...months.map(date => {
      const entries = byMonth.get(key(date)).sort(rank);
      const box = panel(`${MONTHS[date.getMonth()]} ${date.getFullYear()} · ${number(entries.length)}`);
      if (key(date) === key(today)) box.classList.add('current');
      const rows = entries.slice(0, 12).map(entry => {
        const row = button('', 'crow', () => openRecord(entry.record));
        row.append(element('b', shortName(entry.record)), element('span', entry.when.status === 'month' ? 'likely on now' : entry.when.sure ? entry.when.brief : 'dates TBC', `when ${entry.when.status}`));
        row.title = `${entry.record.name} · ${entry.when.text}`;
        return row;
      });
      box.append(...(rows.length ? rows : [element('p', 'No events on record.', 'meta')]));
      if (entries.length > 12) box.append(element('p', `and ${number(entries.length - 12)} more`, 'meta'));
      return box;
    }));
  }

  const previous = byId('previous');
  const next = byId('next');
  let items = [];
  let page = 0;
  let pageCount = 1;

  // Event chips, like the LitFest Guide strip.
  const chips = [null, ...guide].map(record => {
    const chip = button(record ? shortName(record) : 'All', 'fchip', () => go(record?.id || '', record ? 'discover' : 'home'));
    if (record?.logo) {
      const img = element('img');
      img.src = record.logo.file;
      img.alt = '';
      chip.prepend(img);
    }
    if (record) chip.title = record.name;
    return chip;
  });
  byId('festival-strip').append(...chips);

  // Make strips that scroll look like it: data-more names the cut-off edges (CSS fades them), and sideways strips get ‹ › buttons.
  function hintScroll(strip, vertical) {
    const arrows = vertical ? [] : [-1, 1].map(step => {
      const arrow = button(step < 0 ? '‹' : '›', `more ${step < 0 ? 'prev' : 'next'}`, () => strip.scrollBy({ left: step * strip.clientWidth * 0.7, behavior: 'smooth' }));
      arrow.tabIndex = -1;
      arrow.setAttribute('aria-hidden', 'true');
      return arrow;
    });
    const update = () => {
      if (arrows.length && !strip.contains(arrows[0])) strip.prepend(arrows[0]), strip.append(arrows[1]);
      strip.dataset.more = vertical
        ? (strip.scrollTop + strip.clientHeight < strip.scrollHeight - 2 ? 'down' : '')
        : [strip.scrollLeft > 2 && 'left', strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 2 && 'right'].filter(Boolean).join(' ');
    };
    strip.addEventListener('scroll', update, { passive: true });
    if (!vertical) strip.addEventListener('focusin', event => event.target.matches(':focus-visible') && event.target.scrollIntoView({ block: 'nearest', inline: 'center' }));
    new ResizeObserver(update).observe(strip);
    new MutationObserver(update).observe(strip, { childList: true, subtree: true, characterData: true, attributeFilter: ['hidden'] });
    update();
  }
  hintScroll(byId('festival-strip'));
  hintScroll(byId('tabs'));
  hintScroll(byId('past-types'));
  hintScroll(document.querySelector('#home .body'), true);

  // Detail sheet
  function open(title, category) {
    const heading = element('h2', title);
    heading.id = 'detail-title';
    content.replaceChildren(element('p', category, 'tag'), heading);
    if (!detail.open) detail.showModal();
    detail.scrollTop = 0;
  }
  function listIn(heading, values) {
    if (!values.length) return;
    const ul = element('ul');
    for (const value of values) {
      const li = element('li');
      li.append(value);
      ul.append(li);
    }
    content.append(element('h3', heading), ul);
  }
  const wikidata = id => source(`https://www.wikidata.org/wiki/${id}`, 'Wikidata');
  const personButton = pid => button(personName(pid), 'credit-link', () => showPerson(pid));
  function editionDates(edition) {
    if (edition.start && edition.end) return `${edition.start} to ${edition.end}`;
    return edition.start ? `from ${edition.start}` : '';
  }
  function showEdition(record, edition) {
    open(edition.name, `${record.name} · ${edition.year}`);
    content.append(element('p', [edition.number && `Edition ${edition.number}`, editionDates(edition), placeOf(record)].filter(Boolean).join(' · '), 'meta'));
    const row = (heading, ids) => {
      if (!ids?.length) return;
      const p = element('p');
      ids.forEach((pid, index) => p.append(index ? ', ' : '', personButton(pid)));
      content.append(element('h3', `${heading} · ${number(ids.length)}`), p);
    };
    row('Curators', edition.curators);
    row('Artists', edition.artists);
    if (!edition.curators && !edition.artists) content.append(element('p', 'No curators or artists recorded on Wikidata for this edition yet.', 'meta'));
    listIn('Sources', [edition.wiki && source(edition.wiki, 'Wikipedia'), wikidata(edition.id)].filter(Boolean));
  }
  function showPerson(pid) {
    const list_ = credits.get(pid) || [];
    const roles = unique(list_.map(entry => entry.role));
    open(personName(pid), [roles.join(' · '), people[pid]?.country].filter(Boolean).join(' · '));
    listIn('Editions', list_.sort((a, b) => b.edition.year - a.edition.year).map(entry => {
      const row = element('span');
      row.append(button(editionLabel(entry.record, entry.edition), 'credit-link', () => showEdition(entry.record, entry.edition)), ` · ${entry.role}`);
      return row;
    }));
    listIn('Sources', [wikidata(pid)]);
  }
  function showWorld(record) {
    open(record.name, `${regionOf(record)} · ${isHeld(record) ? guide.includes(record) ? 'In the guide' : 'Listed' : 'No longer held'}`);
    if (record.logo) {
      const img = element('img', '', 'wlogo');
      img.src = record.logo.file;
      img.alt = `${record.name} logo`;
      content.append(img);
    }
    const facts = [placeOf(record) + (record.approx ? ' (map position approximate)' : ''), isHeld(record) ? record.since && `since ${record.since}` : lifespan(record), isHeld(record) && everyText(record), isHeld(record) && record.month && `usually ${record.month}`].filter(Boolean).join(' · ');
    if (record.types) content.append(element('p', `Type: ${record.types.join(', ')}`, 'meta'));
    if (statusText(record)) content.append(element('p', statusText(record), `tag ${record.status}`));
    content.append(element('p', facts, 'meta'));
    const when = isHeld(record) && whenOf(record);
    if (when) content.append(whenBadge(when));
    const about = element('p', record.desc ? `${capital(record.desc)}.` : '');
    content.append(about);
    worldAbout().then(texts => { if (texts[record.id]) about.textContent = texts[record.id]; });
    if (record.editions.length) content.append(button(`See ${number(record.editions.length)} editions, curators and artists ›`, 'btn', () => { detail.close(); go(record.id, 'discover'); }));
    listIn('Sources', [
      record.url && source(record.url, isHeld(record) ? 'Official website' : 'Former website (may be offline)'),
      record.wiki && source(record.wiki, 'Wikipedia'),
      /^Q\d+$/.test(record.id) && wikidata(record.id)
    ].filter(Boolean));
    if (record.logo) {
      const credit = element('p', `Logo: ${record.logo.credit || 'Wikimedia Commons'}, `, 'meta');
      credit.append(source(record.logo.licenseUrl || record.logo.source, record.logo.license || 'see licence'), ' via ', source(record.logo.source, 'Wikimedia Commons'));
      content.append(credit);
    }
  }
  let aboutTexts;
  const worldAbout = () => (aboutTexts ||= optional('data/art-festivals/about.json').then(texts => texts || {}));

  function showAbout() {
    open('About ArtFest Guide', 'About');
    const G = 'https://github.com/omshivaprakash/artfest-guide';
    const about = element('div', '', 'about');
    const section = (heading, ...parts) => {
      const p = element('p');
      for (const part of parts) p.append(Array.isArray(part) ? source(...part) : part);
      about.append(...(heading ? [element('h3', heading)] : []), p);
    };
    section('', `An independent, non-commercial guide to art biennales, triennials and art fairs: ${number(records.length)} events in ${number(unique(records.map(record => record.country)).length)} countries, ${number(records.reduce((sum, record) => sum + record.editions.length, 0))} past editions and ${number(credits.size)} curators and artists on record. It is built for education and research, and is not affiliated with, endorsed by or sponsored by any event.`);
    section('', 'It is a companion to ', ['https://omshivaprakash.github.io/filmfest-guide/', 'FilmFest Guide'], ' and ', ['https://omshivaprakash.github.io/litfest-speaker-guide/', 'LitFest Guide'], ', and is built the same way.');
    section('Where the information comes from', 'The list of events, their places, founding years and editions, and the curators and artists of each edition come from ', ['https://www.wikidata.org/', 'Wikidata'], ', with short descriptions from English Wikipedia and logos from Wikimedia Commons. Indian events, usual months and a few corrections are checked by hand against the events’ own sites. Every record links to its source, and the event’s own site is always the final word.');
    section('What to keep in mind', 'Wikidata is uneven: documenta lists thousands of its artists, while many biennales have no editions recorded at all, and Indian events are thin. A missing curator or artist means only that nobody has recorded it yet. Dates are shown exactly only where Wikidata records the days; otherwise you see the usual months and the year the next edition is expected, from how often the event is held. Maps place an event by one point and are schematic.');
    section('How event types are worked out', 'Types such as biennale, art fair, photography, or architecture and design come from the event’s classes on Wikidata plus words in its name and description, so treat them as a guide. An event can have more than one type.');
    section('Open data', 'The facts and tables here are open data under ', ['https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0'], '. The Wikidata records are CC0 and Wikipedia descriptions are CC BY-SA 4.0. See ', [`${G}/blob/main/LICENSE-DATA.md`, 'the data licence'], '. The code is MIT.');
    section('Logos and images', 'These belong to their owners and are shown only to identify an event. Images from Wikimedia Commons keep their own licence and are credited where they appear.');
    section('Your privacy', 'No account, no tracking, no analytics and no cookies. Pages, data, fonts and images are served from this site, so opening it sends nothing to anyone else.');
    section('Language (beta)', 'Menus, headings and buttons can be shown in Kannada or Hindi. Event names, people’s names, descriptions and data stay as published. These translations are new, so corrections from native speakers are welcome on GitHub.');
    about.append(document.querySelector('#home .lsw').cloneNode(true));
    section('Use it as an app', 'The site is plain files with no server of its own. Add it to your home screen from your browser’s menu, and it opens offline once you have visited.');
    section('Corrections, removal and contact', 'Spotted a mistake, or want an event, name or image changed or removed? ', [`${G}/issues/new`, 'Open an issue on GitHub'], ' and say what and where. Better still, fix it on Wikidata and it arrives here within a week.');
    section('Idea and credit', 'The idea for this guide, its direction and what goes into it come from ', ['https://omshivaprakash.github.io/', 'omshivaprakash'], '. Having the idea counts as much as building the site or gathering the data: each is an equal contribution, and each is credited. The facts themselves come from the people who record events on Wikidata and Wikipedia, from the events’ own published programmes, and from everyone who sends a correction.');
    section('', 'Code, data and documentation: ', [G, 'github.com/omshivaprakash/artfest-guide'], ' · Built by ', ['https://omshivaprakash.github.io/', 'omshivaprakash'], '.');
    content.append(about);
  }
  byId('open-about').addEventListener('click', showAbout);
  byId('open-explore').addEventListener('click', () => go('', 'map'));
  for (const link of document.querySelectorAll('[data-go]')) link.addEventListener('click', () => go('', link.dataset.go));
  byId('open-search').addEventListener('click', () => {
    go('', 'world');
    search.focus();
  });

  // Cards
  function result(tag, title, subtitle, action, icon = '', photo) {
    return () => {
      const card = button('', 'result', action);
      const copy = element('span', '', 'result-copy');
      copy.append(element('span', tag, 'tag'), element('span', title, 'card-title'), element('span', subtitle, 'card-copy'));
      card.append(thumbnail(icon, photo), copy);
      return card;
    };
  }
  function kpis(target, values) {
    target.replaceChildren(...values.map(([value, caption]) => {
      const tile = element('div', '', 'kpi');
      tile.append(element('b', typeof value === 'number' ? number(value) : value), element('span', caption));
      return tile;
    }));
  }
  const curatorCount = () => [...credits.values()].filter(list_ => list_.some(entry => entry.role === 'Curator')).length;

  // Home
  function renderHome() {
    const editions = records.flatMap(record => record.editions);
    const years = editions.map(edition => edition.year);
    kpis(byId('home-kpis'), [
      [records.filter(isHeld).length, 'art events held today'],
      [unique(records.map(record => record.country)).length, 'countries with an event'],
      [records.filter(record => record.types?.includes('Biennale')).length, 'biennales'],
      [records.filter(record => record.types?.includes('Art fair')).length, 'art fairs'],
      [editions.length, years.length ? `past editions, ${Math.min(...years)} to ${Math.max(...years)}` : 'past editions'],
      [credits.size, `curators and artists, ${number(curatorCount())} of them curators`]
    ]);
    byId('festival-cards').replaceChildren(...guide.map(record => {
      const card = button('', 'fcard', () => go(record.id, 'discover'));
      const copy = element('span');
      copy.append(element('h3', record.name), element('span', [placeOf(record), record.since && `since ${record.since}`].filter(Boolean).join(' · '), 'd'), element('span', everyText(record) || regionOf(record), 'r'));
      const when = whenOf(record);
      if (when) copy.append(whenBadge(when));
      card.append(thumbnail(initials(shortName(record)), record.logo), copy, element('span', plural(record.editions.length, 'edition'), 'badge'));
      return card;
    }), (() => {
      const card = button('', 'fcard wipcard', () => go('', 'world'));
      const copy = element('span');
      copy.append(element('h3', `${number(records.length - guide.length)} more art events worldwide`), element('span', 'Whitney, Istanbul, Sydney, Sharjah, Frieze, TEFAF and more, with places, types and past editions where Wikidata has them.', 'd'), element('span', 'Listed', 'r'));
      card.append(element('span', '🌍', 'thumbnail'), copy, element('span', `${regions.length} regions`, 'badge wip'));
      return card;
    })());
    byId('home-when').replaceChildren(...[['Happening now', onNow()], ['Next up', comingNext()]].filter(([, entries]) => entries.length).map(([heading, entries]) => {
      const box = panel(heading, element('div', '', 'wchips'));
      box.lastChild.append(...entries.slice(0, 10).map(whenChip), button('Full calendar ›', 'hlink', () => go('', 'calendar')));
      return box;
    }));
    byId('ov-when').replaceChildren(...[['Happening now', onNow()], ['Next up', comingNext()]].filter(([, entries]) => entries.length).flatMap(([heading, entries]) => {
      const row = element('div', '', 'wchips');
      row.append(...entries.slice(0, 6).map(whenChip));
      return [element('h5', heading), row];
    }), button('Full calendar ›', 'hlink', () => go('', 'calendar')));
    byId('home-map').replaceChildren(worldMap(festivalPoints()));
    renderHomeStats();
    renderSync();
  }
  function worldWith(control, value) {
    go('', 'world');
    control.value = value;
    renderList();
  }
  function renderHomeStats() {
    const stats = [];
    // Event of the month: the best-known event likely on this month, guide events first.
    const month = new Date().toLocaleString('en-GB', { month: 'long' });
    const thisMonth = onNow().filter(entry => entry.record.month?.includes(month)).map(entry => entry.record);
    if (thisMonth.length) {
      const [pick, ...others] = thisMonth;
      const card = button('', 'fom', () => openRecord(pick));
      const copy = element('span');
      copy.append(element('b', pick.name), element('span', [placeOf(pick), `usually ${pick.month}`].join(' · '), 'd'), element('span', capital(pick.desc), 'd'));
      card.append(thumbnail(initials(shortName(pick)), pick.logo), copy);
      const also = element('p', others.length ? 'Also this month: ' : '', 'meta');
      others.slice(0, 4).forEach((record, index) => also.append(index ? ', ' : '', button(shortName(record), 'credit-link', () => openRecord(record))));
      byId('ov-fom').replaceChildren(panel(`Event of the month · ${month}`, card, also));
    }
    const types = tally(records, record => record.types || []);
    stats.push(panel(`Events by type · ${types.length} types`, ...barList(types.slice(0, 8).map(([name, count]) => [name, count, () => worldWith(kind, name)]))));
    const decades = new Map();
    for (const record of records) if (record.since) {
      const decade = Math.max(1900, Math.floor(record.since / 10) * 10);
      decades.set(decade, (decades.get(decade) || 0) + 1);
    }
    if (decades.size > 1) {
      const peak = Math.max(...decades.values());
      const bars = element('div', '', 'bars');
      for (let decade = 1900; decade <= Math.max(...decades.keys()); decade += 10) {
        const count = decades.get(decade) || 0;
        const bar = element('div');
        bar.title = `${decade === 1900 ? '1900s and earlier' : `${decade}s`}: ${number(count)} events founded`;
        const fill = element('i');
        fill.style.height = `${Math.round((count / peak) * 100)}%`;
        bar.append(fill, element('small', `'${String(decade).slice(2)}s`));
        bars.append(bar);
      }
      stats.push(panel('Founded by decade', bars, element('p', `${number([...decades.values()].reduce((a, b) => a + b, 0))} events with a known founding year`, 'meta')));
    }
    const byCountry = tally(records, record => [record.country]);
    stats.push(panel(`Top countries · ${byCountry.length} in all`, ...barList(byCountry.slice(0, 8).map(([name, count]) => [name, count, () => worldWith(country, name)]))));
    byId('home-stats').replaceChildren(...stats);
    const notable = records.filter(isHeld).slice(0, 12);
    byId('home-logos').replaceChildren(...notable.map(record => {
      const tile = button('', 'logo', () => openRecord(record));
      tile.title = `${record.name} · ${record.city || record.country}`;
      tile.append(thumbnail(initials(shortName(record)), record.logo, 'lg'), element('span', shortName(record)));
      return tile;
    }));
    byId('ov-logos').replaceChildren(...[...byId('home-logos').children].slice(0, 6).map(tile => {
      const copy = tile.cloneNode(true);
      copy.addEventListener('click', () => tile.click());
      return copy;
    }));
  }
  // Data freshness: sync.json lists each source; a scheduled extractor stamps data/<id>/sync.json only when its data changes.
  let syncSources;
  function renderSync() {
    syncSources ||= fetch('sync.json').then(reply => (reply.ok ? reply.json() : { sources: [] })).then(({ sources }) => Promise.all(sources.map(entry => (entry.updated
      ? entry
      : fetch(`data/${entry.id}/sync.json`).then(reply => (reply.ok ? reply.json() : {})).catch(() => ({})).then(stamp => ({ ...entry, ...stamp })))))).catch(() => []);
    syncSources.then(sources => {
      const rows = sources.map(entry => {
        const days = entry.updated ? Math.round((Date.now() - new Date(entry.updated)) / 864e5) : null;
        const when = days === null ? 'not synced yet' : `updated ${new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(-days, 'day')}`;
        const row = element('li');
        row.append(element('b', entry.label), ` · ${when}`, entry.records ? ` · ${number(entry.records)} records` : '', entry.schedule ? ` · refreshed ${entry.schedule}` : '');
        return row;
      });
      byId('sync-list').replaceChildren(...rows);
      byId('home-sync').hidden = !rows.length;
    });
  }

  // Discover: one event, its editions and people.
  function renderDiscover(record) {
    const editions = record.editions;
    const latest = editions[0];
    const ids = role => unique(editions.flatMap(edition => edition[role] || []));
    byId('d-kicker').textContent = [placeOf(record), record.since && `since ${record.since}`, everyText(record)].filter(Boolean).join(' · ');
    byId('d-title').textContent = record.name;
    const sub = byId('d-sub');
    sub.textContent = record.desc ? `${capital(record.desc)}.` : '';
    worldAbout().then(texts => { if (texts[record.id] && festivalId === record.id) sub.textContent = texts[record.id]; });
    kpis(byId('d-kpis'), [
      [editions.length, 'editions on record'],
      [latest ? String(latest.year) : '—', 'latest edition on record'],
      [ids('curators').length, 'curators'],
      [ids('artists').length, 'artists']
    ]);
    const counts = [...editions].reverse().map(edition => [edition.year, (edition.artists || []).length]);
    const peak = Math.max(1, ...counts.map(([, count]) => count));
    byId('d-bars').replaceChildren(...counts.map(([year, count]) => {
      const bar = element('div');
      bar.title = `${year}: ${count} artists`;
      const fill = element('i');
      fill.style.height = `${Math.round((count / peak) * 100)}%`;
      bar.append(fill, element('small', `'${String(year).slice(2)}`));
      return bar;
    }));
    byId('discover').querySelector('.panel').hidden = counts.filter(([, count]) => count).length < 2;
    byId('d-shelf-title').textContent = editions.length ? 'Editions' : 'No editions on record yet';
    byId('d-shelf').replaceChildren(...(editions.length ? editions.slice(0, 18).map(edition => {
      const card = button('', 'card', () => showEdition(record, edition));
      card.append(thumbnail(String(edition.year), null, 'ph'), element('span', edition.name, 'nm'), element('span', [edition.curators && `Curated by ${edition.curators.slice(0, 2).map(personName).join(', ')}`, edition.artists && plural(edition.artists.length, 'artist')].filter(Boolean).join(' · ') || editionDates(edition) || 'No details yet', 'ln'));
      return card;
    }) : [element('p', 'Wikidata has no editions for this event yet, so nothing is shown rather than guessed. The usual months and official site are under About this event.', 'empty'), button('About this event ›', 'btn', () => showWorld(record))]));
    fitShelf();
  }
  function fitShelf() {
    const shelf = byId('d-shelf');
    for (const card of [...shelf.children]) card.hidden = false;
    for (const card of [...shelf.children]) card.hidden = card.offsetTop + card.offsetHeight > shelf.clientHeight;
  }

  // Explore: map
  let mapMode = 'events';
  function svgNode(tag, attrs) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    return node;
  }
  function worldMap(points) {
    const [W, H, x0, x1, y0, y1] = [720, 330, -180, 180, -56, 80];
    const px = lon => ((lon - x0) / (x1 - x0)) * W;
    const py = lat => ((y1 - lat) / (y1 - y0)) * H;
    const svg = svgNode('svg', { class: 'map', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'World map' });
    for (let lon = -150; lon <= 180; lon += 30) svg.append(svgNode('path', { class: 'grat', d: `M${px(lon)} 0V${H}` }));
    for (let lat = -30; lat <= 60; lat += 30) svg.append(svgNode('path', { class: 'grat', d: `M0 ${py(lat)}H${W}` }));
    for (const outline of Object.values(LAND)) svg.append(svgNode('polygon', { class: 'land', points: outline.map(([lon, lat]) => `${px(lon).toFixed(1)},${py(lat).toFixed(1)}`).join(' ') }));
    const peak = Math.max(1, ...points.map(point => point.count || 1));
    for (const point of [...points].sort((a, b) => (b.count || 1) - (a.count || 1))) {
      const r = point.r || 2.5 + Math.sqrt((point.count || 1) / peak) * 16;
      const dot = svgNode('circle', { cx: px(point.lon).toFixed(1), cy: py(point.lat).toFixed(1), r: r.toFixed(1), tabindex: 0, class: point.className || '' });
      const title = svgNode('title', {});
      title.textContent = point.title;
      dot.append(title);
      dot.addEventListener('click', point.action);
      dot.addEventListener('keydown', event => { if (event.key === 'Enter') point.action(); });
      svg.append(dot);
    }
    return svg;
  }
  function barList(rows) {
    const peak = Math.max(1, ...rows.map(([, count]) => count));
    return rows.map(([name, count, action]) => {
      const row = button('', 'vb', action);
      const fill = element('i');
      fill.style.width = `${Math.max(1, (count / peak) * 100)}%`;
      row.append(element('span', name), fill, element('em', number(count)));
      row.title = `${name}: ${number(count)}`;
      return row;
    });
  }
  const tally = (list_, keysOf) => {
    const counts = new Map();
    for (const record of list_) for (const key of keysOf(record)) counts.set(key, (counts.get(key) || 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));
  };
  function festivalPoints() {
    return records.filter(record => record.ll && isHeld(record)).map(record => guide.includes(record)
      ? { lon: record.lon, lat: record.lat, r: 6, title: `${record.name} · in the guide`, action: () => go(record.id, 'discover') }
      : { lon: record.lon, lat: record.lat, r: record.links > 20 ? 3.5 : 2, className: 'wip', title: `${record.name} · ${record.city || record.country}`, action: () => openRecord(record) });
  }
  function renderExplore() {
    const modes = { events: 'Art events', artists: 'Where artists come from' };
    byId('ex-mode').replaceChildren(...Object.entries(modes).map(([key, text]) => {
      const pill = button(text, 'pill', () => { mapMode = key; renderExplore(); });
      pill.setAttribute('aria-pressed', String(key === mapMode));
      return pill;
    }));
    const bars = byId('ex-bars');
    if (mapMode === 'events') {
      byId('ex-note').textContent = `${number(records.filter(isHeld).length)} art events still held. Larger dots are in the guide. Tap a dot or a country.`;
      byId('ex-map').replaceChildren(worldMap(festivalPoints()));
      bars.replaceChildren(...barList(tally(records.filter(isHeld), record => [record.country]).slice(0, 30).map(([name, count]) => [name, count, () => worldWith(country, name)])));
      return;
    }
    const rows = tally([...credits.keys()].filter(pid => people[pid]?.country), pid => [people[pid].country]);
    byId('ex-note').textContent = `Countries of citizenship of ${number(rows.reduce((sum, [, count]) => sum + count, 0))} curators and artists, from Wikidata. Tap a country to list them.`;
    const listCountry = name => { go('', 'artists'); search.value = name; renderList(); };
    byId('ex-map').replaceChildren(worldMap(rows.filter(([name]) => POS[name]).map(([name, count]) => ({ lon: POS[name][0], lat: POS[name][1], count, title: `${name}: ${number(count)} people`, action: () => listCountry(name) }))));
    bars.replaceChildren(...barList(rows.slice(0, 30).map(([name, count]) => [name, count, () => listCountry(name)])));
  }

  // Lists
  const pastFestivals = () => records.filter(record => !isHeld(record)).sort((a, b) => (b.ended || 0) - (a.ended || 0) || (b.links || 0) - (a.links || 0));
  function pastTypes(pool) {
    const strip = byId('past-types');
    const types = [...tally(pool, record => record.types || []), [UNTYPED, pool.filter(record => !record.types?.length).length]];
    options(kind, types.map(([name, count]) => [name, `${name} (${number(count)})`]), 'All types');
    strip.querySelectorAll('.fchip').forEach(chip => chip.remove());
    strip.append(...[['', pool.length], ...types].map(([name, count]) => {
      const chip = button(`${name || 'All'} (${number(count)})`, 'fchip', () => { kind.value = name; renderList(); });
      chip.setAttribute('aria-pressed', String(kind.value === name));
      return chip;
    }));
    byId('past-note').textContent = `${number(pool.length)} art events that Wikidata records as ended. Years come from Wikidata.`;
  }
  // People who curated or showed at an edition, scoped to one event when one is open; most widely travelled first.
  function peopleItems(role, match) {
    return [...credits].map(([pid, list_]) => {
      const scoped = list_.filter(entry => entry.role === role && (!festivalId || entry.record.id === festivalId));
      return { pid, scoped, events: unique(scoped.map(entry => entry.record)) };
    }).filter(entry => entry.scoped.length && match([personName(entry.pid), people[entry.pid]?.country, entry.scoped.map(entry_ => editionLabel(entry_.record, entry_.edition))]))
      .sort((a, b) => b.events.length - a.events.length || b.scoped.length - a.scoped.length || personName(a.pid).localeCompare(personName(b.pid)))
      .map(entry => result([`${entry.events.length} event${entry.events.length === 1 ? '' : 's'}`, `${entry.scoped.length} edition${entry.scoped.length === 1 ? '' : 's'}`, people[entry.pid]?.country].filter(Boolean).join(' · '), personName(entry.pid), entry.scoped.slice(0, 4).map(entry_ => editionLabel(entry_.record, entry_.edition)).join(' · '), () => showPerson(entry.pid), initials(personName(entry.pid))));
  }
  function renderList() {
    const selected = festivalMap.get(festivalId);
    const isPlace = ['world', 'past'].includes(view);
    byId('facet-label').hidden = !isPlace;
    byId('kind-label').hidden = view !== 'world';
    byId('past-types').hidden = byId('past-note').hidden = view !== 'past';
    for (const label of document.querySelectorAll('.srow .place')) label.hidden = !isPlace;
    if (view === 'world') options(kind, tally(records, record => record.types || []).map(([name, count]) => [name, `${name} (${number(count)})`]), 'All types');
    options(facet, (view === 'past' ? unique(pastFestivals().map(regionOf)).sort() : regions).map(value => [value, value]), 'All regions');
    search.placeholder = { editions: 'Search editions, years…', artists: 'Search artists, countries, editions…', curators: 'Search curators, countries, editions…', world: 'Search events, cities, states, countries…', past: 'Search events no longer held…' }[view];
    results.dataset.empty = selected && !selected.editions.length ? 'Wikidata has no editions for this event yet.' : 'No matches. Try a different search or filter.';

    const query = normalize(search.value.trim()).split(/\s+/).filter(Boolean);
    const match = values => query.every(term => normalize(values.flat(Infinity).filter(Boolean).join(' ')).includes(term));
    if (isPlace) {
      // Guide events first, then the rest by fame; country, state and city narrow each other.
      const pool = view === 'past' ? pastFestivals() : [...guide, ...records.filter(record => !guide.includes(record))];
      if (view === 'past') pastTypes(pool);
      const rows = pool.filter(record => (!facet.value || regionOf(record) === facet.value) && (!kind.value || (kind.value === UNTYPED ? !record.types?.length : record.types?.includes(kind.value))));
      const placeOptions = (select, keyOf, scoped, label) => options(select, tally(scoped, record => [keyOf(record)].filter(Boolean)).sort((a, b) => a[0].localeCompare(b[0])).map(([name, count]) => [name, `${name} (${number(count)})`]), label);
      placeOptions(country, record => record.country, rows, 'All countries');
      const inCountry = rows.filter(record => !country.value || record.country === country.value);
      placeOptions(state, record => record.state, inCountry, 'All states');
      const inState = inCountry.filter(record => !state.value || record.state === state.value);
      placeOptions(city, cityOf, inState, 'All cities');
      items = inState.filter(record => (!city.value || cityOf(record) === city.value) && match([record.name, record.short, record.city, record.state, record.country, record.region, record.month, record.desc, record.types]))
        .map(record => result([guide.includes(record) ? 'In the guide' : (kind.value !== UNTYPED && kind.value) || record.types?.[0] || regionOf(record), isHeld(record) ? record.since && `since ${record.since}` : lifespan(record)].filter(Boolean).join(' · '), record.name, [placeOf(record), isHeld(record) && record.month && `usually ${record.month}`].filter(Boolean).join(' · '), () => openRecord(record), initials(shortName(record)), record.logo));
    } else if (view === 'editions') {
      items = selected.editions.filter(edition => match([edition.name, edition.year, edition.curators?.map(personName)])).map(edition => result(edition.number ? `Edition ${edition.number}` : 'Edition', edition.name, [editionDates(edition), edition.curators && `Curated by ${edition.curators.map(personName).join(', ')}`, edition.artists && plural(edition.artists.length, 'artist')].filter(Boolean).join(' · ') || 'No details yet', () => showEdition(selected, edition), String(edition.year)));
    } else {
      items = peopleItems(view === 'curators' ? 'Curator' : 'Artist', match);
    }
    byId('archive-title').textContent = festivalTabs[view] || exploreTabs[view];
    page = 0;
    paginate();
  }
  function paginate() {
    const style = getComputedStyle(results);
    const columns = Number(style.getPropertyValue('--columns')) || 1;
    const row = parseFloat(style.gridAutoRows) || 64;
    const gap = parseFloat(style.rowGap) || 0;
    const rows = Math.max(1, Math.floor((results.clientHeight + gap) / (row + gap)));
    const size = columns * rows;
    pageCount = Math.max(1, Math.ceil(items.length / size));
    page = Math.min(page, pageCount - 1);
    const first = page * size;
    const visible = items.slice(first, first + size);
    results.replaceChildren(...(visible.length ? visible.map(makeCard => makeCard()) : [element('p', results.dataset.empty, 'empty')]));
    byId('count').textContent = items.length ? `${number(first + 1)}–${number(first + visible.length)} of ${number(items.length)}` : '0 results';
    byId('page-status').textContent = `Page ${page + 1} of ${pageCount}`;
    previous.setAttribute('aria-disabled', String(page === 0));
    next.setAttribute('aria-disabled', String(page + 1 === pageCount));
  }

  // Routing: ?f=<Wikidata id> picks the event, #<tab> picks the view.
  function go(id, nextView, resetFilters = true) {
    if (resetFilters) for (const input of [search, facet, kind, country, state, city]) input.value = '';
    festivalId = id;
    view = nextView;
    const url = new URL(location.href);
    if (id) url.searchParams.set('f', id);
    else url.searchParams.delete('f');
    url.hash = nextView === 'home' ? (homeTab === 'overview' ? '' : homeTab) : (id && nextView === 'discover') ? '' : nextView;
    if (url.href !== location.href) history.pushState(null, '', url);
    render();
  }
  function readLocation() {
    const id = new URLSearchParams(location.search).get('f');
    festivalId = festivalMap.has(id) ? id : '';
    const tab = location.hash.slice(1);
    const tabs = festivalId ? festivalTabs : exploreTabs;
    view = Object.hasOwn(tabs, tab) ? tab : festivalId ? 'discover' : 'home';
    homeTab = !festivalId && Object.hasOwn(homeTabs, tab) ? tab : 'overview';
  }
  function render() {
    byId('loading')?.remove();
    const selected = festivalMap.get(festivalId);
    chips.forEach((chip, index) => chip.setAttribute('aria-pressed', String((guide[index - 1]?.id || '') === festivalId)));
    const line = byId('festival-line');
    line.hidden = !selected;
    if (selected) {
      const official = selected.url ? source(selected.url, 'Official site ↗') : null;
      if (official) official.className = 'fext';
      const about = button('About', 'fext', () => showWorld(selected));
      line.replaceChildren(...(selected.logo ? [thumbnail('', selected.logo, 'lgm')] : []), element('span', selected.name, 'fn'), element('span', placeOf(selected), 'fd'), ...[isHeld(selected) && whenOf(selected)].filter(Boolean).map(whenBadge), about, ...(official ? [official] : []));
    }
    const tabs = selected ? festivalTabs : view === 'home' ? homeTabs : exploreTabs;
    const onHome = tabs === homeTabs;
    const refocus = byId('tabs').contains(document.activeElement);
    byId('tabs').replaceChildren(...Object.entries(tabs).map(([key, text]) => {
      const link = element('a', text);
      link.href = key === 'discover' ? `?f=${festivalId}` : onHome && key === 'overview' ? './' : `${selected ? `?f=${festivalId}` : '?'}#${key}`;
      if (key === (onHome ? homeTab : view)) link.setAttribute('aria-current', 'page');
      link.addEventListener('click', event => {
        event.preventDefault();
        if (onHome) homeTab = key;
        go(festivalId, onHome ? 'home' : key);
      });
      return link;
    }));
    if (refocus) byId('tabs').querySelector('[aria-current]')?.focus();
    byId('tabs').querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    for (const pane of document.querySelectorAll('[data-pane]')) pane.hidden = pane.dataset.pane !== homeTab;
    document.body.dataset.view = view;
    byId('home').hidden = view !== 'home';
    byId('discover').hidden = view !== 'discover';
    byId('archive').hidden = !listViews.includes(view);
    byId('pager').hidden = !listViews.includes(view);
    byId('explore').hidden = view !== 'map';
    byId('calendar').hidden = view !== 'calendar';
    if (view === 'home') renderHome();
    else if (view === 'discover') renderDiscover(selected);
    else if (view === 'map') renderExplore();
    else if (view === 'calendar') renderCalendar();
    else renderList();
    document.title = selected ? `${shortName(selected)} · ArtFest Guide` : 'ArtFest Guide';
  }

  for (const input of [search, facet, kind, country, state, city]) input.addEventListener('input', renderList);
  byId('reset').addEventListener('click', () => {
    for (const input of [search, facet, kind, country, state, city]) input.value = '';
    renderList();
  });
  for (const [control, step] of [[previous, -1], [next, 1]]) {
    control.addEventListener('click', () => {
      if (control.getAttribute('aria-disabled') === 'true') return;
      page += step;
      paginate();
    });
  }
  let size = '';
  new ResizeObserver(() => {
    const nextSize = `${results.clientWidth}x${results.clientHeight}`;
    if (nextSize === size || byId('archive').hidden) return;
    size = nextSize;
    paginate();
  }).observe(results);
  window.addEventListener('resize', () => { if (!byId('discover').hidden) fitShelf(); });
  window.addEventListener('popstate', () => {
    readLocation();
    render();
  });
  readLocation();
  render();
}
start().catch(error => {
  console.error(error);
  byId('loading')?.remove();
  document.querySelector('.app').append(element('p', 'The guide could not load. Refresh to try again.', 'empty'));
});
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
