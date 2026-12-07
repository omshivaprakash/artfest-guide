// Validates the data the site loads. Run by .github/workflows/check.yml and after every extractor run.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const read = path => JSON.parse(readFileSync(new URL(`./${path}`, import.meta.url)));
const { festivals } = read('data/art-festivals/festivals.json');
const hand = read('data/hand/hand.json');
const editions = read('data/editions/editions.json');
const { festivalWhen } = createRequire(import.meta.url)('./calendar.js');  // runs calendar.js's own self-checks too
const year = new Date().getFullYear();

const ids = new Set(festivals.map(record => record.id));
assert.equal(ids.size, festivals.length, 'event ids must be unique');
for (const record of festivals) {
  assert.ok(/^Q\d+$/.test(record.id) && record.name && record.country && record.region, record.id);
  assert.ok(Math.abs(record.ll[1]) <= 90 && Math.abs(record.ll[0]) <= 180, `${record.id} needs coordinates`);
  if (record.status) assert.ok(['defunct', 'hiatus'].includes(record.status) && (!record.ended || record.ended <= year), `${record.id} status`);
  if (record.since) assert.ok(record.since >= 1700 && record.since <= year + 1, `${record.id} founding year`);
  if (record.logo) assert.ok(existsSync(new URL(`./${record.logo.file}`, import.meta.url)) && record.logo.license && record.logo.source, `${record.id} logo needs a file and licence`);
  if (record.url) new URL(record.url);
}
// Hand overlay: a new record must be complete; usual months must parse; guide ids must exist.
for (const [id, fields] of Object.entries(hand.festivals)) {
  if (!ids.has(id)) assert.ok(fields.name && fields.country && fields.region && fields.ll && fields.month, `hand ${id} adds a record, so it needs name, country, region, ll and month`);
  if (fields.month) assert.ok(festivalWhen({ month: fields.month }), `hand ${id} month must name months`);
  if (fields.url) assert.equal(new URL(fields.url).protocol, 'https:', `hand ${id} url`);
}
for (const id of hand.guide) assert.ok(ids.has(id) || hand.festivals[id]?.name, `guide ${id} must exist`);
// Editions: dates are exact days, inside the edition's year range, and every person has a name.
for (const [id, list] of Object.entries(editions.festivals)) {
  assert.ok(ids.has(id) || hand.festivals[id], `editions for unknown event ${id}`);
  for (const edition of list) {
    assert.ok(/^Q\d+$/.test(edition.id) && edition.year >= 1700 && edition.year <= year + 2, `edition ${edition.id}`);
    for (const key of ['start', 'end']) if (edition[key]) assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(edition[key]), `edition ${edition.id} ${key}`);
    for (const pid of [...(edition.curators || []), ...(edition.artists || [])]) assert.ok(editions.people[pid]?.name, `person ${pid}`);
  }
}
const all = new Set([...ids, ...Object.keys(hand.festivals)]);
const count = Object.values(editions.festivals).reduce((sum, list) => sum + list.length, 0);
console.log(`OK: ${all.size} art events, ${count} editions, ${Object.keys(editions.people).length} people`);
