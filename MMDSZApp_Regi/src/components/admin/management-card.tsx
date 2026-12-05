import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { adminCardStyles } from '@/src/components/admin/admin-card-styles';
import { useEventSeason } from '@/src/context/EventSeasonContext';
import { useTeamManagement } from '@/src/hooks/admin/use-team-management';
import { colors } from '@/src/theme/colors';

export function ManagementCard({ isFebrutalisOrganizer }: { isFebrutalisOrganizer: boolean }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { eventType, eventConfig } = useEventSeason();
  const canEditTeams = !eventConfig.features.organizerAssignsTeams;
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
        <Text style={adminCardStyles.emptyState}>
          {t(eventConfig.labels.adminTeamsEmpty)}
        </Text>
      ) : (
        <View style={styles.teamList}>
          {teams.map((team) => (
            <View key={team.id} style={styles.teamRow}>
              <Text style={styles.teamName}>{team.name || team.id}</Text>
              {canEditTeams && (
                <TouchableOpacity style={styles.deleteButton} onPress={() => confirmDeleteTeam(team)}>
                  <Text style={styles.deleteButtonText}>{t('admin.deleteTeam')}</Text>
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

const styles = StyleSheet.create({
  teamList: { marginBottom: 12 },
  teamRow: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: colors.border, paddingVertical: 6 },
  teamName: { color: colors.textMuted, fontSize: 12, marginBottom: 5 },
  deleteButton: { paddingVertical: 8, paddingHorizontal: 10 },
  deleteButtonText: { color: colors.primary, fontWeight: 'bold' },
});
