import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { ProgramDetailsScreen } from '@/src/screens/program-details-screen';
import { useAuth } from '@/src/context/AuthContext';
import { useSchedulePrograms } from '@/src/hooks/use-schedule-programs';
import { useRouteEventType } from '@/src/hooks/use-route-event-type';
import { useEventSeason } from '@/src/context/EventSeasonContext';
import { canManagePrograms } from '@/src/utils/event-profile';
import { goBackOrHome } from '@/src/utils/navigation';
import { useToast } from '@/src/context/ToastContext';
import { colors } from '@/src/theme/colors';

type ProgramDetails = Awaited<ReturnType<ReturnType<typeof useSchedulePrograms>['getProgram']>>;

type ProgramLoadState = {
  key: string;
  program: ProgramDetails;
  image?: string;
  isImageLoading: boolean;
};

export default function ProgramDetailsRoute() {
  const router = useRouter();
  const { t } = useTranslation();
  const { showError } = useToast();
  const { programId, dayId, eventType: eventTypeParam } = useLocalSearchParams<{ programId: string; dayId?: string; eventType?: string }>();
  // A program a linkben megadott eseményhez tartozik; eltérés esetén előbb átváltunk rá.
  const isSwitchingEvent = useRouteEventType(eventTypeParam, dayId);
  const { profile } = useAuth();
  const { getProgram, getProgramImage, deleteProgram } = useSchedulePrograms();
  const requestKey = `${programId ?? ''}/${dayId ?? ''}`;
  const [loadState, setLoadState] = useState<ProgramLoadState | null>(null);
  const currentLoad = loadState?.key === requestKey ? loadState : null;
  const program = currentLoad?.program ?? null;
  const programImage = currentLoad?.image;
  const isImageLoading = currentLoad?.isImageLoading ?? false;
  const isLoadingProgram = Boolean(programId) && (isSwitchingEvent || !currentLoad);

  useEffect(() => {
    if (!programId || isSwitchingEvent) return undefined;

    let isActive = true;
    void getProgram(programId, dayId || undefined)
      .then(async (nextProgram) => {
        if (!isActive) return;
        const fallbackImage = nextProgram?.image ?? nextProgram?.thumb;
        if (!nextProgram || !fallbackImage) {
          setLoadState({ key: requestKey, program: nextProgram, image: nextProgram?.image, isImageLoading: false });
          return;
        }
        setLoadState({ key: requestKey, program: nextProgram, image: fallbackImage, isImageLoading: true });
        try {
          const image = await getProgramImage(programId, dayId || undefined);
          if (isActive) {
            setLoadState({ key: requestKey, program: nextProgram, image: image ?? fallbackImage, isImageLoading: false });
          }
        } catch (error) {
          if (!isActive) return;
          setLoadState({ key: requestKey, program: nextProgram, image: fallbackImage, isImageLoading: false });
          showError(error);
        }
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        setLoadState({ key: requestKey, program: null, isImageLoading: false });
        showError(error);
      });

    return () => {
      isActive = false;
    };
  }, [dayId, getProgram, getProgramImage, isSwitchingEvent, programId, requestKey, showError]);

  const { eventType } = useEventSeason();
  const isAdmin = canManagePrograms(profile, eventType);

  if (!program) {
    if (isLoadingProgram || isImageLoading) return <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={colors.primary} /></View>;
    // Üres lap helyett jelezzük, hogy a program nem található, és visszavezetünk a listához.
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 }}>
        <Text style={{ color: colors.text, fontSize: 16, textAlign: 'center' }}>{t('programs.notFound')}</Text>
        <TouchableOpacity onPress={() => router.replace('/schedule')}>
          <Text style={{ color: colors.primary, fontSize: 16, fontWeight: '700' }}>← {t('programs.backToSchedule')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ProgramDetailsScreen
      program={program}
      image={programImage}
      isImageLoading={isImageLoading}
      isAdmin={isAdmin}
      onBack={() => goBackOrHome(router)}
      onEdit={(id) => router.push({ pathname: '/admin', params: { programId: id, dayId: dayId ?? '', eventType } })}
      onDelete={(id) => {
        void deleteProgram(id, dayId || undefined)
          .then(() => goBackOrHome(router))
          .catch((error: unknown) => {
            showError(error);
          });
      }}
    />
  );
}
