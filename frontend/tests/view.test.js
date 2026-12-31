import test from 'node:test';
import assert from 'node:assert/strict';
import { getBundledStory } from '../../backend/lib/storyService.js';
import { buildTimeline } from '../src/lib/buildTimeline.js';
import { viewYears, yoy } from '../src/lib/format.js';

const { story } = getBundledStory();

test('year-on-year growth is guarded', () => {
  const growth = (adjust) => { const y = viewYears(story.years, adjust); return yoy(y.at(-2), y.at(-1), 'revenue'); };
  assert.equal(growth(false).pct, null);
  assert.equal(growth(true).pct.toFixed(1), '26.2');
});
test('every timeline event has proof unless the filing is missing', () => {
  for (const g of buildTimeline(story, viewYears(story.years, true), 'lakhs')) {
    for (const e of g.events) assert.ok(e.ids.length || e.title === 'Accounts missing', e.title);
  }
});
