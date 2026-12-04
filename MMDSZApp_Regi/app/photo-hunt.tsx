import { useEffect } from 'react';
import { useRouter } from 'expo-router';

import { PhotoHuntScreen } from '@/src/screens/photo-hunt-screen';
import { usePhotoHunt } from '@/src/hooks/use-photo-hunt';
import { goBackOrHome } from '@/src/utils/navigation';
import { useEventSeason } from '@/src/context/EventSeasonContext';
import { useToast } from '@/src/context/ToastContext';

export default function PhotoHuntRoute() {
  const router = useRouter();
  const { showError } = useToast();
  const { eventConfig } = useEventSeason();
  const isAvailable = eventConfig.features.photoHunt;
  const { progress, uploadingTaskId, refresh, upload } = usePhotoHunt();

  useEffect(() => {
    if (!isAvailable) {
      router.replace('/games');
      return;
    }
    void refresh();
  }, [isAvailable, refresh, router]);

  const handleUpload = async (taskId: number) => {
    if (!isAvailable) {
      router.replace('/games');
      return;
    }
    try {
      await upload(taskId);
    } catch (error) {
      showError(error);
    }
  };

  if (!isAvailable) return null;

  return (
    <PhotoHuntScreen
      progress={progress}
      uploadingTaskId={uploadingTaskId}
      onBack={() => goBackOrHome(router)}
      onRefresh={() => void refresh()}
      onUpload={handleUpload}
    />
  );
}
