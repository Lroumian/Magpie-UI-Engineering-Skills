const test = require('node:test');
const assert = require('node:assert/strict');
const { delta, percentile, summarize } = require('./disclosure-perf.cjs');

test('CDP durations become milliseconds; missing metrics cannot look like zero', () => {
  assert.deepEqual(delta(
    { LayoutCount:3, LayoutDuration:.001, RecalcStyleDuration:.003 },
    { LayoutCount:10, LayoutDuration:.007, RecalcStyleDuration:.012 }
  ), { layouts:7, layoutMs:6, styleMs:9 });
  assert.throws(() => delta({}, {}), /missing CDP metric/);
  assert.throws(() => delta(
    { LayoutCount:3, LayoutDuration:.001, RecalcStyleDuration:.003 },
    { LayoutCount:1, LayoutDuration:.007, RecalcStyleDuration:.012 }
  ), /counter moved backwards/);
});

test('percentiles use nearest rank without mutating samples', () => {
  const values = [8, 4, 2, 5, 1];
  assert.equal(percentile(values, .5), 4);
  assert.equal(percentile(values, .95), 8);
  assert.deepEqual(values, [8, 4, 2, 5, 1]);
  assert.throws(() => percentile([], .95), /no samples/);
});

test('frame gaps aggregate measured requestAnimationFrame intervals', () => {
  const result = summarize([
    {layouts:2,layoutMs:3,styleMs:2,frameGaps:[16,32]},
    {layouts:6,layoutMs:7,styleMs:4,frameGaps:[16,16,64]}
  ]);
  assert.deepEqual(result, {samples:2,layoutsMedian:2,layoutMsMedian:3,styleMsMedian:2,rafGapP95Ms:64,rafIntervals:5});
});
