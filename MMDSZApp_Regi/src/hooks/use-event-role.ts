import { getEventRole } from '@/src/constants/roles';
import { useAuth } from '@/src/context/AuthContext';
import { useEventSeason } from '@/src/context/EventSeasonContext';

/** A bejelentkezett felhasználó szerepköre a kiválasztott eseményen (lásd: getEventRole). */
export function useEventRole() {
  const { profile } = useAuth();
  const { eventType } = useEventSeason();
  return getEventRole(profile, eventType);
}
