import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EventSelector } from '@/src/components/event-selector';
import { useAuth } from '@/src/context/AuthContext';
import { useEventSeason } from '@/src/context/EventSeasonContext';
import { useNotifications } from '@/src/hooks/use-notifications';
import type { UserRole } from '@/src/types/auth';
import { roleLabel } from '@/src/utils/role-label';
import { colors } from '@/src/theme/colors';

export function AppNavigationHeader({ role }: { role: UserRole }) {
  const router = useRouter();
  const { t } = useTranslation();
  const { logout, profile } = useAuth();
  const { eventConfig } = useEventSeason();
  const { unreadCount } = useNotifications();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const brandLabel = t(eventConfig.labels.brand);

  return (
    <View
      style={[
        styles.header,
        width >= 900 && styles.desktopHeader,
        {
          paddingTop: width < 900 ? insets.top : insets.top + 8,
          paddingBottom: width < 900 ? 8 : 10,
          paddingHorizontal: width < 600 ? 10 : 22,
          ...(width < 900 ? { minHeight: insets.top + 56, flexWrap: 'nowrap' as const } : {}),
        },
      ]}
    >
      <Pressable
        style={styles.brandBlock}
        onPress={() => router.replace('/')}
        accessibilityRole="link"
      >
        <Text style={[styles.brand, width < 600 && styles.compactBrand]} numberOfLines={1}>
          {brandLabel}
        </Text>
      </Pressable>
      <View
        style={[
          styles.headerActions,
          width < 600 && styles.compactActions,
        ]}
      >
        <EventSelector />
        <Pressable
          onPress={() => router.push('/notifications')}
          style={styles.bellButton}
          accessibilityRole="button"
          accessibilityLabel={t('navigation.notifications')}
        >
          <Ionicons name="notifications-outline" size={23} color={colors.text} />
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
            </View>
          )}
        </Pressable>
        <Pressable
          onPress={() => router.push('/profile')}
          style={[styles.profileAction, width >= 900 && styles.desktopProfileAction]}
          accessibilityRole="button"
          accessibilityLabel={`${profile?.name || t('home.profile')}, ${roleLabel(role, t)}`}
        >
          {profile?.profileImage ? (
            <Image source={{ uri: profile.profileImage }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Ionicons name="person-outline" size={18} color={colors.text} />
            </View>
          )}
          {width >= 900 && (
            <View style={[styles.profileLabels, styles.desktopProfileLabels]}>
              <Text style={[styles.profileName, width >= 900 && styles.desktopProfileName]} numberOfLines={1}>
                {profile?.name || t('home.profile')}
              </Text>
              <Text style={styles.desktopRoleBadge} numberOfLines={1}>
                {roleLabel(role, t)}
              </Text>
            </View>
          )}
        </Pressable>
        {width >= 900 && (
          <Pressable onPress={() => void logout()} style={styles.headerButton}>
            <Text style={styles.logoutText}>{t('common.logout')}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 76,
    paddingHorizontal: 22,
    paddingVertical: 10,
    backgroundColor: colors.navigation,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  desktopHeader: { backgroundColor: colors.backgroundDark, borderBottomColor: colors.primary },
  brandBlock: { flex: 1, minWidth: 0, justifyContent: 'center' },
  brand: { color: colors.text, fontSize: 18, fontWeight: '800', letterSpacing: 1 },
  compactBrand: { fontSize: 13 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  compactActions: { gap: 7 },
  bellButton: { position: 'relative', padding: 5 },
  badge: {
    position: 'absolute',
    top: -2,
    right: -5,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  badgeText: { color: colors.text, fontSize: 10, fontWeight: 'bold' },
  profileAction: { flexDirection: 'row', alignItems: 'center', gap: 7, maxWidth: 210, flexShrink: 0 },
  desktopProfileAction: { gap: 9, maxWidth: 320 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.border },
  avatarPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileLabels: { maxWidth: 155 },
  desktopProfileLabels: { maxWidth: 230, flexShrink: 0 },
  profileName: { color: colors.text, fontSize: 13, fontWeight: 'bold' },
  desktopProfileName: { fontSize: 14, fontWeight: '800' },
  desktopRoleBadge: {
    alignSelf: 'flex-start',
    color: colors.text,
    backgroundColor: colors.primaryStrong,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    overflow: 'hidden',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 3,
  },
  headerButton: { paddingVertical: 8 },
  logoutText: { color: colors.textMuted, fontWeight: 'bold', fontSize: 12 },
});
