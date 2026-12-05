import { t } from 'i18next';
import { useCallback, useState } from 'react';

import type { EventSeason } from '@/src/constants/event-schedule';
import * as teamsService from '@/src/services/teams';
import type { Team } from '@/src/types/team';
import { normalizeTeamName } from '@/src/utils/team-name';

export function useTeams() {
  const [teams, setTeams] = useState<Team[]>([]);

  const refresh = useCallback(async (eventType: EventSeason = 'diaknapok') => {
    setTeams(await teamsService.getTeams(eventType));
  }, []);

  const getTeam = useCallback(async (teamName: string, eventType: EventSeason = 'diaknapok') => {
    const normalizedName = normalizeTeamName(teamName);
    if (!normalizedName) return null;
    return teamsService.getTeam(normalizedName, eventType);
  }, []);

  const saveTeam = useCallback(async (
    teamName: string,
    data: Partial<Team>,
    eventType: EventSeason = 'diaknapok',
  ) => {
    const normalizedName = normalizeTeamName(teamName);
    if (!normalizedName) throw new Error(t('errors.teamNameEmpty'));
    await teamsService.saveTeam(normalizedName, data, eventType);
  }, []);

  return { teams, refresh, getTeam, saveTeam };
}
