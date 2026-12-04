import { doc, FirestoreError, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';

import { db } from '@/src/config/firebase';
import { teamNameKey } from '@/src/utils/team-name';

export class EventRegistrationExistsError extends Error {
  constructor() {
    super('event-registration-exists');
    this.name = 'EventRegistrationExistsError';
  }
}

function februtalisRegistrationRef(uid: string) {
  return doc(db, 'event_registrations', `${uid}_februtalis`);
}

function isPermissionDenied(error: unknown) {
  return error instanceof FirestoreError && error.code === 'permission-denied';
}

export async function getFebrutalisRegistration(uid: string): Promise<{ teamName: string } | null> {
  try {
    const snapshot = await getDoc(februtalisRegistrationRef(uid));
    const teamName: unknown = snapshot.get('teamName');
    return snapshot.exists() && typeof teamName === 'string' ? { teamName } : null;
  } catch (error) {
    if (isPermissionDenied(error)) return null;
    throw error;
  }
}

export async function createFebrutalisRegistration(uid: string, teamName: string) {
  try {
    await setDoc(februtalisRegistrationRef(uid), {
      uid,
      eventType: 'februtalis',
      teamName,
      teamKey: teamNameKey(teamName),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    if (isPermissionDenied(error)) throw new EventRegistrationExistsError();
    throw error;
  }
}
