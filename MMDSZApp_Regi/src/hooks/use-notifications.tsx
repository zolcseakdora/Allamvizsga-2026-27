import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { useTranslation } from 'react-i18next';

import { useAuth } from '@/src/context/AuthContext';
import { useToast } from '@/src/context/ToastContext';
import { canAccessEventContent, canRole, getEventRole } from '@/src/constants/roles';
import {
  createNotification,
  deleteNotification as deleteNotificationById,
  isLocallyCreatedNotification,
  markNotificationsSeen,
  subscribeToLatestNotifications,
  subscribeToNotificationsSeenAt,
} from '@/src/services/notifications';
import { errorMessage } from '@/src/utils/error-message';
import { notificationAudiencesForRole } from '@/src/utils/notification-audience';
import { useEventSeason } from '@/src/context/EventSeasonContext';
import type { EventSeason } from '@/src/constants/event-schedule';
import type { Notification, NotificationAudience } from '@/src/types/notification';

export type { Notification };

type NotificationsContextValue = {
  notifications: Notification[];
  unreadNotificationIds: ReadonlySet<string>;
  unreadCount: number;
  latestNotification: Notification | null;
  isLoading: boolean;
  canRead: boolean;
  canSend: boolean;
  error: string | null;
  markAllSeen: () => Promise<void>;
  sendNotification: (
    title: string,
    body: string,
    eventType: EventSeason,
    audience: NotificationAudience,
  ) => Promise<void>;
  deleteNotification: (notificationId: string) => Promise<void>;
};

const NotificationsContext = createContext<NotificationsContextValue | undefined>(undefined);

export function NotificationsProvider({ children }: PropsWithChildren) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { user, profile } = useAuth();
  const { eventType } = useEventSeason();
  const canRead = Boolean(
    user
    && profile
    && canRole(profile.role, 'readNotifications')
    && canAccessEventContent(profile),
  );
  const canSend = canRole(profile?.role, 'sendNotifications');
  // Az adott eseményen betöltött szerepkör szerinti célcsoportok (a Firestore-szabállyal egyezően).
  const notificationAudiencesKey = notificationAudiencesForRole(getEventRole(profile, eventType)).join(',');
  const notificationAudiences = useMemo(
    () => notificationAudiencesKey.split(',') as NotificationAudience[],
    [notificationAudiencesKey],
  );
  const [notificationData, setNotificationData] = useState<{
    uid: string;
    eventType: EventSeason;
    notifications: Notification[];
  } | null>(null);
  const [seenAtData, setSeenAtData] = useState<{ uid: string; seenAt: number | null } | null>(null);
  const [localSeenAtData, setLocalSeenAtData] = useState<{ uid: string; seenAt: number } | null>(null);
  const localSeenAtRef = useRef<{ uid: string; seenAt: number } | null>(null);
  const [errorData, setErrorData] = useState<{ uid: string; error: string } | null>(null);
  const seenNotificationIds = useRef<Set<string> | null>(null);
  const hasServerBaseline = useRef(false);

  useEffect(() => {
    if (!user) {
      return;
    }

    return subscribeToNotificationsSeenAt(
      user.uid,
      (seenAt) => {
        setSeenAtData({ uid: user.uid, seenAt });
      },
      (snapshotError) => {
        setErrorData({ uid: user.uid, error: errorMessage(snapshotError) });
      },
    );
  }, [user]);

  useEffect(() => {
    if (!user || !canRead) {
      seenNotificationIds.current = null;
      hasServerBaseline.current = false;
      return;
    }

    seenNotificationIds.current = null;
    hasServerBaseline.current = false;
    return subscribeToLatestNotifications(
      canSend ? 'all' : { eventType, audiences: notificationAudiences },
      (latestNotifications, isFromServer) => {
        const nextNotifications = latestNotifications
          .filter((notification) => notification.eventType === eventType);

        const nextIds = new Set(nextNotifications.map((item) => item.id));
        if (hasServerBaseline.current && seenNotificationIds.current) {
          for (const notification of nextNotifications) {
            if (
              !seenNotificationIds.current.has(notification.id)
              && !isLocallyCreatedNotification(notification.id)
              && notification.title
            ) {
              showToast(t('notifications.newNotification', { title: notification.title }), 'info');
            }
          }
        }
        seenNotificationIds.current = nextIds;
        if (isFromServer) hasServerBaseline.current = true;
        setNotificationData({ uid: user.uid, eventType, notifications: nextNotifications });
        setErrorData(null);
      },
      (snapshotError) => {
        setNotificationData({ uid: user.uid, eventType, notifications: [] });
        setErrorData({ uid: user.uid, error: errorMessage(snapshotError) });
      },
    );
  }, [canRead, canSend, eventType, notificationAudiences, showToast, t, user]);

  const markAllSeen = useCallback(async () => {
    if (!user || !canRead) return;
    const previousLocalSeenAt = localSeenAtRef.current?.uid === user.uid
      ? localSeenAtRef.current
      : null;
    const nextLocalSeenAt = { uid: user.uid, seenAt: Date.now() };
    localSeenAtRef.current = nextLocalSeenAt;
    setLocalSeenAtData(nextLocalSeenAt);
    try {
      await markNotificationsSeen(user.uid);
    } catch (snapshotError) {
      localSeenAtRef.current = previousLocalSeenAt;
      setLocalSeenAtData(previousLocalSeenAt);
      throw snapshotError;
    }
  }, [canRead, user]);

  const sendNotification = useCallback(async (
    title: string,
    body: string,
    targetEventType: EventSeason,
    audience: NotificationAudience,
  ) => {
    if (!canSend || !user) {
      throw new Error(t('notifications.notAllowedToSend'));
    }
    await createNotification(title, body, targetEventType, audience);
  }, [canSend, t, user]);

  const deleteNotification = useCallback(async (notificationId: string) => {
    if (!canSend) {
      throw new Error(t('notifications.notAllowedToDelete'));
    }
    await deleteNotificationById(notificationId);
  }, [canSend, t]);

  const notifications = useMemo(
    () => canRead && user
      && notificationData?.uid === user.uid
      && notificationData.eventType === eventType
      ? notificationData.notifications
      : [],
    [canRead, eventType, notificationData, user],
  );
  const isLoading = Boolean(
    canRead && user
      && (notificationData?.uid !== user.uid || notificationData.eventType !== eventType),
  );
  const error = user && errorData?.uid === user.uid ? errorData.error : null;
  const effectiveSeenAt = user
    ? (localSeenAtData?.uid === user.uid ? localSeenAtData.seenAt : null)
      ?? (seenAtData?.uid === user.uid ? seenAtData.seenAt : null)
    : null;
  const unreadNotificationIds = useMemo(() => new Set(
    notifications
      .filter((notification) => (
        !notification.createdAt
        || effectiveSeenAt === null
        || notification.createdAt.getTime() > effectiveSeenAt
      ))
      .map((notification) => notification.id),
  ), [effectiveSeenAt, notifications]);
  const unreadCount = useMemo(() => notifications.reduce((count, notification) => {
    if (!notification.createdAt) return count + 1;
    return effectiveSeenAt === null || notification.createdAt.getTime() > effectiveSeenAt
      ? count + 1
      : count;
  }, 0), [effectiveSeenAt, notifications]);

  const value: NotificationsContextValue = {
    notifications,
    unreadNotificationIds,
    unreadCount,
    latestNotification: notifications[0] ?? null,
    isLoading,
    canRead,
    canSend,
    error,
    markAllSeen,
    sendNotification,
    deleteNotification,
  };

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationsProvider');
  }
  return context;
}
