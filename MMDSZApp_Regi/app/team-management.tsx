import { useCallback, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { canRole, getEventRole } from '@/src/constants/roles';
import { useAuth } from '@/src/context/AuthContext';
import { useEventSeason } from '@/src/context/EventSeasonContext';
import { useToast } from '@/src/context/ToastContext';
import { useSponsorForm } from '@/src/hooks/team/use-sponsor-form';
import { useTeamInvite } from '@/src/hooks/team/use-team-invite';
import { useTeamProfileForm } from '@/src/hooks/team/use-team-profile-form';
import { TeamManagementScreen } from '@/src/screens/team-management-screen';
import { errorMessage } from '@/src/utils/error-message';
import { getEventTeamId } from '@/src/utils/event-profile';
import { goBackOrHome } from '@/src/utils/navigation';

export default function TeamManagementRoute() {
  const router = useRouter();
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { profile, isLoading } = useAuth();
  const { eventType, eventConfig } = useEventSeason();
  const { organizerAssignsTeams } = eventConfig.features;
  const teamId = getEventTeamId(profile, eventType);
  const canManageTeam = canRole(getEventRole(profile, eventType), 'inviteMembers')
    && (organizerAssignsTeams ? Boolean(teamId) : profile?.isVerified === true);

  const teamProfile = useTeamProfileForm(teamId, eventType, organizerAssignsTeams);
  const invite = useTeamInvite(teamId, canManageTeam && !organizerAssignsTeams);
  const sponsorForm = useSponsorForm(teamId);
  const { load: loadTeam } = teamProfile;
  const { refresh: refreshSponsors } = sponsorForm;

  useEffect(() => {
    if (!isLoading && !canManageTeam) router.replace('/');
  }, [canManageTeam, isLoading, router]);

  const refresh = useCallback(() => {
    if (!canManageTeam) return;
    Promise.all([loadTeam(), refreshSponsors()]).catch((error: unknown) => {
      showToast(t('alerts.generic', { message: errorMessage(error) }), 'error');
    });
  }, [canManageTeam, loadTeam, refreshSponsors, showToast, t]);

  useEffect(() => {
    const timer = setTimeout(refresh, 0);
    return () => clearTimeout(timer);
  }, [refresh]);

  return (
    <TeamManagementScreen
      teamName={teamProfile.displayName}
      sponsors={sponsorForm.sponsors}
      teamDescription={teamProfile.description}
      teamVideoLink={teamProfile.videoLink}
      teamLogo={teamProfile.logo}
      teamFlag={teamProfile.flag}
      uploadingImage={teamProfile.uploadingImage}
      inviteEmail={invite.email}
      inviteRole={invite.role}
      sponsorName={sponsorForm.name}
      sponsorLogo={sponsorForm.logo}
      editingSponsor={sponsorForm.isEditing}
      isManagingSponsors={sponsorForm.isBusy}
      onBack={() => goBackOrHome(router)}
      onRefresh={refresh}
      onDescriptionChange={teamProfile.setDescription}
      onVideoLinkChange={teamProfile.setVideoLink}
      onUploadTeamImage={(type) => void teamProfile.uploadImage(type)}
      onSaveTeamData={() => void teamProfile.save()}
      onInviteEmailChange={invite.setEmail}
      onInviteRoleChange={invite.setRole}
      onSendTeamInvite={() => void invite.send()}
      onSponsorNameChange={sponsorForm.setName}
      onPickSponsorLogo={() => void sponsorForm.pickLogo()}
      onSaveSponsor={() => void sponsorForm.save()}
      onCancelSponsorEdit={sponsorForm.clear}
      onEditSponsor={sponsorForm.edit}
      onDeleteSponsor={sponsorForm.confirmRemove}
    />
  );
}
