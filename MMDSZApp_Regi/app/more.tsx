import { MoreMenuScreen } from '@/src/screens/more-menu-screen';
import { useEventRole } from '@/src/hooks/use-event-role';

export default function MoreRoute() {
  const role = useEventRole();
  if (!role) return null;
  return <MoreMenuScreen role={role} />;
}
