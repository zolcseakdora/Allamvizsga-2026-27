import { httpsCallable } from 'firebase/functions';

import { functions } from '@/src/config/firebase';
import type { EventSeason } from '@/src/constants/event-schedule';
import type { UserRole } from '@/src/types/auth';

type CreateInviteRequest = {
  email: string;
  role: UserRole;
  team?: string;
  eventType?: EventSeason;
};

export async function createInvite(request: CreateInviteRequest) {
  const callable = httpsCallable<CreateInviteRequest, { status: string }>(functions, 'createInvite');
  await callable({ ...request, email: request.email.trim().toLowerCase() });
}
