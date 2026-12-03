import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';

import { ScheduleScreen } from '@/src/screens/schedule-screen';
import { useAuth } from '@/src/context/AuthContext';
import { useSchedulePrograms } from '@/src/hooks/use-schedule-programs';
import { canRole } from '@/src/constants/roles';
import { goBackOrHome } from '@/src/utils/navigation';

export default function ScheduleRoute() {
  const router = useRouter();
  const { profile } = useAuth();
  const { days, programs, refresh } = useSchedulePrograms();
  const [requestedCategory, setRequestedCategory] = useState('');

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const selectedCategory = days.some((day) => day.id === requestedCategory)
    ? requestedCategory
    : days[0]?.id ?? '';

  const isAdmin = canRole(profile?.role, 'manageAdmin');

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
          params: { programId: program.id, dayId: program.dayId ?? '' },
        });
      }}
      onCreateProgram={() => router.push('/admin')}
    />
  );
}
