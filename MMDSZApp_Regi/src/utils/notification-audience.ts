import type { UserRole } from '@/src/types/auth';
import type { NotificationAudience } from '@/src/types/notification';

// Csak típusként importálható: a node --test (strip-types) az enumot futásidőben nem tudja betölteni.
// A `${UserRole}` típus miatt a tsc jelzi, ha egy név nem létező szerepkör.
type RoleName = `${UserRole}`;

const CAPTAIN_ROLES: readonly RoleName[] = ['Csapatkapitány', 'Alcsapatkapitány'];
const ORGANIZER_ROLE: RoleName = 'Szervező';

/**
 * Az adott eseményen betöltött szerepkörhöz (getEventRole) tartozó értesítési célcsoportok.
 * A Firestore-szabály (canReadNotification) ugyanezt engedi; a főszervező minden értesítést lát.
 */
export function notificationAudiencesForRole(eventRole: RoleName | undefined): NotificationAudience[] {
  const audiences: NotificationAudience[] = ['everyone'];
  if (eventRole && CAPTAIN_ROLES.includes(eventRole)) audiences.push('captains');
  if (eventRole === ORGANIZER_ROLE) audiences.push('organizers');
  return audiences;
}
