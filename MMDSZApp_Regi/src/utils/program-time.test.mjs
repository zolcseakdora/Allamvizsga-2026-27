import assert from 'node:assert/strict';
import test from 'node:test';

import {
  formatProgramTime,
  isValidProgramTime,
  normalizeProgramTime,
  splitProgramTime,
} from './program-time.ts';

test('normalizeProgramTime egységes ÓÓ:PP alakra hoz', () => {
  assert.equal(normalizeProgramTime('9:00'), '09:00');
  assert.equal(normalizeProgramTime(' 20:00 '), '20:00');
  assert.equal(normalizeProgramTime('8.30'), '08:30');
  assert.equal(normalizeProgramTime('24:00'), undefined);
  assert.equal(normalizeProgramTime('21:30-00:00'), undefined);
  assert.equal(normalizeProgramTime(''), undefined);
});

test('splitProgramTime szétszedi a régi időpont-szövegeket', () => {
  assert.deepEqual(splitProgramTime('21:30-00:00'), { start: '21:30', end: '00:00' });
  assert.deepEqual(splitProgramTime('00:00 - 02:00'), { start: '00:00', end: '02:00' });
  assert.deepEqual(splitProgramTime('00:00-1:00'), { start: '00:00', end: '01:00' });
  assert.deepEqual(splitProgramTime('9:00'), { start: '09:00', end: undefined });
  assert.deepEqual(splitProgramTime('hamarosan'), { start: undefined, end: undefined });
  assert.deepEqual(splitProgramTime(undefined), {});
});

test('formatProgramTime a befejezést is megmutatja', () => {
  assert.equal(formatProgramTime('21:30', '00:00'), '21:30-00:00');
  assert.equal(formatProgramTime('20:00', undefined), '20:00');
  assert.equal(formatProgramTime(undefined, undefined), undefined);
});

test('isValidProgramTime a Firestore-szabállyal egyező', () => {
  assert.equal(isValidProgramTime('09:00'), true);
  assert.equal(isValidProgramTime('9:00'), false);
  assert.equal(isValidProgramTime('23:59'), true);
});
