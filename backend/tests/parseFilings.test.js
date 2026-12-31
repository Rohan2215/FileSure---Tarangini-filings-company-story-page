import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseFilings, parseDate, toLakhs } from '../lib/parseFilings.js';

const raw = JSON.parse(readFileSync(new URL('../data/filings.json', import.meta.url)));
const out = parseFilings(raw);
const year = (fy) => out.years.find((y) => y.fy === fy);
const found = (code) => out.dataIssues.find((i) => i.code === code);

test('logs exactly the seven known problems, fully described', () => {
  assert.deepEqual(out.dataIssues.map((i) => i.code).sort(),
    ['duplicate', 'loan-dates', 'missing-year', 'mixed-units', 'order-and-returns', 'revised', 'unit-slip']);
  for (const i of out.dataIssues) {
    for (const k of ['severity', 'title', 'whatWeFound', 'howWeHandledIt']) assert.ok(i[k], `${i.code}.${k}`);
    assert.equal(typeof i.filingId, 'string');
  }
});
test('normalises units to lakhs', () => {
  assert.equal(year('2016-17').revenue, 18.4);
  assert.equal(year('2016-17').profit, -3.1);
  assert.equal(year('2022-23').revenue, 638);
  assert.equal(toLakhs(1.2, 'crores'), 120);
});
test('parses both date formats and rejects impossible ones', () => {
  assert.equal(parseDate('29/10/2019'), '2019-10-29');
  assert.throws(() => parseDate('31/02/2019'));
  assert.throws(() => parseDate('10-29-2019'));
});
test('removes one duplicate', () => {
  assert.equal(out.filings.length, raw.filings.length - 1);
  assert.equal(out.filings.filter((f) => f.id === 'S1081').length, 1);
});
test('keeps the missing year empty', () => {
  assert.equal(year('2020-21').status, 'missing');
  assert.equal(year('2020-21').revenue, null);
});
test('uses the revised accounts', () => {
  assert.equal(year('2021-22').id, 'S1171');
  assert.equal(year('2021-22').revenue, 412.9);
  assert.equal(year('2021-22').superseded[0].id, 'S1166');
});
test('does not call the contradictory loan repaid', () => {
  assert.equal(out.loans[0].status, 'contradictory');
  assert.equal(found('loan-dates').severity, 'high');
});
test('flags the unit slip without overwriting it', () => {
  assert.equal(year('2023-24').status, 'suspect');
  assert.equal(year('2023-24').revenue, 8.91);
  assert.equal(year('2023-24').adjusted.revenue, 891);
});
test('sorts by date and counts annual returns', () => {
  const dates = out.filings.map((f) => f.filed);
  assert.deepEqual(dates, [...dates].sort());
  assert.match(found('order-and-returns').whatWeFound, /only 3 of 9/);
});
test('does not mutate the input', () => {
  const copy = structuredClone(raw);
  parseFilings(copy);
  assert.deepEqual(copy, raw);
});
