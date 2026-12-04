import * as ImagePicker from 'expo-image-picker';
import { useCallback, useRef, useState } from 'react';

import { FEBRUTALIS_GALLERY_FOLDERS, GALLERY_FOLDERS } from '@/src/constants/gallery';
import type { EventSeason } from '@/src/constants/event-schedule';
import { useAuth } from '@/src/context/AuthContext';
import {
  deleteGalleryImage,
  GALLERY_PAGE_SIZE,
  getFolderImageCount,
  getGalleryImage,
  getGalleryPage,
  uploadGalleryImage,
  type GalleryCursor,
} from '@/src/services/gallery';
import { processImage } from '@/src/services/images';
import type { GalleryImage } from '@/src/types/gallery';

export function useGallery(eventType: EventSeason = 'diaknapok') {
  const { user } = useAuth();
  const uid = user?.uid;
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [imageCount, setImageCount] = useState(0);
  const [hasMoreImages, setHasMoreImages] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const cursorRef = useRef<GalleryCursor | null>(null);
  const requestIdRef = useRef(0);
  const loadingMoreRef = useRef(false);

  const refresh = useCallback(async (folder: string) => {
    const requestId = ++requestIdRef.current;
    cursorRef.current = null;
    setImages([]);
    setImageCount(0);
    setHasMoreImages(false);

    const [count, page] = await Promise.all([
      getFolderImageCount(folder, eventType),
      getGalleryPage(folder, eventType, null),
    ]);

    if (requestId !== requestIdRef.current) return;

    cursorRef.current = page.cursor;
    setImages(page.images.slice(0, GALLERY_PAGE_SIZE));
    setImageCount(count);
    setHasMoreImages(page.hasMore);
  }, [eventType]);

  const loadMore = useCallback(async (folder: string) => {
    const cursor = cursorRef.current;
    if (!cursor || loadingMoreRef.current) return;

    const requestId = requestIdRef.current;
    loadingMoreRef.current = true;
    setIsLoadingMore(true);
    try {
      const page = await getGalleryPage(folder, eventType, cursor);

      if (requestId !== requestIdRef.current) return;

      cursorRef.current = page.cursor;
      setImages((current) => [...current, ...page.images]);
      setHasMoreImages(page.hasMore);
    } finally {
      loadingMoreRef.current = false;
      if (requestId === requestIdRef.current) setIsLoadingMore(false);
    }
  }, [eventType]);

  const getFolderCounts = useCallback(async () => {
    const folders = eventType === 'februtalis' ? FEBRUTALIS_GALLERY_FOLDERS : GALLERY_FOLDERS;
    const entries = await Promise.all(folders.map(async (folder) => (
      [folder.id, await getFolderImageCount(folder.id, eventType)] as const
    )));
    return Object.fromEntries(entries) as Record<string, number>;
  }, [eventType]);

  const getImage = useCallback(
    (imageId: string) => getGalleryImage(imageId, eventType),
    [eventType],
  );

  const deleteImage = useCallback(
    (imageId: string) => deleteGalleryImage(imageId, eventType),
    [eventType],
  );

  const upload = useCallback(async (folder: string, uploadedBy: string) => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) throw new Error('permission-required');

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 1,
      base64: false,
    });

    if (result.canceled || !uid) return 0;

    setIsUploading(true);
    try {
      let uploadedCount = 0;
      for (const asset of result.assets) {
        const [{ uri: imageUri }, { uri: thumbUri }] = await Promise.all([
          processImage(asset.uri, { maxSide: 1600, quality: 0.7, maxBytes: 700000 }),
          processImage(asset.uri, { maxSide: 400, quality: 0.6, maxBytes: 40000 }),
        ]);
        await uploadGalleryImage({
          folder,
          eventType,
          uploadedBy: uploadedBy || 'Névtelen',
          uploaderUid: uid,
          imageUri,
          thumbUri,
        });
        uploadedCount += 1;
      }
      return uploadedCount;
    } finally {
      setIsUploading(false);
    }
  }, [eventType, uid]);

  return {
    images,
    imageCount,
    hasMoreImages,
    isLoadingMore,
    isUploading,
    refresh,
    loadMore,
    getFolderCounts,
    getImage,
    deleteImage,
    upload,
  };
}
