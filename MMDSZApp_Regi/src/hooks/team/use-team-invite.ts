import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useToast } from '@/src/context/ToastContext';
import { createInvite } from '@/src/services/invites';
import { UserRole } from '@/src/types/auth';

export type TeamInviteRole = UserRole.CSAPATTAG | UserRole.ALCSAPATKAPITANY;

export function useTeamInvite(teamId: string, canInvite: boolean) {
  const { t } = useTranslation();
  const { showToast, showError } = useToast();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<TeamInviteRole>(UserRole.CSAPATTAG);

  const send = async () => {
    if (!canInvite) {
      showToast(t('alerts.inviteNotAllowed'), 'error');
      return;
    }
    if (!email.trim() || !teamId) {
      showToast(t('alerts.inviteEmailRequired'), 'error');
      return;
    }

    try {
      await createInvite({ email, role, team: teamId });
      setEmail('');
      showToast(t('teamManagement.inviteQueued'), 'success');
    } catch (error) {
      showError(error);
    }
  };

  return { email, role, setEmail, setRole, send };
}
