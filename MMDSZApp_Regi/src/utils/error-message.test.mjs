import test from 'node:test';
import assert from 'node:assert/strict';

import { stripHttpStatusSuffix } from './error-message.ts';

test('a Functions SDK HTTP-státusz utótagját levágja', () => {
  assert.equal(
    stripHttpStatusSuffix('Ehhez az e-mail-címhez már van érvényes meghívó. [409]'),
    'Ehhez az e-mail-címhez már van érvényes meghívó.',
  );
  assert.equal(stripHttpStatusSuffix('A közös kód érvénytelen. [400] '), 'A közös kód érvénytelen.');
});

test('utótag nélküli vagy szövegközi számot nem módosít', () => {
  assert.equal(stripHttpStatusSuffix('Hiba történt.'), 'Hiba történt.');
  assert.equal(stripHttpStatusSuffix('A [400] kód a szöveg közepén marad.'), 'A [400] kód a szöveg közepén marad.');
});
