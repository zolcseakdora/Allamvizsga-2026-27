import { Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { adminCardStyles } from '@/src/components/admin/admin-card-styles';
import { useEventSeason } from '@/src/context/EventSeasonContext';
import { useTeamManagement } from '@/src/hooks/admin/use-team-management';

export function ManagementCard({ isFebrutalisOrganizer }: { isFebrutalisOrganizer: boolean }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { eventType, eventConfig } = useEventSeason();
  const canEditTeams = !eventConfig.features.organizerAssignsTeams;
  // Csapatot mindkét eseményen a főszervező törölhet (a deleteTeam függvény a FebruTális-csapatot is kezeli).
  const canDeleteTeams = !isFebrutalisOrganizer;
  const { teams, normalizeTeamNames, confirmDeleteTeam } = useTeamManagement(eventType);

  return (
    <View style={adminCardStyles.card}>
      <Text style={adminCardStyles.cardTitle}>🧰 {t('admin.management')}</Text>
      <TouchableOpacity style={adminCardStyles.outlineButton} onPress={() => router.push('/schedule')}>
        <Text style={adminCardStyles.outlineButtonText}>📅 {t('admin.managePrograms')}</Text>
      </TouchableOpacity>
      {!isFebrutalisOrganizer && (
        <>
          <TouchableOpacity
            style={adminCardStyles.outlineButton}
            onPress={() => router.replace({ pathname: '/admin', params: { section: 'verifications', at: String(Date.now()) } })}
          >
            <Text style={adminCardStyles.outlineButtonText}>🎓 {t('more.verification')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={adminCardStyles.outlineButton} onPress={() => router.push('/users')}>
            <Text style={adminCardStyles.outlineButtonText}>👥 {t('admin.registeredUsers')}</Text>
          </TouchableOpacity>
        </>
      )}
      {canEditTeams && (
        <TouchableOpacity style={adminCardStyles.outlineButton} onPress={() => void normalizeTeamNames()}>
          <Text style={adminCardStyles.outlineButtonText}>🧹 {t('admin.normalizeUserTeamNames')}</Text>
        </TouchableOpacity>
      )}
      <Text style={adminCardStyles.sectionSubtitle}>{t('admin.manageTeams')}</Text>
      {teams.length === 0 ? (
        <Text style={[adminCardStyles.emptyState, adminCardStyles.managedList]}>
          {t(eventConfig.labels.adminTeamsEmpty)}
        </Text>
      ) : (
        <View style={adminCardStyles.managedList}>
          {teams.map((team) => (
            <View key={team.id} style={adminCardStyles.managedRow}>
              <Text style={adminCardStyles.managedName}>{team.name || team.id}</Text>
              {canDeleteTeams && (
                <TouchableOpacity style={adminCardStyles.managedDeleteButton} onPress={() => confirmDeleteTeam(team)}>
                  <Text style={adminCardStyles.managedDeleteText}>{t('admin.deleteTeam')}</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </View>
      )}
      {!isFebrutalisOrganizer && (
        <TouchableOpacity
          style={[adminCardStyles.outlineButton, adminCardStyles.lastOutlineButton]}
          onPress={() => router.push('/invites')}
        >
          <Text style={adminCardStyles.outlineButtonText}>
            ✉️ {t(eventConfig.labels.adminInvitesButton)}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
