import * as ImagePicker from 'expo-image-picker';
import { useCallback, useState } from 'react';

import { useAuth } from '@/src/context/AuthContext';
import { processImage } from '@/src/services/images';
import { getCompletedPhotoHuntTaskIds, savePhotoHuntUpload } from '@/src/services/photo-hunt';

export function usePhotoHunt() {
  const { user } = useAuth();
  const uid = user?.uid;
  const [progress, setProgress] = useState<Record<number, boolean>>({});
  const [uploadingTaskId, setUploadingTaskId] = useState<number | null>(null);

  const refresh = useCallback(async () => {
    if (!uid) return;

    const taskIds = await getCompletedPhotoHuntTaskIds(uid);
    const nextProgress: Record<number, boolean> = {};
    taskIds.forEach((taskId) => {
      nextProgress[taskId] = true;
    });
    setProgress(nextProgress);
  }, [uid]);

  const upload = useCallback(async (taskId: number) => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) throw new Error('permission-required');

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 1,
      base64: false,
    });

    const uri = result.canceled ? undefined : result.assets[0]?.uri;
    if (!uri || !uid) return;

    setUploadingTaskId(taskId);
    try {
      const { dataUrl } = await processImage(uri, { maxSide: 1600, quality: 0.7, maxBytes: 700000 });
      await savePhotoHuntUpload(uid, taskId, dataUrl);
      setProgress((currentProgress) => ({ ...currentProgress, [taskId]: true }));
    } finally {
      setUploadingTaskId(null);
    }
  }, [uid]);

  return { progress, uploadingTaskId, refresh, upload };
}
