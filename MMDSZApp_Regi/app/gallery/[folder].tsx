import { useEffect } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { GalleryScreen } from '@/src/screens/gallery-screen';
import { useAuth } from '@/src/context/AuthContext';
import { useGalleryNavigation } from '@/src/context/GalleryNavigationContext';
import { useGallery } from '@/src/hooks/use-gallery';
import { goBackOrHome } from '@/src/utils/navigation';
import { useEventSeason } from '@/src/context/EventSeasonContext';
import { useToast } from '@/src/context/ToastContext';

export default function GalleryFolderRoute() {
  const router = useRouter();
  const { showError } = useToast();
  const { folder } = useLocalSearchParams<{ folder: string }>();
  const { profile } = useAuth();
  const { eventType, eventConfig } = useEventSeason();
  const folders = eventConfig.galleryFolders;
  const { setImageIds } = useGalleryNavigation();
  const {
    images,
    imageCount,
    hasMoreImages,
    isLoadingMore,
    isUploading,
    refresh,
    loadMore,
    upload,
  } = useGallery(eventType);

  useEffect(() => {
    if (folder) void refresh(folder).catch(showError);
  }, [folder, refresh, showError]);

  if (!folder || !folders.some((entry) => entry.id === folder)) return null;

  const handleUpload = async () => {
    try {
      const count = await upload(folder, profile?.name ?? '');
      if (count > 0) await refresh(folder);
    } catch (error) {
      showError(error);
      if (error instanceof Error && error.message === 'image-too-large') {
        void refresh(folder).catch(showError);
      }
    }
  };

  return (
    <GalleryScreen
      selectedFolder={folder}
      folders={folders}
      images={images}
      folderCounts={{}}
      imageCount={imageCount}
      hasMoreImages={hasMoreImages}
      isLoadingMore={isLoadingMore}
      isUploading={isUploading}
      onBack={() => goBackOrHome(router)}
      onRefresh={() => { void refresh(folder).catch(showError); }}
      onSelectFolder={() => undefined}
      onUploadImage={() => { void handleUpload(); }}
      onSelectImage={(image, imageIds) => {
        setImageIds(folder, imageIds, eventType);
        router.push({
          pathname: '/gallery/[folder]/[imageId]',
          params: { folder, imageId: image.id },
        });
      }}
      onLoadMore={() => { void loadMore(folder).catch(showError); }}
    />
  );
}
