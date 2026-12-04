import { useEffect } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AdminDashboardScreen } from '@/src/screens/admin-dashboard-screen';
import { useAuth } from '@/src/context/AuthContext';
import { useEventSeason } from '@/src/context/EventSeasonContext';
import { canRole } from '@/src/constants/roles';
import { UserRole } from '@/src/types/auth';
import { goBackOrHome } from '@/src/utils/navigation';

export default function AdminRoute() {
  const router = useRouter();
  const { section, programId, dayId } = useLocalSearchParams<{ section?: string; programId?: string; dayId?: string }>();
  const { profile, isLoading } = useAuth();
  const { eventType } = useEventSeason();
  const isFebrutalis = eventType === 'februtalis';
  const isFebrutalisOrganizer = isFebrutalis
    && profile?.eventMemberships?.februtalis?.role === UserRole.SZERVEZO
    && profile.role !== UserRole.FOSZERVEZO;
  const canManageAdmin = canRole(profile?.role, 'manageAdmin') || isFebrutalisOrganizer;
  const isHeadOrganizer = profile?.role === UserRole.FOSZERVEZO;

  useEffect(() => {
    if (!isLoading && (!profile || !canManageAdmin)) router.replace('/');
  }, [canManageAdmin, isLoading, profile, router]);

  if (isLoading || !canManageAdmin) return null;

  return (
    <AdminDashboardScreen
      isFebrutalis={isFebrutalis}
      isFebrutalisOrganizer={isFebrutalisOrganizer}
      isHeadOrganizer={isHeadOrganizer}
      autoLoadVerifications={isHeadOrganizer && (section === 'verifications' || section === 'verification')}
      programId={programId}
      dayId={dayId}
      onBack={() => goBackOrHome(router)}
    />
  );
}
