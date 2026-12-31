import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readJson, validateInput } from '../lib/validateInput.js';
import { parseFilings } from '../lib/parseFilings.js';
import { buildTimeline } from '../../frontend/src/lib/buildTimeline.js';
import { PRESETS } from '../../frontend/src/lib/presets.js';

const raw = JSON.parse(readFileSync(new URL('../data/filings.json', import.meta.url)));
const story = parseFilings(raw);
const [empty, malformed, veryLong] = PRESETS.map(([, make]) => readJson(make()));

test('empty inputs', () => {
  assert.equal(empty.status, 'empty');
  for (const t of ['[]', '', '{"company":"A","filings":[]}']) assert.equal(readJson(t).status, 'empty');
});
test('bad inputs give errors, never a throw', () => {
  assert.equal(malformed.status, 'error');
  assert.ok(malformed.errors.some((e) => e.startsWith('filings[0].revenue')));
  for (const t of ['{oops', 'null', '5', '{"company":"A"}', '{"company":"A","filings":{}}', '{"company":"A","filings":[null]}']) {
    assert.equal(readJson(t).status, 'error', t);
  }
  assert.equal(validateInput({ company: 'A', filings: [{ id: '1', form: 'constructor', filed: '2020-01-01' }] }).status, 'error');
});
test('500+ filings parse and build a timeline', () => {
  assert.equal(veryLong.status, 'ok');
  assert.ok(veryLong.data.filings.length > 500);
  const s = parseFilings(veryLong.data);
  assert.ok(buildTimeline(s, s.years, 'lakhs').length >= 65);
});
test('input with no accounts does not crash', () => {
  const s = parseFilings({ company: 'A', filings: [raw.filings[0]] });
  assert.deepEqual(s.years, []);
  assert.equal(buildTimeline(s, [], 'lakhs').length, 1);
});
