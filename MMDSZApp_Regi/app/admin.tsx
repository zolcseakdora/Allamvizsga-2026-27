import { useEffect } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AdminDashboardScreen } from '@/src/screens/admin-dashboard-screen';
import { useAuth } from '@/src/context/AuthContext';
import { useEventSeason } from '@/src/context/EventSeasonContext';
import { canRole } from '@/src/constants/roles';
import { isEventOnlyOrganizer } from '@/src/utils/event-profile';
import { goBackOrHome } from '@/src/utils/navigation';

export default function AdminRoute() {
  const router = useRouter();
  const { section, programId, dayId, at } = useLocalSearchParams<{ section?: string; programId?: string; dayId?: string; at?: string }>();
  const { profile, isLoading } = useAuth();
  const { eventType } = useEventSeason();
  const isFebrutalisOrganizer = isEventOnlyOrganizer(profile, eventType);
  const canManageAdmin = canRole(profile?.role, 'manageAdmin') || isFebrutalisOrganizer;
  const isHeadOrganizer = canRole(profile?.role, 'manageAdmin');

  useEffect(() => {
    if (!isLoading && (!profile || !canManageAdmin)) router.replace('/');
  }, [canManageAdmin, isLoading, profile, router]);

  const showVerifications = isHeadOrganizer && (section === 'verifications' || section === 'verification');

  if (isLoading || !canManageAdmin) return null;

  return (
    <AdminDashboardScreen
      isFebrutalisOrganizer={isFebrutalisOrganizer}
      isHeadOrganizer={isHeadOrganizer}
      autoLoadVerifications={showVerifications}
      // Minden gombnyomás új kulcs, így ismételt kattintásra is a listához görget.
      verificationScrollKey={showVerifications ? at ?? section : undefined}
      programId={programId}
      dayId={dayId}
      onBack={() => goBackOrHome(router)}
    />
  );
}
