import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { RegisteredUsersScreen } from '@/src/screens/registered-users-screen';
import { useRegisteredUsers } from '@/src/hooks/admin/use-registered-users';
import { useAuth } from '@/src/context/AuthContext';
import { UserRole } from '@/src/types/auth';
import { canRole } from '@/src/constants/roles';
import { goBackOrHome } from '@/src/utils/navigation';
import { useEventSeason } from '@/src/context/EventSeasonContext';
import { useToast } from '@/src/context/ToastContext';
import { errorMessage } from '@/src/utils/error-message';
import { confirmAction } from '@/src/utils/confirm';

export default function RegisteredUsersRoute() {
  const { t } = useTranslation();
  const router = useRouter();
  const { profile, isLoading } = useAuth();
  const {
    registeredUsers,
    refreshRegisteredUsers,
    reviewRegistration,
    assignFebrutalisTeamCaptain,
  } = useRegisteredUsers();
  const { eventType } = useEventSeason();
  const { showToast, showError } = useToast();
  const [reviewingUserId, setReviewingUserId] = useState<string>();
  const canView = canRole(profile?.role, 'manageUsers');
  const canReview = profile?.role === UserRole.FOSZERVEZO && profile?.accountStatus !== 'disabled';
  const [loadState, setLoadState] = useState<{
    eventType: typeof eventType | null;
    status: 'loading' | 'loaded' | 'error';
    error?: string;
  }>({ eventType: null, status: 'loading' });

  useEffect(() => {
    if (!isLoading && !canView) router.replace('/');
  }, [isLoading, canView, router]);

  const loadUsers = useCallback(async (targetEventType: typeof eventType) => {
    setLoadState({ eventType: targetEventType, status: 'loading' });
    try {
      await refreshRegisteredUsers(targetEventType);
      setLoadState({ eventType: targetEventType, status: 'loaded' });
    } catch (error) {
      const message = errorMessage(error);
      setLoadState({ eventType: targetEventType, status: 'error', error: message });
    }
  }, [refreshRegisteredUsers]);

  useEffect(() => {
    if (isLoading || !canView) return;
    let isCurrent = true;
    void refreshRegisteredUsers(eventType)
      .then(() => {
        if (isCurrent) setLoadState({ eventType, status: 'loaded' });
      })
      .catch((error: unknown) => {
        if (!isCurrent) return;
        const message = errorMessage(error);
        setLoadState({ eventType, status: 'error', error: message });
      });

    return () => {
      isCurrent = false;
    };
  }, [canView, eventType, isLoading, refreshRegisteredUsers]);

  const handleReview = (userId: string, approved: boolean) => {
    if (!canReview || reviewingUserId) return;
    const perform = async () => {
      setReviewingUserId(userId);
      try {
        await reviewRegistration(userId, approved);
        await loadUsers(eventType);
        showToast(t(approved ? 'users.approved' : 'users.rejected'), 'success');
      } catch (error) {
        showError(error);
      } finally {
        setReviewingUserId(undefined);
      }
    };
    confirmAction({
      title: t('users.reviewTitle'),
      message: t(approved ? 'users.confirmApprove' : 'users.confirmReject'),
      confirmLabel: t(approved ? 'users.approve' : 'users.reject'),
      cancelLabel: t('common.cancel'),
      destructive: !approved,
      onConfirm: () => void perform(),
    });
  };

  const handleAssignCaptain = (teamKey: string, captainUid: string, captainName: string) => {
    const assign = async () => {
      try {
        await assignFebrutalisTeamCaptain(teamKey, captainUid);
        showToast(t('admin.februtalisCaptainAssigned'), 'success');
        await loadUsers(eventType);
      } catch (error) {
        showError(error);
      }
    };
    confirmAction({
      title: t('admin.confirmFebrutalisCaptain', { name: captainName }),
      message: '',
      confirmLabel: t('admin.assignFebrutalisCaptain'),
      cancelLabel: t('common.cancel'),
      destructive: false,
      onConfirm: () => void assign(),
    });
  };

  const hasCurrentEventState = loadState.eventType === eventType;

  if (isLoading || !canView) return null;
  return (
    <RegisteredUsersScreen
      users={hasCurrentEventState && loadState.status === 'loaded' ? registeredUsers : []}
      eventType={eventType}
      isLoading={!hasCurrentEventState || loadState.status === 'loading'}
      error={hasCurrentEventState && loadState.status === 'error' ? loadState.error ?? null : null}
      onBack={() => goBackOrHome(router)}
      onRefresh={() => void loadUsers(eventType)}
      canReviewRegistrations={canReview}
      reviewingUserId={reviewingUserId}
      onReviewRegistration={handleReview}
      onAssignCaptain={handleAssignCaptain}
    />
  );
}
