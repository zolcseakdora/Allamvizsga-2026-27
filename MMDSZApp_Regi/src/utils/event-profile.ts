import { EVENT_CONFIG } from '@/src/constants/event-config';
import type { EventSeason } from '@/src/constants/event-schedule';
import { UserRole, type UserProfile } from '@/src/types/auth';
import { normalizeTeamName } from '@/src/utils/team-name';

type EventProfile = Pick<UserProfile, 'role' | 'team' | 'igazolas' | 'eventMemberships' | 'eventVerifications'>;

export function getEventTeamId(profile: EventProfile | null | undefined, eventType: EventSeason) {
  if (!profile) return '';
  if (EVENT_CONFIG[eventType].features.organizerAssignsTeams) {
    return profile.eventMemberships?.[eventType]?.teamId ?? '';
  }
  return normalizeTeamName(profile.team);
}

export function getEventVerificationImage(profile: EventProfile | null | undefined, eventType: EventSeason) {
  const verification = profile?.eventVerifications?.[eventType];
  if (verification) return verification.imageUrl;
  return EVENT_CONFIG[eventType].features.legacyVerification ? profile?.igazolas : undefined;
}

export function isEventOnlyOrganizer(profile: EventProfile | null | undefined, eventType: EventSeason) {
  return eventType === 'februtalis'
    && profile?.eventMemberships?.februtalis?.role === UserRole.SZERVEZO
    && profile.role !== UserRole.FOSZERVEZO;
}
