import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { EventSeason } from '@/src/constants/event-schedule';
import { useEventSeason } from '@/src/context/EventSeasonContext';
import { useToast } from '@/src/context/ToastContext';
import { usePendingUsers } from '@/src/hooks/admin/use-pending-users';
import type { PendingUser } from '@/src/types/admin-user';
import { errorMessage } from '@/src/utils/error-message';

export function usePendingVerifications({ autoLoad, canApprove }: { autoLoad: boolean; canApprove: boolean }) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { eventType } = useEventSeason();
  const { pendingUsers, refreshPendingUsers, approveUser } = usePendingUsers();
  const [loadedFor, setLoadedFor] = useState<EventSeason | null>(null);

  const showError = useCallback((error: unknown) => {
    const message = errorMessage(error);
    showToast(t('alerts.generic', { message }), 'error');
  }, [showToast, t]);

  const load = useCallback(async () => {
    await refreshPendingUsers(eventType);
    setLoadedFor(eventType);
  }, [eventType, refreshPendingUsers]);

  useEffect(() => {
    if (!autoLoad) return;
    refreshPendingUsers(eventType)
      .then(() => setLoadedFor(eventType))
      .catch(showError);
  }, [autoLoad, eventType, refreshPendingUsers, showError]);

  const approve = async (user: PendingUser) => {
    if (!canApprove) return;
    try {
      await approveUser(user.id, user.eventType, user.isLegacy);
      showToast(t('alerts.idApproved'), 'success');
    } catch (error) {
      showError(error);
    }
  };

  return {
    pendingUsers,
    isListVisible: loadedFor === eventType,
    load: () => {
      load().catch(showError);
    },
    approve,
  };
}
