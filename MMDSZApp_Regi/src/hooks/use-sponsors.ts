import { t } from 'i18next';
import { useCallback, useState } from 'react';

import { useAuth } from '@/src/context/AuthContext';
import * as sponsorsService from '@/src/services/sponsors';
import { UserRole } from '@/src/types/auth';
import type { Sponsor } from '@/src/types/sponsor';
import { normalizeTeamName } from '@/src/utils/team-name';

export function useSponsors() {
  const { profile } = useAuth();
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);

  const requireTeamManager = useCallback(() => {
    const team = normalizeTeamName(profile?.team ?? '');
    const isCaptain = profile?.role === UserRole.CSAPATKAPITANY
      || profile?.role === UserRole.ALCSAPATKAPITANY;
    if (!profile?.isVerified || !isCaptain || !team) {
      throw new Error(t('errors.sponsorsCaptainOnly'));
    }
    return team;
  }, [profile]);

  const requireOwnSponsor = useCallback((sponsorId: string, team: string) => {
    const existing = sponsors.find((item) => item.id === sponsorId);
    if (!existing || existing.team !== team) {
      throw new Error("Sponsor does not belong to the signed-in user's team");
    }
  }, [sponsors]);

  const refreshSponsors = useCallback(async () => {
    setSponsors(await sponsorsService.getSponsors());
  }, []);

  const addSponsor = useCallback(async (sponsor: { name: string; logo: string }) => {
    const team = requireTeamManager();
    const name = sponsor.name.trim();
    if (!name || !sponsor.logo) throw new Error(t('errors.sponsorFieldsRequired'));
    await sponsorsService.createSponsor(team, { name, logo: sponsor.logo });
    await refreshSponsors();
  }, [refreshSponsors, requireTeamManager]);

  const updateSponsor = useCallback(async (
    sponsorId: string,
    sponsor: { name: string; logo: string },
  ) => {
    const team = requireTeamManager();
    requireOwnSponsor(sponsorId, team);
    const name = sponsor.name.trim();
    if (!name || !sponsor.logo) throw new Error(t('errors.sponsorFieldsRequired'));
    await sponsorsService.updateSponsor(sponsorId, { name, logo: sponsor.logo });
    await refreshSponsors();
  }, [refreshSponsors, requireOwnSponsor, requireTeamManager]);

  const deleteSponsor = useCallback(async (sponsorId: string) => {
    const team = requireTeamManager();
    requireOwnSponsor(sponsorId, team);
    await sponsorsService.deleteSponsor(sponsorId);
    await refreshSponsors();
  }, [refreshSponsors, requireOwnSponsor, requireTeamManager]);

  return { sponsors, refreshSponsors, addSponsor, updateSponsor, deleteSponsor };
}
