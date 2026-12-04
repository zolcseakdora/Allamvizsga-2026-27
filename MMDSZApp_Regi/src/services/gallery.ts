import { t } from 'i18next';
import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  Timestamp,
  where,
  writeBatch,
  type DocumentData,
  type QueryConstraint,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';

import { db, storage } from '@/src/config/firebase';
import type { EventSeason } from '@/src/constants/event-schedule';
import type { GalleryImage } from '@/src/types/gallery';

export const GALLERY_PAGE_SIZE = 24;

export type GalleryCursor = QueryDocumentSnapshot<DocumentData>;

export type GalleryPage = {
  images: GalleryImage[];
  cursor: GalleryCursor | null;
  hasMore: boolean;
};

export type GalleryUpload = {
  folder: string;
  eventType: EventSeason;
  uploadedBy: string;
  uploaderUid: string;
  imageUri: string;
  thumbUri: string;
};

function storedEventTypeOf(data: Record<string, unknown>): EventSeason {
  return data.eventType === 'februtalis' ? 'februtalis' : 'diaknapok';
}

function toGalleryImage(
  id: string,
  data: Record<string, unknown>,
  includeFullImage: boolean,
  eventType: EventSeason,
): GalleryImage | null {
  const storedEventType = storedEventTypeOf(data);
  if (storedEventType !== eventType) return null;

  const storedImage = typeof data.image === 'string' && data.image.length > 10 ? data.image : undefined;
  const thumb = typeof data.thumb === 'string' && data.thumb.length > 10 ? data.thumb : storedImage;
  const fallbackImage = includeFullImage ? storedImage ?? thumb : thumb ?? storedImage;
  if (!fallbackImage) return null;

  const createdAt = data.createdAt instanceof Timestamp
    ? data.createdAt.toDate()
    : data.createdAt instanceof Date
      ? data.createdAt
      : undefined;

  return {
    id,
    image: fallbackImage,
    thumb,
    category: typeof data.category === 'string' ? data.category : undefined,
    uploadedBy: typeof data.uploadedBy === 'string' ? data.uploadedBy : undefined,
    uploadedByUid: typeof data.uploadedByUid === 'string' ? data.uploadedByUid : undefined,
    createdAt,
    eventType: storedEventType,
  };
}

function folderQueryConstraints(folder: string, eventType: EventSeason): QueryConstraint[] {
  const constraints: QueryConstraint[] = [where('category', '==', folder)];
  if (eventType === 'februtalis') constraints.push(where('eventType', '==', 'februtalis'));
  constraints.push(orderBy('createdAt', 'desc'));
  return constraints;
}

async function imageBlob(uri: string) {
  const response = await fetch(uri);
  if (!response.ok) throw new Error(t('errors.galleryImageReadFailed'));
  return response.blob();
}

export async function getFolderImageCount(folder: string, eventType: EventSeason) {
  const folderQuery = query(collection(db, 'gallery'), where('category', '==', folder));
  const februtalisQuery = query(folderQuery, where('eventType', '==', 'februtalis'));
  if (eventType === 'februtalis') {
    const februtalisCount = await getCountFromServer(februtalisQuery);
    return februtalisCount.data().count;
  }

  const [allCount, februtalisCount] = await Promise.all([
    getCountFromServer(folderQuery),
    getCountFromServer(februtalisQuery),
  ]);
  return allCount.data().count - februtalisCount.data().count;
}

export async function getGalleryPage(
  folder: string,
  eventType: EventSeason,
  startCursor: GalleryCursor | null,
): Promise<GalleryPage> {
  let cursor = startCursor;
  let hasMore = true;
  const images: GalleryImage[] = [];

  while (images.length < GALLERY_PAGE_SIZE && hasMore) {
    const constraints = folderQueryConstraints(folder, eventType);
    if (cursor) constraints.push(startAfter(cursor));
    constraints.push(limit(GALLERY_PAGE_SIZE));
    const snapshot = await getDocs(query(collection(db, 'gallery'), ...constraints));
    cursor = snapshot.docs.at(-1) ?? cursor;
    hasMore = snapshot.docs.length === GALLERY_PAGE_SIZE;
    images.push(...snapshot.docs
      .map((item) => toGalleryImage(item.id, item.data(), false, eventType))
      .filter((item): item is GalleryImage => item !== null));
  }

  return { images, cursor, hasMore };
}

