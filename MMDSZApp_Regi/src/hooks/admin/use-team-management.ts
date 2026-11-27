import { useEffect } from 'react';
import { Alert, Platform } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { EventSeason } from '@/src/constants/event-schedule';
import { useToast } from '@/src/context/ToastContext';
import { useAdmin } from '@/src/hooks/use-admin';
import type { Team } from '@/src/types/team';

export function useTeamManagement(eventType: EventSeason) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { teams, refreshTeams, deleteTeam, normalizeUserTeamNames } = useAdmin();

  useEffect(() => {
    refreshTeams(eventType).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);
      showToast(t('alerts.generic', { message }), 'error');
    });
  }, [eventType, refreshTeams, showToast, t]);

  const normalizeTeamNames = async () => {
    try {
      const count = await normalizeUserTeamNames();
      showToast(t('admin.userTeamNamesNormalized', { count }));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      showToast(t('alerts.generic', { message }), 'error');
    }
  };

  const confirmDeleteTeam = (team: Team) => {
    const remove = () => {
      deleteTeam(team.id, eventType)
        .then(() => showToast(t('admin.teamDeleted', { team: team.name || team.id })))
        .catch((error: unknown) => {
          const message = error instanceof Error ? error.message : String(error);
          showToast(t('alerts.generic', { message }), 'error');
        });
    };

    const title = t('admin.deleteTeam');
    const message = t('admin.confirmDeleteTeam', { team: team.name || team.id });
    if (Platform.OS === 'web') {
      if (window.confirm(`${title}\n\n${message}`)) remove();
      return;
    }
    Alert.alert(title, message, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('admin.deleteTeam'), style: 'destructive', onPress: remove },
    ]);
  };

  return { teams, normalizeTeamNames, confirmDeleteTeam };
}
