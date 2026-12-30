import test from 'node:test'; import assert from 'node:assert/strict';
import { cover, room } from '../js/ui/even.js';
test('a scene covers its stage, stands on its bottom edge and grows by 6% at most', () => {
  for (const [W, H] of [[1170, 1063], [1082, 1009], [720, 695], [446, 542], [1526, 1654], [892, 1348], [2400, 700], [960, 600]]) {
    const v = cover(960, 600, W, H); assert.ok(v.w <= 960 + 1e-6 && v.h <= 600 + 1e-6 && v.x >= -.5, `${W}x${H}`); assert.ok(Math.abs(v.y + v.h - 600) < 1e-6); assert.ok(v.grow >= 1 - 2e-3 && v.grow <= 1.06);
    assert.ok(v.times / v.k < 2 || v.k < 1); if (v.whole) assert.equal(v.k, v.times);
  }
});
test('the exact size of a stage only counts if it fits the density of the screen', () => {
  assert.deepEqual(room(390, 354.47, 3, [390, 354]), [1170, 1063]); assert.deepEqual(room(390, 354.47, 3, [1170, 1064]), [1170, 1064]); assert.deepEqual(room(412.2, 300, 2.625, undefined), [1082, 788]);
});
