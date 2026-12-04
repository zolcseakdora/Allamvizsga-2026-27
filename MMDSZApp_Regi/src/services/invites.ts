import { t } from 'i18next';
import { httpsCallable } from 'firebase/functions';

import { functions } from '@/src/config/firebase';
import type { EventSeason } from '@/src/constants/event-schedule';
import type { AuthUser, InviteRedemptionResult, UserRole } from '@/src/types/auth';

type CreateInviteRequest = {
  email: string;
  role: UserRole;
  team?: string;
  eventType?: EventSeason;
};

type RedeemInviteResponse =
  | { status: 'none' }
  | { status: 'accepted'; team: string; eventType?: 'februtalis' };

export async function createInvite(request: CreateInviteRequest) {
  const callable = httpsCallable<CreateInviteRequest, { status: string }>(functions, 'createInvite');
  await callable({ ...request, email: request.email.trim().toLowerCase() });
}

export async function redeemPendingInvite(user: AuthUser): Promise<InviteRedemptionResult> {
  if (!user.emailVerified || !user.email) {
    return 'unverified';
  }

  const redeemInvite = httpsCallable<{ name?: string }, RedeemInviteResponse>(functions, 'redeemInvite');
  // A szerver az üres nevet elutasítja ("Érvénytelen név"), a hiányzót viszont
  // elfogadja, ezért nevet csak akkor küldünk, ha a fióknak van megjelenített neve.
  const displayName = user.displayName?.trim();
  const result = await redeemInvite(displayName ? { name: displayName } : {});

  if (result.data.status === 'none') {
    return 'none';
  }

  if (result.data.status === 'accepted' && typeof result.data.team === 'string') {
    return {
      status: 'accepted',
      team: result.data.team,
      ...(result.data.eventType === 'februtalis' ? { eventType: 'februtalis' as const } : {}),
    };
  }

  throw new Error(t('errors.invalidInviteResponse'));
}
