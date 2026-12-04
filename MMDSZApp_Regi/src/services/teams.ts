import { collection, deleteDoc, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';

import { db } from '@/src/config/firebase';
import type { EventSeason } from '@/src/constants/event-schedule';
import type { Team } from '@/src/types/team';

function toTeam(id: string, data: Record<string, unknown>): Team {
  return {
    id,
    eventType: data.eventType === 'februtalis' || data.eventType === 'diaknapok'
      ? data.eventType
      : undefined,
    name: typeof data.name === 'string' ? data.name : undefined,
    captainUid: typeof data.captainUid === 'string' ? data.captainUid : undefined,
    logo: typeof data.logo === 'string' ? data.logo : undefined,
    flag: typeof data.flag === 'string' ? data.flag : undefined,
    description: typeof data.description === 'string' ? data.description : undefined,
    videoLink: typeof data.videoLink === 'string' ? data.videoLink : undefined,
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

export async function deleteTeam(teamId: string) {
  await deleteDoc(doc(db, 'teams', teamId));
}
