import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { adminCardStyles } from '@/src/components/admin/admin-card-styles';
import { usePendingVerifications } from '@/src/hooks/admin/use-pending-verifications';

export function VerificationCard({ autoLoad, canApprove }: { autoLoad: boolean; canApprove: boolean }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { pendingUsers, isListVisible, load, approve } = usePendingVerifications({ autoLoad, canApprove });

  return (
    <View style={adminCardStyles.card}>
      <Text style={adminCardStyles.cardTitle}>🎓 {t('admin.verifyIds')}</Text>
      <TouchableOpacity style={adminCardStyles.outlineButton} onPress={load}>
        <Text style={adminCardStyles.outlineButtonText}>🔄 {t('admin.listIds')}</Text>
      </TouchableOpacity>

      {isListVisible && (
        <View style={styles.pendingList}>
          {pendingUsers.length === 0 ? (
            <Text style={adminCardStyles.emptyState}>{t('admin.emptyIds')}</Text>
          ) : (
            pendingUsers.map((user) => (
              <View key={user.id} style={styles.pendingUserCard}>
                <Text style={styles.pendingUserName}>{user.name} ({user.email})</Text>
                <View style={styles.eventTypeChip}>
                  <Text style={styles.eventTypeChipText}>{t(`eventNames.${user.eventType}`)}</Text>
                </View>
                <Text style={styles.teamName}>{t('admin.team', { team: user.team || t('profile.individualTeam') })}</Text>
                <Text style={[styles.verificationStatus, { color: user.isVerified ? '#27AE60' : '#F39C12' }]}>
                  {t('admin.status', { status: user.isVerified ? t('verification.accepted') : t('verification.pending') })}
                </Text>
                {user.igazolas ? (
                  <Image source={{ uri: user.igazolas }} style={styles.idImage} resizeMode="contain" />
                ) : null}
                {user.accountStatus ? (
                  <>
                    <Text style={adminCardStyles.cardText}>
                      Az igazolás itt megtekinthető. A regisztráció jóváhagyása vagy elutasítása a Regisztráltak oldalon történik.
                    </Text>
                    <TouchableOpacity style={adminCardStyles.outlineButton} onPress={() => router.push('/users')}>
                      <Text style={adminCardStyles.outlineButtonText}>👥 Regisztráltak megnyitása</Text>
                    </TouchableOpacity>
                  </>
                ) : !user.isVerified ? (
                  <TouchableOpacity style={styles.approveButton} onPress={() => void approve(user)}>
                    <Text style={adminCardStyles.solidButtonText}>✅ {t('admin.approve')}</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ))
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pendingList: { marginTop: 10 },
  pendingUserCard: { backgroundColor: '#121212', padding: 10, borderRadius: 8, marginTop: 10, borderWidth: 1, borderColor: '#333' },
  pendingUserName: { color: '#FFF', fontWeight: 'bold' },
  eventTypeChip: { alignSelf: 'flex-start', borderWidth: 1, borderColor: '#EC2127', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3, marginTop: 6, marginBottom: 4 },
  eventTypeChipText: { color: '#FFF', fontSize: 11, fontWeight: 'bold' },
  teamName: { color: '#aaa', fontSize: 12, marginBottom: 5 },
  verificationStatus: { fontSize: 12, fontWeight: 'bold', marginBottom: 10 },
  idImage: { width: '100%', height: 150, borderRadius: 8, marginBottom: 10 },
  approveButton: { backgroundColor: '#27AE60', borderRadius: 8, paddingVertical: 14, alignItems: 'center' },
});
