import { t } from 'i18next';

import { UserRole } from '@/src/types/auth';

export function requireHeadOrganizer(role: UserRole | undefined) {
  if (role !== UserRole.FOSZERVEZO) {
    throw new Error(t('errors.headOrganizerOnlyTeams'));
  }
}
