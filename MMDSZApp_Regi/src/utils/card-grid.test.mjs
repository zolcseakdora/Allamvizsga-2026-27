import test from 'node:test';
import assert from 'node:assert/strict';

import { cardGridItemStyle } from './card-grid.ts';

test('három oszlopnál a sor utolsó kártyájának nincs jobb margója, a sor kitölti a szélességet', () => {
  const row = [0, 1, 2].map((index) => cardGridItemStyle(index, 3));
  assert.equal(row[2].marginRight, 0);
  const total = row.reduce((sum, item) => sum + parseFloat(item.width) + (item.marginRight ? parseFloat(item.marginRight) : 0), 0);
  assert.ok(Math.abs(total - 100) < 1e-9);
  assert.equal(cardGridItemStyle(3, 3).marginRight, row[0].marginRight, 'a következő sor elölről kezdődik');
});

test('két oszlopnál is kitölti a sort', () => {
  const row = [0, 1].map((index) => cardGridItemStyle(index, 2));
  assert.equal(row[1].marginRight, 0);
  assert.ok(Math.abs(parseFloat(row[0].width) * 2 + parseFloat(row[0].marginRight) - 100) < 1e-9);
});
