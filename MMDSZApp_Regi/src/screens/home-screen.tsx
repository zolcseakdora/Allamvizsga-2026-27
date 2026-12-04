import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { FeaturedPrograms } from '@/src/components/featured-programs';
import { FebrutalisRegistrationCard } from '@/src/components/februtalis-registration-card';
import { EVENT_CONFIG } from '@/src/constants/event-config';
import type { EventSeason } from '@/src/constants/event-schedule';
import { colors } from '@/src/theme/colors';

type HomeScreenProps = {
  eventType: EventSeason;
  emailVerified: boolean;
  isCheckingEmail: boolean;
  isResendingEmail: boolean;
  timeLeft: { days: number; hours: number; minutes: number };
  eventTitle: string;
  eventName: string;
  eventDateLabel: string;
  countdownStatus: 'upcoming' | 'ongoing' | 'ended' | 'unpublished';
  showIgazolasUpload: boolean;
  hasIgazolas: boolean;
  isVerified: boolean;
  isUploadingIgazolas: boolean;
  onUploadIgazolas: () => void;
  onResendVerificationEmail: () => void;
  onConfirmEmail: () => void;
};

const STATUS_LABEL_KEYS: Partial<Record<HomeScreenProps['countdownStatus'], string>> = {
  ongoing: 'home.ongoing',
  ended: 'home.ended',
};

export function HomeScreen({
  eventType,
  emailVerified,
  isCheckingEmail,
  isResendingEmail,
  timeLeft,
  eventTitle,
  eventName,
  eventDateLabel,
  countdownStatus,
  showIgazolasUpload,
  hasIgazolas,
  isVerified,
  isUploadingIgazolas,
  onUploadIgazolas,
  onResendVerificationEmail,
  onConfirmEmail,
}: HomeScreenProps) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const statusLabelKey = STATUS_LABEL_KEYS[countdownStatus];
  const statusLabel = statusLabelKey ? t(statusLabelKey) : '';

  return (
    <SafeAreaView edges={['left', 'right']} style={styles.container}>
      <View style={styles.webWrapper}>
        <ScrollView
          contentContainerStyle={[styles.scrollContainer, !isDesktop && styles.mobileScrollContainer]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.countdownCard}>
            <Text style={styles.countdownTitle}>🎉 {eventTitle}</Text>
            <Text style={styles.countdownSub}>{eventDateLabel}</Text>
            <View style={styles.timerRow}>
              <View style={styles.timeBox}><Text style={styles.timeValue}>{timeLeft.days}</Text><Text style={styles.timeLabel}>{t('home.days')}</Text></View>
              <View style={styles.timeBox}><Text style={styles.timeValue}>{timeLeft.hours}</Text><Text style={styles.timeLabel}>{t('home.hours')}</Text></View>
              <View style={styles.timeBox}><Text style={styles.timeValue}>{timeLeft.minutes}</Text><Text style={styles.timeLabel}>{t('home.minutes')}</Text></View>
            </View>
            {statusLabel ? <Text style={styles.countdownStatus}>{statusLabel}</Text> : null}
          </View>

          {EVENT_CONFIG[eventType].features.inAppRegistration && <FebrutalisRegistrationCard />}

          <FeaturedPrograms />

          {!emailVerified && (
            <View style={styles.emailWarningCard}>
              <Text style={styles.emailWarningTitle}>⚠️ {t('verification.emailWarning')}</Text>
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
            </View>
          )}

          {showIgazolasUpload && (
            <View style={styles.studentCard}>
              <Text style={styles.cardTitle}>🎓 {t('home.studentCard')}</Text>
              {hasIgazolas ? (
                <>
                  <Text style={styles.eventName}>{eventName}</Text>
                  <Text style={[styles.verificationStatus, { color: isVerified ? colors.success : colors.warning }]}>
                    {isVerified ? `✅ ${t('verification.accepted')}` : `⏳ ${t('verification.pending')}`}
                  </Text>
                </>
              ) : (
                <>
                  <Text style={styles.eventName}>{eventName}</Text>
                  <TouchableOpacity style={styles.outlineButton} onPress={onUploadIgazolas} disabled={isUploadingIgazolas}>
                    <Text style={styles.outlineButtonText}>📸 {isUploadingIgazolas ? t('common.uploading') : t('home.uploadPhoto')}</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}

        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' },
  webWrapper: { width: '100%', maxWidth: 1200, flex: 1, paddingHorizontal: 24, alignSelf: 'flex-start' },
  scrollContainer: { flexGrow: 1, paddingVertical: 24, paddingBottom: 36 },
  mobileScrollContainer: { paddingTop: 12, paddingBottom: 16 },
  emailWarningCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.warning, borderRadius: 10, padding: 16, marginBottom: 15 },
  emailWarningTitle: { fontSize: 16, fontWeight: 'bold', color: colors.warning, textAlign: 'center', marginBottom: 8 },
  countdownCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 16, alignItems: 'center', marginBottom: 15 },
  countdownTitle: { color: colors.text, fontSize: 15, fontWeight: 'bold', letterSpacing: 0.5, textAlign: 'center' },
  countdownSub: { color: colors.textMuted, fontSize: 13, marginBottom: 10, textAlign: 'center' },
  timerRow: { flexDirection: 'row', justifyContent: 'space-around', width: '100%' },
  countdownStatus: { color: colors.primary, fontSize: 12, fontWeight: 'bold', marginTop: 10, textAlign: 'center' },
  timeBox: { backgroundColor: colors.background, borderRadius: 8, padding: 8, width: '30%', alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  timeValue: { color: colors.primary, fontSize: 18, fontWeight: 'bold' },
  timeLabel: { color: colors.text, fontSize: 11 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: colors.text, marginBottom: 6 },
  cardText: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },
  studentCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 16, marginBottom: 15, alignItems: 'center' },
  verificationStatus: { fontWeight: 'bold', marginTop: 5 },
  eventName: { color: colors.textMuted, fontSize: 12, marginBottom: 6 },
  outlineButton: { borderWidth: 2, borderColor: colors.primary, borderRadius: 8, paddingVertical: 10, paddingHorizontal: 15, alignItems: 'center', marginBottom: 14, backgroundColor: colors.surface },
  outlineButtonText: { color: colors.text, fontWeight: 'bold' },
});