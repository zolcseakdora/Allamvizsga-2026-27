import { ActivityIndicator, Alert, Text, TouchableOpacity, View } from 'react-native';
import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { ProgramDetailsScreen } from '@/src/screens/program-details-screen';
import { useAuth } from '@/src/context/AuthContext';
import { useSchedulePrograms } from '@/src/hooks/use-schedule-programs';
import { canRole } from '@/src/constants/roles';
import { goBackOrHome } from '@/src/utils/navigation';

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
  const { programId, dayId } = useLocalSearchParams<{ programId: string; dayId?: string }>();
  const { profile } = useAuth();
  const { getProgram, getProgramImage, deleteProgram } = useSchedulePrograms();
  const requestKey = `${programId ?? ''}/${dayId ?? ''}`;
  const [loadState, setLoadState] = useState<ProgramLoadState | null>(null);
  const currentLoad = loadState?.key === requestKey ? loadState : null;
  const program = currentLoad?.program ?? null;
  const programImage = currentLoad?.image;
  const isImageLoading = currentLoad?.isImageLoading ?? false;
  const isLoadingProgram = Boolean(programId) && !currentLoad;

  useEffect(() => {
    if (!programId) return undefined;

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
          const message = error instanceof Error ? error.message : String(error);
          Alert.alert(t('alerts.generic', { message }));
        }
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        setLoadState({ key: requestKey, program: null, isImageLoading: false });
        const message = error instanceof Error ? error.message : String(error);
        Alert.alert(t('alerts.generic', { message }));
      });

    return () => {
      isActive = false;
    };
  }, [dayId, getProgram, getProgramImage, programId, requestKey, t]);

  const isAdmin = canRole(profile?.role, 'manageAdmin');

  if (!program) {
    if (isLoadingProgram || isImageLoading) return <View style={{ flex: 1, backgroundColor: '#121212', alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color="#EC2127" /></View>;
    // Üres lap helyett jelezzük, hogy a program nem található, és visszavezetünk a listához.
    return (
      <View style={{ flex: 1, backgroundColor: '#121212', alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 }}>
        <Text style={{ color: '#FFFFFF', fontSize: 16, textAlign: 'center' }}>{t('programs.notFound')}</Text>
        <TouchableOpacity onPress={() => router.replace('/schedule')}>
          <Text style={{ color: '#EC2127', fontSize: 16, fontWeight: '700' }}>← {t('programs.backToSchedule')}</Text>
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
      onEdit={(id) => router.push({ pathname: '/admin', params: { programId: id, dayId: dayId ?? '' } })}
      onDelete={(id) => {
        void deleteProgram(id, dayId || undefined)
          .then(() => goBackOrHome(router))
          .catch((error: unknown) => {
            const message = error instanceof Error ? error.message : String(error);
            Alert.alert(t('alerts.generic', { message }));
          });
      }}
    />
  );
}
