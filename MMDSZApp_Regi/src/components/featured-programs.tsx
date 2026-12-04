import { useEffect, useMemo } from 'react';
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { WEEKDAY_LABEL_KEYS } from '@/src/constants/event-days';
import { useSchedulePrograms, type ScheduleProgram } from '@/src/hooks/use-schedule-programs';
import { colors } from '@/src/theme/colors';

const MAX_FEATURED_PROGRAMS = 3;

/**
 * A kiválasztott esemény kiemelt programjai a programfüzetből (isHeadline).
 * A kiemelést a szervező az admin programűrlapján állítja be. Ha nincs kiemelt program, a blokk nem jelenik meg.
 */
export function FeaturedPrograms() {
  const { t } = useTranslation();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const { days, programs, refresh } = useSchedulePrograms();

  useEffect(() => {
    // A betöltési hiba itt nem jelenik meg külön: a főoldalon ilyenkor egyszerűen nincs kiemelt blokk.
    refresh().catch(() => undefined);
  }, [refresh]);

  const featuredPrograms = useMemo(() => {
    const dayOrder = new Map(days.map((day, index) => [day.id, index]));
    // A programok már időpont szerint rendezettek; a stabil rendezés ezt a napon belül megtartja.
    return programs
      .filter((program) => program.isHeadline === true && program.status !== 'cancelled')
      .sort((left, right) => (dayOrder.get(left.dayId) ?? Number.MAX_SAFE_INTEGER)
        - (dayOrder.get(right.dayId) ?? Number.MAX_SAFE_INTEGER))
      .slice(0, MAX_FEATURED_PROGRAMS);
  }, [days, programs]);

  if (featuredPrograms.length === 0) return null;

  const dayLabel = (program: ScheduleProgram) => {
    const key = WEEKDAY_LABEL_KEYS[program.day as keyof typeof WEEKDAY_LABEL_KEYS];
    return key ? t(key) : program.day ?? '';
  };

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>⭐ {t('home.featuredPrograms')}</Text>
      <View style={[styles.grid, isDesktop && styles.desktopGrid]}>
        {featuredPrograms.map((program) => (
          <Pressable
            key={`${program.dayId}-${program.id}`}
            accessibilityRole="button"
            style={[styles.card, isDesktop && styles.desktopCard]}
            onPress={() => router.push({
              pathname: '/schedule/[programId]',
              params: { programId: program.id, dayId: program.dayId },
            })}
          >
            <Text style={styles.badge}>{[dayLabel(program), program.time].filter(Boolean).join(' ')}</Text>
            <Text style={styles.title}>{program.title}</Text>
            {program.helyszín ? <Text style={styles.text}>📍 {program.helyszín}</Text> : null}
            {program.status === 'postponed' ? (
              <Text style={styles.postponed}>{t('home.programPostponed')}</Text>
            ) : null}
            {program.thumb || program.image ? (
              <Image source={{ uri: program.thumb ?? program.image }} style={styles.image} resizeMode="cover" />
            ) : null}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 15 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: colors.text, marginBottom: 10 },
  grid: { flexDirection: 'column', gap: 12 },
  desktopGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 16, overflow: 'hidden' },
  desktopCard: { width: '32%', minWidth: 260 },
  badge: { alignSelf: 'flex-start', backgroundColor: colors.primary, color: colors.text, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, fontSize: 12, fontWeight: 'bold', marginBottom: 8 },
  title: { fontSize: 16, fontWeight: 'bold', color: colors.text, marginBottom: 6 },
  text: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },
  postponed: { fontSize: 13, color: colors.warning, fontWeight: 'bold', marginTop: 6 },
  image: { width: '100%', aspectRatio: 16 / 9, borderRadius: 8, marginTop: 10 },
});
