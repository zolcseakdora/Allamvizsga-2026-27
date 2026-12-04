import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';

import { GalleryScreen } from '@/src/screens/gallery-screen';
import { useGallery } from '@/src/hooks/use-gallery';
import { useEventSeason } from '@/src/context/EventSeasonContext';
import { goBackOrHome } from '@/src/utils/navigation';
import { useToast } from '@/src/context/ToastContext';

export default function GalleryRoute() {
  const router = useRouter();
  const { showError } = useToast();
  const { eventType, eventConfig } = useEventSeason();
  const { getFolderCounts } = useGallery(eventType);
  const [folderCounts, setFolderCounts] = useState<Record<string, number>>({});
  const folders = eventConfig.galleryFolders;

  useEffect(() => {
    void getFolderCounts().then(setFolderCounts).catch((error: unknown) => {
      showError(error);
    });
  }, [getFolderCounts, showError]);

  return (
    <GalleryScreen
      selectedFolder={null}
      folders={folders}
      images={[]}
      folderCounts={folderCounts}
      imageCount={0}
      hasMoreImages={false}
      isLoadingMore={false}
      isUploading={false}
      onBack={() => goBackOrHome(router)}
      onRefresh={() => undefined}
      onSelectFolder={(folder) => router.push({ pathname: '/gallery/[folder]', params: { folder } })}
      onUploadImage={() => undefined}
      onSelectImage={() => undefined}
      onLoadMore={() => undefined}
    />
  );
}
