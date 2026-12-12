const assert = require('node:assert/strict');
const { test } = require('node:test');
const { classifyMotion } = require('./nexus-motion.cjs');

const data = { supported: true, preference: false, keys: 3, sawMotion: true, interrupted: true, frames: 5, mismatches: 0 };

test('normal motion and active interruption are separate from terminal state', () => {
  assert.equal(classifyMotion(data, false).status, 'pass');
  assert.equal(classifyMotion({ ...data, interrupted: false }, false).status, 'review');
  assert.equal(classifyMotion({ ...data, mismatches: 1 }, false).status, 'fail');
});

test('missing native motion is not evidence of instant behavior or successful reversal', () => {
  assert.equal(classifyMotion({ ...data, sawMotion: false }, false).status, 'review');
  assert.equal(classifyMotion({ ...data, frames: 0 }, false).status, 'blocked');
  assert.equal(classifyMotion({ ...data, supported: false }, false).status, 'blocked');
});

test('reduced preference rejects observed motion and labels no native effect separately', () => {
  assert.equal(classifyMotion(data, true).status, 'blocked');
  assert.equal(classifyMotion({ ...data, preference: true }, true).status, 'fail');
  assert.equal(classifyMotion({ ...data, preference: true, sawMotion: false }, true).status, 'pass');
});
