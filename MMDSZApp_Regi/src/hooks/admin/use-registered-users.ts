import { useCallback, useState } from 'react';

import type { EventSeason } from '@/src/constants/event-schedule';
import { useAuth } from '@/src/context/AuthContext';
import * as adminUsersService from '@/src/services/admin-users';
import { assignFebrutalisTeamCaptain as assignFebrutalisTeamCaptainCall } from '@/src/services/event-admin';
import type { RegisteredUser } from '@/src/types/admin-user';
import { requireHeadOrganizer } from '@/src/utils/head-organizer';

export function useRegisteredUsers() {
  const { profile } = useAuth();
  const role = profile?.role;
  const [registeredUsers, setRegisteredUsers] = useState<RegisteredUser[]>([]);

  const refreshRegisteredUsers = useCallback(async (eventType: EventSeason = 'diaknapok') => {
    setRegisteredUsers(await adminUsersService.getRegisteredUsers(eventType));
  }, []);

  const reviewRegistration = useCallback(async (userId: string, approved: boolean) => {
    requireHeadOrganizer(role);
    await adminUsersService.reviewRegistration(userId, approved);
    await refreshRegisteredUsers();
  }, [refreshRegisteredUsers, role]);

  const assignFebrutalisTeamCaptain = useCallback(async (teamKey: string, captainUid: string) => {
    requireHeadOrganizer(role);
    return assignFebrutalisTeamCaptainCall(teamKey, captainUid);
  }, [role]);

  return { registeredUsers, refreshRegisteredUsers, reviewRegistration, assignFebrutalisTeamCaptain };
}
