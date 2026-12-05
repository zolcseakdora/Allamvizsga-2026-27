import type { NotificationAudience } from '@/src/types/notification';

const CAPTAIN_ROLES = ['Csapatkapitány', 'Alcsapatkapitány'];

/**
 * Az adott eseményen betöltött szerepkörhöz (getEventRole) tartozó értesítési célcsoportok.
 * A Firestore-szabály (canReadNotification) ugyanezt engedi; a főszervező minden értesítést lát.
 */
export function notificationAudiencesForRole(eventRole: string | undefined): NotificationAudience[] {
  const audiences: NotificationAudience[] = ['everyone'];
  if (eventRole && CAPTAIN_ROLES.includes(eventRole)) audiences.push('captains');
  if (eventRole === 'Szervező') audiences.push('organizers');
  return audiences;
}
