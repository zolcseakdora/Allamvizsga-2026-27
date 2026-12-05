import type { EventSeason } from '@/src/constants/event-schedule';
import { UserRole, type UserProfile } from '@/src/types/auth';

export type Permission =
  | 'inviteOrganizers'
  | 'inviteMembers'
  | 'readNotifications'
  | 'sendNotifications'
  | 'manageAdmin'
  | 'manageGallery'
  | 'managePrograms'
  | 'manageUsers'
  | 'manageSponsors'
  | 'previewEvents'
  | 'reviewRegistrations'
  | 'scoreGames'
  | 'uploadIgazolas';

export type NavigationItem = {
  key: string;
  labelKey: string;
  route: '/' | '/schedule' | '/gallery' | '/games' | '/photo-hunt' | '/teams' | '/map'
    | '/notifications' | '/profile' | '/team-management' | '/admin' | '/users' | '/invites'
    | '/more' | null;
  icon: string;
  roles: readonly UserRole[];
  mobile: 'tab' | 'more';
  desktop: 'main' | 'organizing' | 'hidden';
  navigation?: 'push' | 'replace';
  modal?: boolean;
  params?: { section: 'verifications' };
  action?: 'logout';
};

const allRoles = Object.values(UserRole);
const organizers = [UserRole.FOSZERVEZO, UserRole.SZERVEZO] as const;
const juries = [UserRole.ZSURI] as const;
const captains = [UserRole.CSAPATKAPITANY, UserRole.ALCSAPATKAPITANY] as const;
const headOrganizer = [UserRole.FOSZERVEZO] as const;

export const navigationItems: readonly NavigationItem[] = [
  { key: 'home', labelKey: 'navigation.home', route: '/', icon: '🏠', roles: allRoles, mobile: 'more', desktop: 'main' },
  { key: 'programs', labelKey: 'navigation.programs', route: '/schedule', icon: '📅', roles: allRoles, mobile: 'tab', desktop: 'main' },
  { key: 'gallery', labelKey: 'navigation.gallery', route: '/gallery', icon: '🖼️', roles: allRoles, mobile: 'tab', desktop: 'main' },
  { key: 'games', labelKey: 'navigation.games', route: '/games', icon: '🎮', roles: allRoles, mobile: 'tab', desktop: 'main' },
  { key: 'teams', labelKey: 'navigation.teams', route: '/teams', icon: '🛡️', roles: allRoles, mobile: 'tab', desktop: 'main' },
  { key: 'map', labelKey: 'navigation.map', route: '/map', icon: '🗺️', roles: allRoles, mobile: 'more', desktop: 'main' },
  { key: 'notifications', labelKey: 'navigation.notifications', route: '/notifications', icon: '🔔', roles: allRoles, mobile: 'more', desktop: 'main', navigation: 'push' },
  { key: 'profile', labelKey: 'home.profile', route: '/profile', icon: '👤', roles: allRoles, mobile: 'more', desktop: 'hidden' },
  { key: 'teamManagement', labelKey: 'home.menuTeamManagement', route: '/team-management', icon: '⚙️', roles: captains, mobile: 'more', desktop: 'organizing' },
  { key: 'admin', labelKey: 'more.admin', route: '/admin', icon: '🛠️', roles: headOrganizer, mobile: 'more', desktop: 'organizing', modal: true },
  { key: 'users', labelKey: 'more.users', route: '/users', icon: '👥', roles: headOrganizer, mobile: 'more', desktop: 'organizing' },
  { key: 'invites', labelKey: 'more.invites', route: '/invites', icon: '✉️', roles: headOrganizer, mobile: 'more', desktop: 'organizing' },
  { key: 'logout', labelKey: 'common.logout', route: null, icon: '🚪', roles: allRoles, mobile: 'more', desktop: 'hidden', action: 'logout' },
];

export const can: Record<Permission, readonly UserRole[]> = {
  inviteOrganizers: [UserRole.FOSZERVEZO],
  inviteMembers: [...captains],
  readNotifications: [...allRoles],
  sendNotifications: [UserRole.FOSZERVEZO],
  manageAdmin: [UserRole.FOSZERVEZO],
  manageGallery: [UserRole.FOSZERVEZO],
  // A Firestore-szabály szerint programot a főszervező kezel; FebruTálison ezen felül a
  // csak arra az eseményre kijelölt szervező is (lásd canManagePrograms).
  managePrograms: [UserRole.FOSZERVEZO],
  // A regisztráltak listáját a Firestore-szabály és a listázó függvény is csak a főszervezőnek engedi.
  manageUsers: [UserRole.FOSZERVEZO],
  manageSponsors: [...captains],
  previewEvents: [UserRole.FOSZERVEZO],
  reviewRegistrations: [UserRole.FOSZERVEZO],
  scoreGames: [...organizers],
  uploadIgazolas: [...captains, UserRole.CSAPATTAG],
};

export const judgeRoles = [...juries] as const;

const teamRoles: readonly UserRole[] = [UserRole.CSAPATTAG, UserRole.CSAPATKAPITANY, UserRole.ALCSAPATKAPITANY];


export function getEventRole(
  profile: Pick<UserProfile, 'role' | 'eventMemberships'> | null | undefined,
  eventType: EventSeason,
): UserRole | undefined {
  if (!profile) return undefined;
  if (profile.role === UserRole.FOSZERVEZO || eventType === 'diaknapok') return profile.role;

  const februtalisRole = profile.eventMemberships?.februtalis?.role;
  if (februtalisRole) return februtalisRole;
  return teamRoles.includes(profile.role) ? UserRole.CSAPATTAG : profile.role;
}

export function canRole(role: UserRole | undefined, permission: Permission) {
  return role !== undefined && can[permission].includes(role);
}

/** Az esemény tartalmához a jóváhagyott fiókok és a főszervező férnek hozzá. */
export function canAccessEventContent(
  profile: Pick<UserProfile, 'role' | 'isVerified'> | null | undefined,
) {
  return Boolean(profile?.isVerified || canRole(profile?.role, 'previewEvents'));
}

const HIDDEN_FOR_EVENT_ONLY_ORGANIZER = ['users', 'invites'];

export function navigationItemsForRole(
  role: UserRole | undefined,
  group: NavigationItem['mobile'] | NavigationItem['desktop'],
  options: { eventOnlyOrganizer?: boolean } = {},
) {
  return navigationItems.filter((item) => (
    item[group === 'tab' || group === 'more' ? 'mobile' : 'desktop'] === group
    && role !== undefined
    && (item.roles.includes(role) || (item.key === 'admin' && options.eventOnlyOrganizer === true))
    && !(options.eventOnlyOrganizer && HIDDEN_FOR_EVENT_ONLY_ORGANIZER.includes(item.key))
  ));
}
