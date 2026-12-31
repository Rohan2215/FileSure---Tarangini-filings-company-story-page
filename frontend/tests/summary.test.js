import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseFilings } from '../../backend/lib/parseFilings.js';
import { buildSummary } from '../src/lib/buildSummary.js';
import { cagr, margin, percent, viewYears } from '../src/lib/format.js';
import { PRESETS } from '../src/lib/presets.js';

const raw = JSON.parse(readFileSync(new URL('../../backend/data/filings.json', import.meta.url)));
const story = parseFilings(raw);
const years = viewYears(story.years, true);

test('three-sentence story matches the data', () => {
  assert.deepEqual(buildSummary(story, years, 'lakhs'), [
    'Tarangini Packaging grew revenue from ₹18.4 L in FY 2016-17 to ₹1,124.6 L in FY 2024-25, first showing a profit in its second financial year, with a later loss in FY 2019-20.',
    'It raised ₹45 L from share issues in 2019 and changed directors in late 2020.',
    'Two high-severity data flags need source verification before lending or investing.',
  ]);
});
test('story follows the unit switch', () => {
  assert.match(buildSummary(story, years, 'crores')[0], /₹11\.246 Cr/);
});
test('story copes with sparse and very long input', () => {
  const bare = parseFilings({ company: 'A Limited', filings: [raw.filings[0]] });
  assert.match(buildSummary(bare, [], 'lakhs')[0], /no accounts/);
  const long = parseFilings(JSON.parse(PRESETS[2][1]()));
  const text = buildSummary(long, long.years, 'lakhs');
  assert.equal(text.length, 3);
  assert.ok(text[0].indexOf('…') <= 60);
});
test('net profit margin', () => {
  assert.equal(percent(margin(years.at(-1))), '9.1%');
  assert.equal(percent(margin(years[0])), '−16.8%');
  assert.equal(margin({ revenue: 0, profit: 1 }), null);
});
test('compound growth', () => {
  assert.equal(cagr(years, 3).pct.toFixed(1), '39.7');
  assert.equal(cagr(years).pct.toFixed(1), '67.2');
  assert.equal(cagr(years.slice(0, 1)), null);
});
