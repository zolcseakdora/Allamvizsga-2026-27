'use strict';
const assert = require('node:assert/strict');
const { test, after } = require('node:test');
const { initializeApp, deleteApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');

const projectId = 'demo-mmdsz-shared-code';
const authHost = '127.0.0.1:9099';
const firestoreHost = '127.0.0.1:8091';
const functionsHost = '127.0.0.1:5001';
if (process.env.FIREBASE_AUTH_EMULATOR_HOST !== authHost
    || process.env.FIRESTORE_EMULATOR_HOST !== firestoreHost) {
  throw new Error('Csak helyi Firebase-emulátorban futtatható.');
}
const app = initializeApp({ projectId }, 'delete-team-test');
const adminAuth = getAuth(app);
const db = getFirestore(app);
const password = 'TesztCsapatTorles123!';

async function user(email, profile) {
  const created = await adminAuth.createUser({ email, password, emailVerified: true });
  if (profile) await db.doc('users/' + created.uid).set(profile);
  const response = await fetch(
    'http://' + authHost + '/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=local',
    { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }) },
  );
  const result = await response.json();
  assert.equal(response.status, 200, JSON.stringify(result));
  return { uid: created.uid, token: result.idToken };
}

async function call(name, token, data = {}) {
  const response = await fetch(
    'http://' + functionsHost + '/' + projectId + '/europe-west1/' + name,
    { method: 'POST', headers: { 'Content-Type': 'application/json',
      Authorization: 'Bearer ' + token }, body: JSON.stringify({ data }) },
  );
  const result = await response.json();
  return { status: response.status, body: result.result, error: result.error };
}

const member = (team, role) => ({ name: role, role, team, isVerified: true, accountStatus: 'active' });

test('csapat törlése: tagok, szponzorok, meghívók rendbetétele (Diáknapok)', async () => {
  const admin = await user('admin.delete-team@example.com', {
    name: 'Főszervező', role: 'Főszervező', isVerified: true, accountStatus: 'active',
  });
  const captain = await user('captain.delete-team@example.com', member('Alfa', 'Csapatkapitány'));
  const deputy = await user('deputy.delete-team@example.com', member('Alfa', 'Alcsapatkapitány'));
  const teamMember = await user('member.delete-team@example.com', member('Alfa', 'Csapattag'));
  const otherTeam = await user('other.delete-team@example.com', member('Beta', 'Csapatkapitány'));

  await db.doc('teams/Alfa').set({ name: 'Alfa', nameKey: 'alfa', captainUid: captain.uid });
  await db.doc('teams/Beta').set({ name: 'Beta', nameKey: 'beta', captainUid: otherTeam.uid });
  await db.doc('sponsors/alfa-1').set({ name: 'Szponzor', logo: 'x', team: 'Alfa' });
  await db.doc('sponsors/beta-1').set({ name: 'Szponzor', logo: 'x', team: 'Beta' });
  await db.doc('invites/pending@example.com').set({ email: 'pending@example.com', team: 'Alfa', status: 'Függőben' });
  await db.doc('invites/accepted@example.com').set({ email: 'accepted@example.com', team: 'Alfa', status: 'Elfogadva' });
  await db.doc('invites/beta@example.com').set({ email: 'beta@example.com', team: 'Beta', status: 'Függőben' });

  assert.equal((await call('deleteTeam', captain.token, { teamId: 'Alfa' })).status, 403);
  assert.ok((await db.doc('teams/Alfa').get()).exists, 'jogosulatlan hívás nem törölhet');
  assert.equal((await call('deleteTeam', admin.token, { teamId: '' })).status, 400);
  assert.equal((await call('deleteTeam', admin.token, { teamId: 'Nincs' })).status, 404);

  const result = await call('deleteTeam', admin.token, { teamId: 'Alfa' });
  assert.equal(result.status, 200, JSON.stringify(result));
  assert.deepEqual(result.body, { status: 'deleted', members: 3, sponsors: 1, invites: 1 });

  assert.equal((await db.doc('teams/Alfa').get()).exists, false);
  for (const [account, role] of [[captain, 'Csapattag'], [deputy, 'Csapattag'], [teamMember, 'Csapattag']]) {
    const profile = (await db.doc('users/' + account.uid).get()).data();
    assert.equal(profile.team, '');
    assert.equal(profile.role, role);
  }
  assert.equal((await db.doc('sponsors/alfa-1').get()).exists, false);
  assert.equal((await db.doc('invites/pending@example.com').get()).get('status'), 'Visszavonva');
  assert.equal((await db.doc('invites/accepted@example.com').get()).get('status'), 'Elfogadva');

  // Másik csapat érintetlen marad.
  assert.ok((await db.doc('teams/Beta').get()).exists);
  const other = (await db.doc('users/' + otherTeam.uid).get()).data();
  assert.equal(other.team, 'Beta');
  assert.equal(other.role, 'Csapatkapitány');
  assert.ok((await db.doc('sponsors/beta-1').get()).exists);
  assert.equal((await db.doc('invites/beta@example.com').get()).get('status'), 'Függőben');
});

test('csapat törlése: FebruTális-csapattagság lekerül, a Diáknapok-adatok maradnak', async () => {
  const admin = await user('admin2.delete-team@example.com', {
    name: 'Főszervező', role: 'Főszervező', isVerified: true, accountStatus: 'active',
  });
  const febCaptain = await user('febcap.delete-team@example.com', {
    ...member('Gamma', 'Csapatkapitány'),
    eventMemberships: { februtalis: { teamId: 'feb-team-1', role: 'Csapatkapitány' } },
  });
  const febOther = await user('febother.delete-team@example.com', {
    ...member('', 'Csapattag'),
    eventMemberships: { februtalis: { teamId: 'feb-team-2', role: 'Csapattag' } },
  });
  await db.doc('teams/feb-team-1').set({ name: 'Feb Egy', nameKey: 'feb egy', eventType: 'februtalis', captainUid: febCaptain.uid });
  await db.doc('teams/feb-team-2').set({ name: 'Feb Kettő', nameKey: 'feb kettő', eventType: 'februtalis', captainUid: febOther.uid });

  const result = await call('deleteTeam', admin.token, { teamId: 'feb-team-1' });
  assert.equal(result.status, 200, JSON.stringify(result));
  assert.deepEqual(result.body, { status: 'deleted', members: 1, sponsors: 0, invites: 0 });

  const captainProfile = (await db.doc('users/' + febCaptain.uid).get()).data();
  assert.equal(captainProfile.eventMemberships?.februtalis, undefined);
  assert.equal(captainProfile.team, 'Gamma', 'a Diáknapok-csapat nem változik');
  assert.equal(captainProfile.role, 'Csapatkapitány', 'a Diáknapok-szerepkör nem változik');
  const otherProfile = (await db.doc('users/' + febOther.uid).get()).data();
  assert.equal(otherProfile.eventMemberships.februtalis.teamId, 'feb-team-2');
  assert.ok((await db.doc('teams/feb-team-2').get()).exists);
});

after(async () => {
  await deleteApp(app);
});
