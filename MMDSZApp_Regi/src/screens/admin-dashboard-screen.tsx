import { useEffect, useRef, useState } from 'react';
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
import { screenStyles } from '@/src/theme/screen-styles';

type AdminDashboardScreenProps = {
  isFebrutalisOrganizer: boolean;
  isHeadOrganizer: boolean;
  autoLoadVerifications: boolean;
  verificationScrollKey?: string;
  programId?: string;
  dayId?: string;
  onBack: () => void;
};

export function AdminDashboardScreen({
  isFebrutalisOrganizer,
  isHeadOrganizer,
  autoLoadVerifications,
  verificationScrollKey,
  programId,
  dayId,
  onBack,
}: AdminDashboardScreenProps) {
  const { t } = useTranslation();
  const { eventConfig } = useEventSeason();
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const [verificationCardY, setVerificationCardY] = useState<number | null>(null);
  const scrollTargetRef = useRef<{ key: string; until: number } | null>(null);

  // Az „Igazolások” gomb a lap alján lévő listához görget, különben úgy tűnne, nem történt semmi.
  // A felette lévő kártyák betöltése még lejjebb tolhatja a listát, ezért rövid ideig
  // a helyzetváltozást is követjük.
  useEffect(() => {
    if (!verificationScrollKey) return;
    if (scrollTargetRef.current?.key !== verificationScrollKey) {
      scrollTargetRef.current = { key: verificationScrollKey, until: Date.now() + 2000 };
    }
    if (verificationCardY === null || Date.now() > scrollTargetRef.current.until) return;
    scrollRef.current?.scrollTo({ y: verificationCardY, animated: true });
  }, [verificationCardY, verificationScrollKey]);

  return (
    <SafeAreaView edges={['left', 'right']} style={screenStyles.container}>
      <View style={styles.webWrapper}>
        <View style={screenStyles.headerRow}>
          {width < 900 && (
            <TouchableOpacity onPress={onBack}>
              <Text style={screenStyles.backText}>← {t('common.back')}</Text>
            </TouchableOpacity>
          )}
        </View>
        <Text style={styles.title}>⚙️ {t('admin.title')}</Text>

        <ScrollView ref={scrollRef} style={styles.scroll} showsVerticalScrollIndicator={false}>
          {eventConfig.features.captainCode && !isFebrutalisOrganizer && <CaptainCodeCard isHeadOrganizer={isHeadOrganizer} />}
          <ManagementCard isFebrutalisOrganizer={isFebrutalisOrganizer} />
          {/* Másik programra vagy eseményre váltáskor tiszta űrlappal indulunk (key). */}
          <ProgramFormCard key={`${programId ?? 'uj'}:${dayId ?? ''}`} programId={programId} dayId={dayId} canDeleteDays={isHeadOrganizer} />
          {!isFebrutalisOrganizer && <NotificationCard />}
          {!isFebrutalisOrganizer && (
            <View onLayout={(event) => setVerificationCardY(event.nativeEvent.layout.y)}>
              <VerificationCard autoLoad={autoLoadVerifications} canApprove={isHeadOrganizer} />
            </View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  webWrapper: { width: '100%', maxWidth: 1000, flex: 1, padding: 24, alignSelf: 'flex-start' },
  title: { fontSize: 20, fontWeight: 'bold', color: colors.primary, marginBottom: 6, textAlign: 'center', letterSpacing: 1, marginTop: 15 },
  scroll: { width: '100%' },
});
