import test from 'node:test';
import assert from 'node:assert/strict';
import api from '../../api/story.js';

const call = async (method, body) => {
  const res = await api.fetch(new Request('http://localhost/api/story', { method, body }));
  return { code: res.status, body: await res.json() };
};

test('GET returns the bundled story', async () => {
  const { code, body } = await call('GET');
  assert.equal(code, 200);
  assert.equal(body.story.dataIssues.length, 7);
});
test('POST handles empty and bad input', async () => {
  assert.equal((await call('POST', '{}')).body.status, 'empty');
  const bad = await call('POST', '{oops');
  assert.equal(bad.code, 422);
  assert.match(bad.body.errors[0], /not valid JSON/);
});
test('POST rejects oversized input and other methods', async () => {
  assert.equal((await call('POST', 'x'.repeat(2_000_001))).code, 413);
  assert.equal((await call('DELETE')).code, 405);
});