export async function getGalleryImage(imageId: string, eventType: EventSeason) {
  const [gallerySnapshot, imageSnapshot] = await Promise.all([
    getDoc(doc(db, 'gallery', imageId)),
    getDoc(doc(db, 'gallery_images', imageId)),
  ]);
  if (!gallerySnapshot.exists()) return null;
  const galleryData = gallerySnapshot.data();
  if (storedEventTypeOf(galleryData) !== eventType) return null;
  const fullImage = imageSnapshot.exists()
    ? imageSnapshot.data().image
    : galleryData.image;

  if (typeof fullImage !== 'string' || fullImage.length <= 10) return null;

  return toGalleryImage(imageId, { ...galleryData, image: fullImage }, true, eventType);
}

export async function deleteGalleryImage(imageId: string, eventType: EventSeason) {
  const imageSnapshot = await getDoc(doc(db, 'gallery', imageId));
  if (!imageSnapshot.exists()) return;
  if (storedEventTypeOf(imageSnapshot.data()) !== eventType) {
    throw new Error(t('errors.galleryEventMismatch'));
  }
  const fullImageSnapshot = await getDoc(doc(db, 'gallery_images', imageId));
  const imageUrl = fullImageSnapshot.data()?.image;
  const thumbUrl = imageSnapshot.data().thumb;
  const batch = writeBatch(db);
  batch.delete(doc(db, 'gallery', imageId));
  batch.delete(doc(db, 'gallery_images', imageId));
  await batch.commit();
  for (const url of [imageUrl, thumbUrl]) {
    if (typeof url !== 'string' || !url.startsWith('https://firebasestorage.googleapis.com/')) continue;
    const encodedPath = new URL(url).pathname.split('/o/')[1];
    if (encodedPath) await deleteObject(ref(storage, decodeURIComponent(encodedPath)));
  }
}

export async function uploadGalleryImage(upload: GalleryUpload) {
  const imageId = doc(collection(db, 'gallery')).id;
  const eventPrefix = `gallery/${upload.eventType}/${upload.uploaderUid}/${imageId}`;
  const imageRef = ref(storage, `${eventPrefix}/image.jpg`);
  const thumbRef = ref(storage, `${eventPrefix}/thumb.jpg`);
  let imageUploaded = false;
  let thumbUploaded = false;
  try {
    await uploadBytes(imageRef, await imageBlob(upload.imageUri), { contentType: 'image/jpeg' });
    imageUploaded = true;
    await uploadBytes(thumbRef, await imageBlob(upload.thumbUri), { contentType: 'image/jpeg' });
    thumbUploaded = true;
    const [image, thumb] = await Promise.all([getDownloadURL(imageRef), getDownloadURL(thumbRef)]);
    const batch = writeBatch(db);
    batch.set(doc(db, 'gallery', imageId), {
      image,
      thumb,
      category: upload.folder,
      eventType: upload.eventType,
      uploadedBy: upload.uploadedBy,
      uploadedByUid: upload.uploaderUid,
      createdAt: new Date(),
    });
    batch.set(doc(db, 'gallery_images', imageId), {
      image,
      eventType: upload.eventType,
      uploadedByUid: upload.uploaderUid,
    });
    await batch.commit();
  } catch (error) {
    await Promise.all([
      ...(imageUploaded ? [deleteObject(imageRef)] : []),
      ...(thumbUploaded ? [deleteObject(thumbRef)] : []),
    ]);
    throw error;
  }
}
