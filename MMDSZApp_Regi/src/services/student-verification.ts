import { t } from 'i18next';
import { collection, doc, onSnapshot } from 'firebase/firestore';
import { ref, uploadBytes } from 'firebase/storage';
import { httpsCallable } from 'firebase/functions';

import { db, functions, storage } from '@/src/config/firebase';
import type { EventSeason } from '@/src/constants/event-schedule';

export function subscribeToPendingVerificationCount(
  eventType: EventSeason,
  onCount: (count: number) => void,
  onError: (error: Error) => void,
) {
  return onSnapshot(
    collection(db, 'users'),
    (snapshot) => {
      const count = snapshot.docs.filter((user) => {
        const data = user.data();
        const verification = data.eventVerifications?.[eventType];
        return verification
          ? verification.status !== 'approved'
          : eventType === 'diaknapok'
            && typeof data.igazolas === 'string'
            && data.isVerified !== true;
      }).length;
      onCount(count);
    },
    onError,
  );
}

export async function uploadStudentVerification(
  uri: string,
  uid: string,
  eventType: EventSeason,
) {
  const response = await fetch(uri);
  if (!response.ok) {
    throw new Error(t('errors.verificationImageUnreadable'));
  }
  const imageBlob = await response.blob();
  const fileId = doc(collection(db, 'student-verifications')).id;
  const storagePath = `student-verifications/${uid}/${eventType}/${fileId}.jpg`;
  await uploadBytes(ref(storage, storagePath), imageBlob, { contentType: 'image/jpeg' });

  const submit = httpsCallable<
    { eventType: EventSeason; storagePath: string },
    { imageUrl: string }
  >(functions, 'submitStudentVerification');
  const result = await submit({ eventType, storagePath });
  return result.data.imageUrl;
}
