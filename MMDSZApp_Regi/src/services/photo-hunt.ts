import { collection, doc, getDocs, setDoc } from 'firebase/firestore';

import { db } from '@/src/config/firebase';

export async function getCompletedPhotoHuntTaskIds(uid: string): Promise<number[]> {
  const snapshot = await getDocs(collection(db, 'photohunt_uploads'));
  return snapshot.docs.flatMap((item) => {
    const data = item.data();
    return data.userId === uid && typeof data.taskId === 'number' ? [data.taskId] : [];
  });
}

export async function savePhotoHuntUpload(uid: string, taskId: number, file: string) {
  await setDoc(doc(db, 'photohunt_uploads', `${uid}_${taskId}`), {
    taskId,
    userId: uid,
    file,
    uploadedAt: new Date(),
  });
}
