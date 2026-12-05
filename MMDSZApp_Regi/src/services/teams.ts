import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

import { db, functions } from '@/src/config/firebase';
import type { EventSeason } from '@/src/constants/event-schedule';
import type { Team } from '@/src/types/team';
import { optionalString } from '@/src/utils/optional-value';

function toTeam(id: string, data: Record<string, unknown>): Team {
  return {
    id,
    eventType: data.eventType === 'februtalis' || data.eventType === 'diaknapok'
      ? data.eventType
      : undefined,
    name: optionalString(data.name),
    captainUid: optionalString(data.captainUid),
    logo: optionalString(data.logo),
    flag: optionalString(data.flag),
    description: optionalString(data.description),
    videoLink: optionalString(data.videoLink),
  };
}

function belongsToEvent(eventTypeField: unknown, eventType: EventSeason) {
  return eventType === 'februtalis'
    ? eventTypeField === 'februtalis'
    : eventTypeField === undefined || eventTypeField === 'diaknapok';
}

export async function getTeams(eventType: EventSeason): Promise<Team[]> {
  const snapshot = await getDocs(collection(db, 'teams'));
  return snapshot.docs
    .filter((team) => belongsToEvent(team.data().eventType, eventType))
    .map((team) => toTeam(team.id, team.data()));
}

export async function getTeam(teamId: string, eventType: EventSeason): Promise<Team | null> {
  const snapshot = await getDoc(doc(db, 'teams', teamId));
  if (!snapshot.exists()) return null;
  if (eventType === 'februtalis' && snapshot.data().eventType !== 'februtalis') return null;
  return toTeam(snapshot.id, snapshot.data());
}

export async function saveTeam(teamId: string, data: Partial<Team>, eventType: EventSeason) {
  await setDoc(doc(db, 'teams', teamId), eventType === 'februtalis'
    ? { ...data, eventType }
    : { ...data, name: teamId }, { merge: true });
}

// A törlést a backend végzi, mert a tagok csapat-hivatkozását, a szponzorokat és a
// függő meghívókat is rendbe kell tenni (ezekhez a kliensnek nincs jogosultsága).
export async function deleteTeam(teamId: string) {
  const removeTeam = httpsCallable<
    { teamId: string },
    { status: 'deleted'; members: number; sponsors: number; invites: number }
  >(functions, 'deleteTeam');
  const result = await removeTeam({ teamId });
  return result.data;
}
