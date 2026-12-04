import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { CaptainCodeCard } from '@/src/components/admin/captain-code-card';
import { ManagementCard } from '@/src/components/admin/management-card';
import { NotificationCard } from '@/src/components/admin/notification-card';
import { ProgramFormCard } from '@/src/components/admin/program-form-card';
import { VerificationCard } from '@/src/components/admin/verification-card';
import { useEventSeason } from '@/src/context/EventSeasonContext';
import { colors } from '@/src/theme/colors';

type AdminDashboardScreenProps = {
  isFebrutalisOrganizer: boolean;
  isHeadOrganizer: boolean;
  autoLoadVerifications: boolean;
  programId?: string;
  dayId?: string;
  onBack: () => void;
};

export function AdminDashboardScreen({
  isFebrutalisOrganizer,
  isHeadOrganizer,
  autoLoadVerifications,
  programId,
  dayId,
  onBack,
}: AdminDashboardScreenProps) {
  const { t } = useTranslation();
  const { eventConfig } = useEventSeason();
  const { width } = useWindowDimensions();

  return (
    <SafeAreaView edges={['left', 'right']} style={styles.container}>
      <View style={styles.webWrapper}>
        <View style={styles.headerRow}>
          {width < 900 && (
            <TouchableOpacity onPress={onBack}>
              <Text style={styles.backText}>← {t('common.back')}</Text>
            </TouchableOpacity>
          )}
        </View>
        <Text style={styles.title}>⚙️ {t('admin.title')}</Text>

        <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
          {eventConfig.features.captainCode && !isFebrutalisOrganizer && <CaptainCodeCard isHeadOrganizer={isHeadOrganizer} />}
          <ManagementCard isFebrutalisOrganizer={isFebrutalisOrganizer} />
          <ProgramFormCard programId={programId} dayId={dayId} canDeleteDays={isHeadOrganizer} />
          {!isFebrutalisOrganizer && <NotificationCard />}
          {!isFebrutalisOrganizer && (
            <VerificationCard autoLoad={autoLoadVerifications} canApprove={isHeadOrganizer} />
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' },
  webWrapper: { width: '100%', maxWidth: 1000, flex: 1, padding: 24, alignSelf: 'flex-start' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  backText: { color: colors.primary, fontSize: 16, fontWeight: 'bold' },
  title: { fontSize: 20, fontWeight: 'bold', color: colors.primary, marginBottom: 6, textAlign: 'center', letterSpacing: 1, marginTop: 15 },
  scroll: { width: '100%' },
});
