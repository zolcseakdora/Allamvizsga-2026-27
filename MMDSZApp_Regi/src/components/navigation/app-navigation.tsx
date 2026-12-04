import { usePathname, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NavigationLink } from '@/src/components/navigation/navigation-link';
import { navigationItemsForRole, type NavigationItem } from '@/src/constants/roles';
import { useAuth } from '@/src/context/AuthContext';
import { useEventSeason } from '@/src/context/EventSeasonContext';
import { useToast } from '@/src/context/ToastContext';
import { useNotifications } from '@/src/hooks/use-notifications';
import { subscribeToPendingVerificationCount } from '@/src/services/student-verification';
import { UserRole } from '@/src/types/auth';
import { isEventOnlyOrganizer } from '@/src/utils/event-profile';
import { openNavigationItem } from '@/src/utils/navigation';
import { errorMessage } from '@/src/utils/error-message';

export function AppNavigation({ role, sidebar = false }: { role: UserRole; sidebar?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { logout, profile } = useAuth();
  const { eventType } = useEventSeason();
  const { showToast } = useToast();
  const { unreadCount } = useNotifications();
  const [pendingApprovals, setPendingApprovals] = useState<{ eventType: string; count: number } | null>(null);
  const showsPendingApprovals = role === UserRole.FOSZERVEZO && sidebar;
  const pendingApprovalsCount = showsPendingApprovals && pendingApprovals?.eventType === eventType
    ? pendingApprovals.count
    : 0;
  const navigationOptions = { eventOnlyOrganizer: isEventOnlyOrganizer(profile, eventType) };
  const tabItems = navigationItemsForRole(role, 'tab', navigationOptions);
  const mainItems = navigationItemsForRole(role, 'main', navigationOptions);
  const organizingItems = navigationItemsForRole(role, 'organizing', navigationOptions);
  const moreItems = navigationItemsForRole(role, 'more', navigationOptions);

  useEffect(() => {
    if (!showsPendingApprovals) return undefined;

    return subscribeToPendingVerificationCount(
      eventType,
      (count) => setPendingApprovals({ eventType, count }),
      (error) => {
        showToast(t('alerts.generic', { message: errorMessage(error) }), 'error');
      },
    );
  }, [eventType, showToast, showsPendingApprovals, t]);

  const isActive = (item: NavigationItem) => Boolean(
    item.route && (
      pathname === item.route
      || pathname.startsWith(`${item.route}/`)
      || (item.key === 'games' && pathname === '/photo-hunt')
    ),
  );

  if (sidebar) {
    return (
      <View style={styles.sidebar}>
        <ScrollView contentContainerStyle={styles.sidebarContent} showsVerticalScrollIndicator={false}>
          <Text style={styles.sidebarTitle}>{t('navigation.mainGroup')}</Text>
          {mainItems.map((item) => (
            <NavigationLink
              key={item.key}
              item={item}
              sidebar
              active={isActive(item)}
              badge={item.key === 'notifications' ? unreadCount : undefined}
              onPress={() => openNavigationItem(item, router, logout)}
            />
          ))}
          {organizingItems.length > 0 && (
            <>
              <Text style={styles.sidebarTitle}>{t('navigation.organizingGroup')}</Text>
              {organizingItems.map((item) => (
                <NavigationLink
                  key={item.key}
                  item={item}
                  sidebar
                  active={isActive(item)}
                  badge={item.key === 'admin' ? pendingApprovalsCount : undefined}
                  onPress={() => openNavigationItem(item, router, logout)}
                />
              ))}
            </>
          )}
        </ScrollView>
      </View>
    );
  }

  const moreItem: NavigationItem = {
    key: 'more',
    labelKey: 'navigation.more',
    route: '/more',
    icon: '☰',
    roles: [],
    mobile: 'tab',
    desktop: 'main',
  };
  const moreActive = pathname === '/more'
    || moreItems.some((item) => isActive(item));

  return (
    <View
      style={[
        styles.tabBar,
        {
          paddingBottom: Math.max(insets.bottom, 8),
          minHeight: 55 + Math.max(insets.bottom, 8),
        },
      ]}
    >
      <View style={styles.tabItems}>
        {tabItems.map((item) => (
          <NavigationLink
            key={item.key}
            item={item}
            active={isActive(item)}
            onPress={() => openNavigationItem(item, router, logout)}
          />
        ))}
        <NavigationLink
          item={moreItem}
          active={moreActive}
          onPress={() => router.replace('/more')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: 240,
    flexShrink: 0,
    backgroundColor: '#181818',
    borderRightWidth: 1,
    borderRightColor: '#333',
  },
  sidebarContent: { padding: 14, paddingBottom: 24 },
  sidebarTitle: {
    color: '#888',
    fontWeight: 'bold',
    fontSize: 12,
    letterSpacing: 1,
    paddingHorizontal: 10,
    paddingTop: 16,
    paddingBottom: 10,
  },
  tabBar: {
    flexGrow: 0,
    flexShrink: 0,
    backgroundColor: '#181818',
    borderTopWidth: 1,
    borderTopColor: '#333',
    paddingTop: 7,
    minHeight: 62,
  },
  tabItems: { height: 48, flexDirection: 'row', width: '100%', justifyContent: 'space-around', paddingHorizontal: 2, gap: 0 },
});
