import test from 'node:test';
import assert from 'node:assert/strict';

import { notificationAudiencesForRole } from './notification-audience.ts';

test('csapattag és zsűri csak a mindenkinek szóló értesítést kapja', () => {
  assert.deepEqual(notificationAudiencesForRole('Csapattag'), ['everyone']);
  assert.deepEqual(notificationAudiencesForRole('Zsűri'), ['everyone']);
  assert.deepEqual(notificationAudiencesForRole(undefined), ['everyone']);
});

test('kapitány és alkapitány a kapitányoknak szólót is', () => {
  assert.deepEqual(notificationAudiencesForRole('Csapatkapitány'), ['everyone', 'captains']);
  assert.deepEqual(notificationAudiencesForRole('Alcsapatkapitány'), ['everyone', 'captains']);
});

test('szervező a szervezőknek szólót is', () => {
  assert.deepEqual(notificationAudiencesForRole('Szervező'), ['everyone', 'organizers']);
});
