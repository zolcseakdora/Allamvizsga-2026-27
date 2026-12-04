import { UserRole } from '@/src/types/auth';

const ROLE_LABEL_KEYS: Record<UserRole, string> = {
  [UserRole.FOSZERVEZO]: 'roles.headOrganizer',
  [UserRole.SZERVEZO]: 'roles.organizer',
  [UserRole.ZSURI]: 'roles.jury',
  [UserRole.CSAPATKAPITANY]: 'roles.captain',
  [UserRole.ALCSAPATKAPITANY]: 'roles.deputy',
  [UserRole.CSAPATTAG]: 'roles.member',
};

export function roleLabel(role: UserRole | undefined, t: (key: string) => string) {
  return role ? t(ROLE_LABEL_KEYS[role]) : '—';
}
