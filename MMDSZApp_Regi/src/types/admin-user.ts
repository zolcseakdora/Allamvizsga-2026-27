import type { EventSeason } from '@/src/constants/event-schedule';
import type { UserRole } from '@/src/types/auth';

export type RegisteredUser = {
  id: string;
  name?: string;
  role?: UserRole;
  igazolas?: string;
  email?: string;
  requestedTeamName?: string;
  pendingRole?: UserRole;
  accountStatus?: string;
  membershipStatus?: string;
  teamName?: string;
  teamKey?: string;
  isVerified?: boolean;
  isFebrutalisCaptain?: boolean;
};

export type PendingUser = {
  id: string;
  name?: string;
  role?: UserRole;
  email?: string;
  team?: string;
  isVerified: boolean;
  accountStatus?: string;
  igazolas: string;
  eventType: EventSeason;
  isLegacy: boolean;
};
