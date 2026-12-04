import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { UserRole } from '@/src/types/auth';
import type { RegisteredUser } from '@/src/types/admin-user';
import { roleLabel } from '@/src/utils/role-label';
import { isRegistrationReviewPending, registrationStatusKey, requestedRegistrationRole } from '@/src/utils/registration-review';
import { EVENT_CONFIG } from '@/src/constants/event-config';
import type { EventSeason } from '@/src/constants/event-schedule';
import { colors } from '@/src/theme/colors';

type RegisteredUsersScreenProps = {
  users: RegisteredUser[];
  eventType: EventSeason;
  isLoading: boolean;
  error: string | null;
  onBack: () => void;
  onRefresh: () => void;
  canReviewRegistrations: boolean;
  onReviewRegistration: (userId: string, approved: boolean) => void;
  reviewingUserId?: string;
  onAssignCaptain: (teamKey: string, captainUid: string, captainName: string) => void;
};

export function RegisteredUsersScreen({
  users,
  eventType,
  isLoading,
  error,
  onBack,
  onRefresh,
  canReviewRegistrations,
  onReviewRegistration,
  reviewingUserId,
  onAssignCaptain,
}: RegisteredUsersScreenProps) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const { features, labels } = EVENT_CONFIG[eventType];

  const renderStatusMessage = () => {
    if (error) return <Text style={styles.error}>{t('users.loadError', { message: error })}</Text>;
    if (isLoading) return <Text style={styles.emptyState}>{t('common.loading')}</Text>;
    if (labels.usersEmpty && users.length === 0) {
      return <Text style={styles.emptyState}>{t(labels.usersEmpty)}</Text>;
    }
    return null;
  };
  const statusMessage = renderStatusMessage();

  return (
    <SafeAreaView edges={['left', 'right']} style={styles.container}>
      <View style={styles.wrapper}>
        <View style={styles.header}>
          {width < 900 && <TouchableOpacity onPress={onBack}><Text style={styles.back}>← {t('common.back')}</Text></TouchableOpacity>}
          <TouchableOpacity onPress={onRefresh}><Text style={styles.refresh}>🔄 {t('common.refresh')}</Text></TouchableOpacity>
        </View>
        <Text style={styles.title}>👥 {t('users.title')}</Text>
        <ScrollView style={styles.list}>
          {statusMessage ?? users.map((user) => {
                  const pending = features.registrationReview && isRegistrationReviewPending(user);
                  const requestedRole = requestedRegistrationRole(user) as UserRole | undefined;
                  const isBusy = reviewingUserId === user.id;
                  return (
                    <View key={user.id} style={styles.card}>
                      <Text style={styles.name}>👤 {user.name || t('users.unnamed')}</Text>
                      {user.email ? <Text style={styles.detail}>{user.email}</Text> : null}
                      <Text style={styles.detail}>{t('users.currentRole', { role: roleLabel(user.role, t) })}</Text>
                      {pending && <Text style={styles.requested}>{t('users.requestedRole', { role: roleLabel(requestedRole, t) })}</Text>}
                      {features.registrationReview && (
                        <Text style={styles.detail}>{t('users.registrationStatus', { status: t(registrationStatusKey(user)) })}</Text>
                      )}
                      {user.requestedTeamName ? <Text style={styles.detail}>{t('users.requestedTeam', { team: user.requestedTeamName })}</Text> : null}
                      {features.organizerAssignsTeams && user.teamName ? (
                        <Text style={styles.detail}>{t('users.eventTeam', { team: user.teamName })}</Text>
                      ) : null}
                      <Text style={[styles.document, { color: user.igazolas ? colors.success : colors.primary }]}>
                        {user.igazolas ? `✅ ${t('users.idUploaded')}` : `❌ ${t('users.noId')}`}
                      </Text>
                      {pending && canReviewRegistrations && (
                        <View style={styles.actions}>
                          <TouchableOpacity disabled={isBusy} onPress={() => onReviewRegistration(user.id, true)} style={[styles.approve, isBusy && styles.disabled]}>
                            <Text style={styles.actionText}>{isBusy ? t('common.processing') : `✅ ${t('users.approve')}`}</Text>
                          </TouchableOpacity>
                          <TouchableOpacity disabled={isBusy} onPress={() => onReviewRegistration(user.id, false)} style={[styles.reject, isBusy && styles.disabled]}>
                            <Text style={styles.actionText}>❌ {t('users.reject')}</Text>
                          </TouchableOpacity>
                        </View>
                      )}
                      {features.organizerAssignsTeams && user.teamKey ? (
                        user.isVerified
                          ? (
                            <TouchableOpacity
                              style={styles.assignCaptainButton}
                              onPress={() => {
                                if (user.teamKey) onAssignCaptain(user.teamKey, user.id, user.name ?? '');
                              }}
                            >
                              <Text style={styles.assignCaptainText}>
                                {t(user.isFebrutalisCaptain
                                  ? 'admin.changeFebrutalisCaptain'
                                  : 'admin.assignFebrutalisCaptain')}
                              </Text>
                            </TouchableOpacity>
                          )
                          : <Text style={styles.pendingApproval}>{t('admin.captainRequiresApproval')}</Text>
                      ) : null}
                    </View>
                  );
                })}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  wrapper: { width: '100%', maxWidth: 1200, flex: 1, padding: 24, alignSelf: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  back: { color: colors.primary, fontSize: 16, fontWeight: 'bold' },
  refresh: { color: colors.success, fontSize: 15, fontWeight: 'bold' },
  title: { fontSize: 20, fontWeight: 'bold', color: colors.text, textAlign: 'center', marginTop: 15 },
  list: { width: '100%', marginTop: 10 },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 14, marginBottom: 10 },
  name: { fontSize: 16, fontWeight: 'bold', color: colors.text, marginBottom: 4 },
  detail: { color: colors.textDetail, marginTop: 4 },
  requested: { color: colors.warning, marginTop: 6, fontWeight: 'bold' },
  document: { marginTop: 6, fontWeight: 'bold' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  approve: { backgroundColor: colors.successStrong, paddingVertical: 12, paddingHorizontal: 18, borderRadius: 8 },
  reject: { backgroundColor: colors.danger, paddingVertical: 12, paddingHorizontal: 18, borderRadius: 8 },
  actionText: { color: colors.text, fontWeight: 'bold' },
  disabled: { opacity: 0.5 },
  emptyState: { color: colors.textMuted, fontSize: 15, textAlign: 'center', marginTop: 24 },
  error: { color: colors.primary, fontSize: 14, textAlign: 'center', marginTop: 24 },
  assignCaptainButton: { backgroundColor: colors.success, borderRadius: 8, paddingVertical: 10, paddingHorizontal: 12, marginTop: 10, alignSelf: 'flex-start' },
  assignCaptainText: { color: colors.text, fontWeight: 'bold' },
  pendingApproval: { color: colors.textMuted, fontSize: 12, marginTop: 8 },
});
