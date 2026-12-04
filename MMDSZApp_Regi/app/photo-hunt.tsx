import { useEffect } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { PhotoHuntScreen } from '@/src/screens/photo-hunt-screen';
import { usePhotoHunt } from '@/src/hooks/use-photo-hunt';
import { goBackOrHome } from '@/src/utils/navigation';
import { useEventSeason } from '@/src/context/EventSeasonContext';
import { errorMessage } from '@/src/utils/error-message';

export default function PhotoHuntRoute() {
  const router = useRouter();
  const { t } = useTranslation();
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
      if (error instanceof Error && error.message === 'permission-required') {
        Alert.alert(t('alerts.permissionRequired'));
        return;
      }
      if (error instanceof Error && error.message === 'image-too-large') {
        Alert.alert(t('alerts.imageTooLarge'));
        return;
      }
      const message = errorMessage(error);
      Alert.alert(t('alerts.generic', { message }));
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
