import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { NavigationLink } from '@/src/components/navigation/navigation-link';
import { navigationItemsForRole } from '@/src/constants/roles';
import { useAuth } from '@/src/context/AuthContext';
import { useEventSeason } from '@/src/context/EventSeasonContext';
import { useToast } from '@/src/context/ToastContext';
import { usePendingUsers } from '@/src/hooks/admin/use-pending-users';
import { UserRole } from '@/src/types/auth';
import { isEventOnlyOrganizer } from '@/src/utils/event-profile';
import { openNavigationItem } from '@/src/utils/navigation';
import { errorMessage } from '@/src/utils/error-message';

export function MoreMenuScreen({ role }: { role: UserRole }) {
  const router = useRouter();
  const { t } = useTranslation();
  const { logout, profile } = useAuth();
  const { showToast } = useToast();
  const { eventType } = useEventSeason();
  const { pendingUsers, refreshPendingUsers } = usePendingUsers();
  const pendingApprovalsCount = pendingUsers.filter((user) => !user.isVerified).length;
  const items = navigationItemsForRole(role, 'more', {
    eventOnlyOrganizer: isEventOnlyOrganizer(profile, eventType),
  });

  useFocusEffect(useCallback(() => {
    if (role !== UserRole.FOSZERVEZO) return undefined;

    let isFocused = true;
    void refreshPendingUsers(eventType).catch((error: unknown) => {
      if (!isFocused) return;
      const message = errorMessage(error);
      showToast(t('alerts.generic', { message }), 'error');
    });
    return () => {
      isFocused = false;
    };
  }, [eventType, refreshPendingUsers, role, showToast, t]));

  return (
    <View style={styles.moreScreen}>
      <ScrollView contentContainerStyle={styles.moreContent}>
        <Text style={styles.moreTitle}>{t('navigation.more')}</Text>
        {items.map((item) => (
          <NavigationLink
            key={item.key}
            item={item}
            list
            badge={item.key === 'admin' ? pendingApprovalsCount : undefined}
            onPress={() => openNavigationItem(item, router, logout)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  moreScreen: { flex: 1, backgroundColor: '#121212', width: '100%' },
  moreContent: { padding: 20, paddingBottom: 16, width: '100%', maxWidth: 760, alignSelf: 'center' },
  moreTitle: { color: '#FFF', fontWeight: 'bold', fontSize: 22, marginBottom: 16 },
});
