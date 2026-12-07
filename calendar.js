// Art calendar: whether an event is on now, over, or coming next, worked out from today's date in the browser.
// Exact dates only come from an edition whose start and end days Wikidata records. Otherwise the usual months
// ("June–September") and how often it is held (every 2 years from the last known edition) give an estimate, which is
// always labelled "usually" or "expected" so no date is invented.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const parse = text => (/^\d{4}-\d{2}-\d{2}$/.test(text || '') ? new Date(+text.slice(0, 4), +text.slice(5, 7) - 1, +text.slice(8, 10)) : null);
const short = date => `${date.getDate()} ${MONTHS[date.getMonth()].slice(0, 3)}`;
const rangeText = ([start, end]) => `${short(start)}–${short(end)} ${end.getFullYear()}`;
const monthsText = (first, last) => (first === last ? MONTHS[first] : `${MONTHS[first]}–${MONTHS[last]}`);

// Usual months named in record.month, first and last, in the order written ("December–March" wraps into the next year).
function usualMonths(month) {
  const named = MONTHS.map((name, index) => [String(month || '').indexOf(name), index]).filter(([at]) => at >= 0).sort((a, b) => a[0] - b[0]).map(([, index]) => index);
  return named.length ? [named[0], named.at(-1)] : null;
}

// record: { month, every, last, editions: [{ year, start, end }] }. Returns
// { status: 'now' | 'month' | 'next' | 'over', sure, text, brief, start, end } or null when nothing is known.
// 'month' means "usually on about now" without confirmed dates; start is the next (or current) start, for sorting.
function festivalWhen(record, today = new Date()) {
  today = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const ranges = (record.editions || []).map(event => [parse(event.start), parse(event.end)]).filter(([start, end]) => start && end).sort((a, b) => a[0] - b[0]);
  const now = ranges.find(([start, end]) => start <= today && today <= end);
  if (now) return { status: 'now', sure: true, text: `On now · until ${short(now[1])}`, brief: `until ${short(now[1])}`, start: now[0], end: now[1] };
  const coming = ranges.find(([start]) => start > today);
  if (coming) return { status: 'next', sure: true, text: `Next: ${rangeText(coming)}`, brief: rangeText(coming), start: coming[0], end: coming[1] };
  const months = usualMonths(record.month);
  if (!months) return null;
  const [first, lastMonth] = months;
  const every = record.every || 1;
  const latest = Math.max(record.last || 0, ...(record.editions || []).map(event => event.year).filter(year => year <= today.getFullYear() + 1));
  // An edition runs in year y when y is `every` years on from the latest known one (every year when nothing is known).
  if (every > 1 && !latest) return null;  // a biennale with no known edition: which years it runs in is not known
  const held = y => every === 1 || !latest || (((y - latest) % every) + every) % every === 0;
  const run = y => [new Date(y, first, 1), new Date(y + (lastMonth < first ? 1 : 0), lastMonth + 1, 0)];
  const usually = `usually in ${monthsText(first, lastMonth)}`;
  const year = today.getFullYear();
  for (const y of [year - 1, year]) {  // year - 1 catches a December–March run that started last year
    const [start, end] = run(y);
    if (held(y) && start <= today && today <= end) return { status: 'month', sure: false, text: `Likely on now · ${usually}`, brief: usually, start, end };
  }
  let y = year;
  while (!(held(y) && run(y)[0] > today)) y += 1;
  const [start, end] = run(y);
  const cadence = every > 1 ? ` · every ${every} years` : '';
  const recent = [year, year - 1].find(x => held(x) && run(x)[1] < today);
  if (recent !== undefined && today - run(recent)[1] < 120 * 864e5) return { status: 'over', sure: false, text: `Likely over for ${recent} · next expected ${y}, ${usually}`, brief: every === 1 ? usually : `next ${y}`, start, end: run(recent)[1] };
  const annual = every === 1 || y === year;
  return { status: 'next', sure: false, text: `${annual ? `${usually[0].toUpperCase()}${usually.slice(1)} · ${y} dates not confirmed` : `Next expected ${y} · ${usually}`}${cadence}`, brief: annual ? usually : `expected ${y}`, start, end };
}

if (typeof module === 'object') {
  // Self-check: a biennale last held in 2024, usually April–November, is next expected in 2026, not on now in 2025.
  const venice = { month: 'April–November', every: 2, last: 2024 };
  console.assert(festivalWhen(venice, new Date(2025, 5, 1)).text.startsWith('Next expected 2026'), 'biennale off year');
  console.assert(festivalWhen(venice, new Date(2026, 5, 1)).status === 'month', 'biennale on year');
  console.assert(festivalWhen({ month: 'June', every: 2 }) === null, 'biennale with no known edition');
  console.assert(festivalWhen({ month: 'December–March', every: 1 }, new Date(2026, 0, 10)).status === 'month', 'wraps the year');
  console.assert(festivalWhen({ editions: [{ year: 2027, start: '2027-06-12', end: '2027-09-19' }] }, new Date(2026, 11, 7)).sure, 'exact edition dates');
  module.exports = { festivalWhen, MONTHS };
}
