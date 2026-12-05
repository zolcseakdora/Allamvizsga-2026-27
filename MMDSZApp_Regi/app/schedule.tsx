import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';

import { ScheduleScreen } from '@/src/screens/schedule-screen';
import { useAuth } from '@/src/context/AuthContext';
import { useSchedulePrograms } from '@/src/hooks/use-schedule-programs';
import { useEventSeason } from '@/src/context/EventSeasonContext';
import { canManagePrograms } from '@/src/utils/event-profile';
import { goBackOrHome } from '@/src/utils/navigation';

export default function ScheduleRoute() {
  const router = useRouter();
  const { profile } = useAuth();
  const { days, programs, refresh } = useSchedulePrograms();
  const [requestedCategory, setRequestedCategory] = useState('');

  // Fókuszba kerüléskor frissítünk: a részletoldalon törölt vagy az admin felületen
  // mentett program így visszalépés után azonnal (Frissítés gomb nélkül) látszik.
  useFocusEffect(useCallback(() => {
    void refresh();
  }, [refresh]));

  const selectedCategory = days.some((day) => day.id === requestedCategory)
    ? requestedCategory
    : days[0]?.id ?? '';

  const { eventType } = useEventSeason();
  const isAdmin = canManagePrograms(profile, eventType);

  return (
    <ScheduleScreen
      programs={programs}
      days={days}
      selectedCategory={selectedCategory}
      isAdmin={isAdmin}
      onBack={() => goBackOrHome(router)}
      onRefresh={() => void refresh()}
      onSelectCategory={setRequestedCategory}
      onSelectProgram={(program) => {
        router.push({
          pathname: '/schedule/[programId]',
          params: { programId: program.id, dayId: program.dayId ?? '', eventType },
        });
      }}
      onCreateProgram={() => router.push('/admin')}
    />
  );
}
