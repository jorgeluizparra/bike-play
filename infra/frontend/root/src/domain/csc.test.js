import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCscMeasurement, advanceWheel } from './csc.js';

const bytes = (...values) => new DataView(Uint8Array.from(values).buffer);
test('reads wheel fields and rejects missing or truncated wheel data', () => {
  assert.deepEqual(parseCscMeasurement(bytes(1,7,0,0,0,0,4)), { cumulativeRevolutions:7, eventTimeTicks:1024 });
  assert.equal(parseCscMeasurement(bytes(2,1,0,1,0)), null);
  assert.equal(parseCscMeasurement(bytes(1,1,0)), null);
});
test('measures counter and timestamp rollover', () => {
  assert.deepEqual(advanceWheel({ cumulativeRevolutions:0xffffffff,eventTimeTicks:65500 }, { cumulativeRevolutions:0,eventTimeTicks:988 }, 2300), { distanceMm:2300,speedKmh:8.28 });
});
test('ignores duplicates and implausible jumps', () => {
  const a={cumulativeRevolutions:20,eventTimeTicks:2000};
  assert.equal(advanceWheel(a,a,2300).distanceMm,0);
  assert.equal(advanceWheel(a,{cumulativeRevolutions:1000,eventTimeTicks:2100},2300).distanceMm,0);
});
