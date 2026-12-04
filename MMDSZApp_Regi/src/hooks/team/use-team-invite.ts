import { useState } from 'react';
import { Alert } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useToast } from '@/src/context/ToastContext';
import { createInvite } from '@/src/services/invites';
import { UserRole } from '@/src/types/auth';
import { errorMessage } from '@/src/utils/error-message';

export type TeamInviteRole = UserRole.CSAPATTAG | UserRole.ALCSAPATKAPITANY;

export function useTeamInvite(teamId: string, canInvite: boolean) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<TeamInviteRole>(UserRole.CSAPATTAG);

  const send = async () => {
    if (!canInvite) {
      Alert.alert(t('alerts.inviteNotAllowed'));
      return;
    }
    if (!email.trim() || !teamId) {
      Alert.alert(t('alerts.inviteEmailRequired'));
      return;
    }

    try {
      await createInvite({ email, role, team: teamId });
      setEmail('');
      showToast(t('teamManagement.inviteQueued'), 'success');
    } catch (error) {
      showToast(t('alerts.generic', { message: errorMessage(error) }), 'error');
    }
  };

  return { email, role, setEmail, setRole, send };
}
