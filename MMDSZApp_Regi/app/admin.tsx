import { useEffect } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AdminDashboardScreen } from '@/src/screens/admin-dashboard-screen';
import { useAuth } from '@/src/context/AuthContext';
import { useEventSeason } from '@/src/context/EventSeasonContext';
import { canRole } from '@/src/constants/roles';
import { isEventOnlyOrganizer } from '@/src/utils/event-profile';
import { goBackOrHome } from '@/src/utils/navigation';
import { useRouteEventType } from '@/src/hooks/use-route-event-type';

export default function AdminRoute() {
  const router = useRouter();
  const { section, programId, dayId, at, eventType: eventTypeParam } = useLocalSearchParams<{
    section?: string; programId?: string; dayId?: string; at?: string; eventType?: string;
  }>();
  // A szerkesztett program a linkben megadott eseményhez tartozik; eltérés esetén előbb átváltunk
  // rá, és addig nem töltjük be (különben a másik esemény kiadásában keresnénk).
  const isSwitchingEvent = useRouteEventType(eventTypeParam, dayId);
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
      programId={isSwitchingEvent ? undefined : programId}
      dayId={isSwitchingEvent ? undefined : dayId}
      onBack={() => goBackOrHome(router)}
    />
  );
}
