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
  where,
  type Query,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

import { db, functions } from '@/src/config/firebase';
import type { EventSeason } from '@/src/constants/event-schedule';
import type { Notification, NotificationAudience } from '@/src/types/notification';
import { optionalString } from '@/src/utils/optional-value';

const localNotificationIds = new Set<string>();

export function isLocallyCreatedNotification(id: string) {
  return localNotificationIds.has(id);
}

function toNotification(id: string, data: Record<string, unknown>): Notification {
  return {
    id,
    title: optionalString(data.title) ?? '',
    body: optionalString(data.body) ?? '',
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : null,
    createdBy: optionalString(data.createdBy) ?? '',
    createdByName: optionalString(data.createdByName) ?? '',
    eventType: data.eventType === 'februtalis' ? 'februtalis' : 'diaknapok',
    audience: data.audience === 'captains' || data.audience === 'organizers'
      ? data.audience
      : 'everyone',
  };
}

const LATEST_NOTIFICATION_LIMIT = 50;
let hasRequestedNotificationBackfill = false;

function lacksTargetingFields(data: Record<string, unknown>) {
  return !['diaknapok', 'februtalis'].includes(data.eventType as string)
    || !['everyone', 'captains', 'organizers'].includes(data.audience as string);
}

// A régi (célcsoport nélküli) értesítések a nem főszervezőknek nem látszanának; a főszervező
// kliense ezért munkamenetenként egyszer kéri a hiányzó mezők pótlását.
function requestNotificationBackfill() {
  if (hasRequestedNotificationBackfill) return;
  hasRequestedNotificationBackfill = true;
  const backfill = httpsCallable<void, { updated: number }>(functions, 'backfillNotificationDefaults');
  // Munkamenetenként egyszer próbáljuk. Hiba (pl. a függvény még nincs kitelepítve) esetén csak
  // naplózunk, felugró hibajelzés nélkül: a régi értesítéseket ilyenkor csak a főszervező látja.
  void backfill().catch((error: unknown) => {
    console.log('A régi értesítések célcsoportjának pótlása most nem sikerült:', error);
  });
}

/** 'all': a főszervező minden értesítést lát; egyébként csak az adott esemény célcsoportjait. */
export type NotificationScope = 'all' | { eventType: EventSeason; audiences: NotificationAudience[] };

export function subscribeToLatestNotifications(
  scope: NotificationScope,
  onChange: (notifications: Notification[], isFromServer: boolean) => void,
  onError: (error: Error) => void,
) {
  const notificationsCollection = collection(db, 'notifications');
  // A Firestore-szabály csak a célcsoportnak szóló értesítést engedi olvasni, ezért a nem
  // főszervezői lekérdezéseknek célcsoportonként, eseményre szűrve kell futniuk.
  const queries: Query[] = scope === 'all'
    ? [query(notificationsCollection, orderBy('createdAt', 'desc'), limit(LATEST_NOTIFICATION_LIMIT))]
    : scope.audiences.map((audience) => query(
      notificationsCollection,
      where('eventType', '==', scope.eventType),
      where('audience', '==', audience),
      orderBy('createdAt', 'desc'),
      limit(LATEST_NOTIFICATION_LIMIT),
    ));

  const results = new Map<number, { notifications: Notification[]; isFromServer: boolean }>();
  const emit = () => {
    if (results.size < queries.length) return;
    const merged = [...results.values()]
      .flatMap((result) => result.notifications)
      .sort((left, right) => (right.createdAt?.getTime() ?? Infinity) - (left.createdAt?.getTime() ?? Infinity))
      .slice(0, LATEST_NOTIFICATION_LIMIT);
    onChange(merged, [...results.values()].every((result) => result.isFromServer));
  };

  const unsubscribers = queries.map((notificationQuery, index) => onSnapshot(
    notificationQuery,
    { includeMetadataChanges: true },
    (snapshot) => {
      if (scope === 'all' && snapshot.docs.some((item) => lacksTargetingFields(item.data()))) {
        requestNotificationBackfill();
      }
      results.set(index, {
        notifications: snapshot.docs.map((item) => toNotification(item.id, item.data())),
        isFromServer: !snapshot.metadata.fromCache,
      });
      emit();
    },
    onError,
  ));
  return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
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
