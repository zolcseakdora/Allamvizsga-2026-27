import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/src/context/AuthContext';
import { UserRole } from '@/src/types/auth';
import { colors } from '@/src/theme/colors';
import { screenStyles } from '@/src/theme/screen-styles';

type VerificationPendingScreenProps = {
  hasIgazolas: boolean;
  eventName: string;
  emailVerified: boolean;
  isCheckingEmail: boolean;
  isResendingEmail: boolean;
  isUploadingIgazolas: boolean;
  onResendVerificationEmail: () => void;
  onConfirmEmail: () => void;
  onUploadIgazolas: () => void;
  onLogout: () => void;
};

export function VerificationPendingScreen({
  hasIgazolas,
  eventName,
  emailVerified,
  isCheckingEmail,
  isResendingEmail,
  isUploadingIgazolas,
  onResendVerificationEmail,
  onConfirmEmail,
  onUploadIgazolas,
  onLogout,
}: VerificationPendingScreenProps) {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const pendingStaff = profile?.pendingRole === UserRole.SZERVEZO
    || profile?.pendingRole === UserRole.ZSURI;
  const requiresStudentId = !pendingStaff;
  const isRejected = profile?.accountStatus === 'rejected' || profile?.membershipStatus === 'rejected';

  // Elutasított regisztrációnál nincs mire várni: ezt jelezzük, és csak a kijelentkezést kínáljuk.
  if (isRejected) {
    return (
      <SafeAreaView style={screenStyles.container}>
        <View style={styles.webWrapper}>
          <View style={styles.card}>
            <Text style={[styles.title, styles.rejectedTitle]}>❌ {t('verification.rejectedTitle')}</Text>
            <Text style={styles.cardText}>{t('verification.rejectedMessage')}</Text>
            <TouchableOpacity style={styles.outlineButton} onPress={onLogout}>
              <Text style={styles.outlineButtonText}>{t('common.logout')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={screenStyles.container}>
      <View style={styles.webWrapper}>
        <View style={styles.card}>
          <Text style={styles.title}>⏳ {t('verification.title')}</Text>
          <Text style={styles.eventName}>{eventName}</Text>
          <Text style={styles.cardText}>
            {t(pendingStaff ? 'verification.pendingStaffMessage' : 'verification.message')}
          </Text>

          <Text style={[styles.emailStatus, { color: emailVerified ? colors.success : colors.warning }]}>
            {emailVerified ? t('verification.emailVerified') : t('verification.emailWarning')}
          </Text>
          {!emailVerified && (
            <>
              <Text style={styles.cardText}>{t('verification.emailPending')}</Text>
              <TouchableOpacity
                style={styles.outlineButton}
                onPress={onResendVerificationEmail}
                disabled={isResendingEmail}
              >
                <Text style={styles.outlineButtonText}>
                  {isResendingEmail ? t('verification.resendingEmail') : t('verification.resendEmail')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.outlineButton}
                onPress={onConfirmEmail}
                disabled={isCheckingEmail}
              >
                <Text style={styles.outlineButtonText}>
                  {isCheckingEmail ? t('verification.checkingEmail') : t('verification.confirmEmail')}
                </Text>
              </TouchableOpacity>
            </>
          )}

          {requiresStudentId && (!hasIgazolas ? (
            <TouchableOpacity style={styles.solidButton} onPress={onUploadIgazolas} disabled={isUploadingIgazolas}>
              <Text style={styles.solidButtonText}>📸 {isUploadingIgazolas ? t('common.uploading') : t('verification.uploadId')}</Text>
            </TouchableOpacity>
          ) : (
            <Text style={styles.uploadedText}>✅ {t('verification.uploaded')}</Text>
          ))}

          <TouchableOpacity style={styles.outlineButton} onPress={onLogout}>
            <Text style={styles.outlineButtonText}>{t('common.logout')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  webWrapper: { width: '100%', maxWidth: 450, flex: 1, padding: 20, justifyContent: 'center' },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 16, marginBottom: 15 },
  title: { fontSize: 20, fontWeight: 'bold', color: colors.warning, marginBottom: 6, textAlign: 'center', letterSpacing: 1 },
  rejectedTitle: { color: colors.dangerText },
  eventName: { color: colors.textMuted, fontSize: 13, fontWeight: 'bold', textAlign: 'center' },
  cardText: { fontSize: 14, color: colors.textMuted, lineHeight: 20, textAlign: 'center', marginVertical: 15 },
  emailStatus: { textAlign: 'center', fontWeight: 'bold', marginBottom: 12 },
  solidButton: { backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 14, alignItems: 'center' },
  solidButtonText: { color: colors.text, fontWeight: 'bold', letterSpacing: 1, textAlign: 'center' },
  uploadedText: { color: colors.success, textAlign: 'center', fontWeight: 'bold', marginBottom: 15 },
  outlineButton: { borderWidth: 2, borderColor: colors.primary, borderRadius: 8, paddingVertical: 10, paddingHorizontal: 15, alignItems: 'center', marginBottom: 14, backgroundColor: colors.surface, marginTop: 10 },
  outlineButtonText: { color: colors.text, fontWeight: 'bold' },
});