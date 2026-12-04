import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import type { EventSeason } from '@/src/constants/event-schedule';
import { useToast } from '@/src/context/ToastContext';
import { useAuth } from '@/src/context/AuthContext';
import { useTeams } from '@/src/hooks/use-teams';
import { normalizeUserTeamNames } from '@/src/services/admin-users';
import { deleteTeam } from '@/src/services/teams';
import type { Team } from '@/src/types/team';
import { confirmDestructive } from '@/src/utils/confirm';
import { requireHeadOrganizer } from '@/src/utils/head-organizer';

export function useTeamManagement(eventType: EventSeason) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { profile } = useAuth();
  const { teams, refresh: refreshTeams } = useTeams();

  useEffect(() => {
    refreshTeams(eventType).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);
      showToast(t('alerts.generic', { message }), 'error');
    });
  }, [eventType, refreshTeams, showToast, t]);

  const normalizeTeamNames = async () => {
    try {
      requireHeadOrganizer(profile?.role);
      const count = await normalizeUserTeamNames();
      showToast(t('admin.userTeamNamesNormalized', { count }));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      showToast(t('alerts.generic', { message }), 'error');
    }
  };

  const confirmDeleteTeam = (team: Team) => {
    const remove = async () => {
      try {
        requireHeadOrganizer(profile?.role);
        await deleteTeam(team.id);
        await refreshTeams(eventType);
        showToast(t('admin.teamDeleted', { team: team.name || team.id }));
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        showToast(t('alerts.generic', { message }), 'error');
      }
    };

    confirmDestructive({
      title: t('admin.deleteTeam'),
      message: t('admin.confirmDeleteTeam', { team: team.name || team.id }),
      confirmLabel: t('admin.deleteTeam'),
      cancelLabel: t('common.cancel'),
      onConfirm: () => void remove(),
    });
  };

  return { teams, normalizeTeamNames, confirmDeleteTeam };
}
