import { doc, updateDoc } from 'firebase/firestore';

import { db } from '@/src/config/firebase';

export async function updateUserName(uid: string, name: string) {
  await updateDoc(doc(db, 'users', uid), { name });
}

export async function updateUserProfileImage(uid: string, profileImage: string) {
  await updateDoc(doc(db, 'users', uid), { profileImage });
}
