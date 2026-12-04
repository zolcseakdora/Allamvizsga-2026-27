import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

import { db, functions } from '@/src/config/firebase';
import type { EventSeason } from '@/src/constants/event-schedule';
import type { Notification, NotificationAudience } from '@/src/types/notification';

const localNotificationIds = new Set<string>();

export function isLocallyCreatedNotification(id: string) {
  return localNotificationIds.has(id);
}

function toNotification(id: string, data: Record<string, unknown>): Notification {
  return {
    id,
    title: typeof data.title === 'string' ? data.title : '',
    body: typeof data.body === 'string' ? data.body : '',
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : null,
    createdBy: typeof data.createdBy === 'string' ? data.createdBy : '',
    createdByName: typeof data.createdByName === 'string' ? data.createdByName : '',
    eventType: data.eventType === 'februtalis' ? 'februtalis' : 'diaknapok',
    audience: data.audience === 'captains' || data.audience === 'organizers'
      ? data.audience
      : 'everyone',
  };
}

export function subscribeToLatestNotifications(
  onChange: (notifications: Notification[], isFromServer: boolean) => void,
  onError: (error: Error) => void,
) {
  const notificationQuery = query(
    collection(db, 'notifications'),
    orderBy('createdAt', 'desc'),
    limit(50),
  );
  return onSnapshot(
    notificationQuery,
    { includeMetadataChanges: true },
    (snapshot) => {
      const notifications = snapshot.docs.map((item) => toNotification(item.id, item.data()));
      onChange(notifications, !snapshot.metadata.fromCache);
    },
    onError,
  );
}

export function subscribeToNotificationsSeenAt(
  uid: string,
  onChange: (seenAt: number | null) => void,
  onError: (error: Error) => void,
) {
  return onSnapshot(
    doc(db, 'users', uid),
    (snapshot) => {
      const value: unknown = snapshot.data()?.notificationsSeenAt;
      onChange(value instanceof Timestamp ? value.toMillis() : null);
    },
    onError,
  );
}

export async function markNotificationsSeen(uid: string) {
  await updateDoc(doc(db, 'users', uid), { notificationsSeenAt: serverTimestamp() });
}

export async function deleteNotification(notificationId: string) {
  await deleteDoc(doc(db, 'notifications', notificationId));
}

export async function createNotification(
  title: string,
  body: string,
  eventType: EventSeason,
  audience: NotificationAudience,
) {
  const notificationRef = doc(collection(db, 'notifications'));
  localNotificationIds.add(notificationRef.id);
  if (localNotificationIds.size > 200) {
    const oldestId = localNotificationIds.values().next().value;
    if (oldestId) localNotificationIds.delete(oldestId);
  }

  try {
    const publish = httpsCallable<
      {
        title: string;
        body: string;
        eventType: EventSeason;
        audience: NotificationAudience;
        notificationId: string;
      },
      { notificationId: string }
    >(functions, 'publishNotification');
    await publish({
      title,
      body,
      eventType,
      audience,
      notificationId: notificationRef.id,
    });
  } catch (error) {
    localNotificationIds.delete(notificationRef.id);
    throw error;
  }
}
