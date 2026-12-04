import { useCallback, useState } from 'react';

import type { EventSeason } from '@/src/constants/event-schedule';
import { useAuth } from '@/src/context/AuthContext';
import * as adminUsersService from '@/src/services/admin-users';
import type { PendingUser } from '@/src/types/admin-user';
import { requireHeadOrganizer } from '@/src/utils/head-organizer';

export function usePendingUsers() {
  const { profile } = useAuth();
  const role = profile?.role;
  const [pendingUsers, setPendingUsers] = useState<PendingUser[]>([]);

  const refreshPendingUsers = useCallback(async (eventType: EventSeason = 'diaknapok') => {
    setPendingUsers(await adminUsersService.getPendingUsers(eventType));
  }, []);

  const approveUser = useCallback(async (userId: string, eventType: EventSeason, isLegacy: boolean) => {
    requireHeadOrganizer(role);
    await adminUsersService.approveUser(userId, eventType, isLegacy);
    await refreshPendingUsers(eventType);
  }, [refreshPendingUsers, role]);

  return { pendingUsers, refreshPendingUsers, approveUser };
}
