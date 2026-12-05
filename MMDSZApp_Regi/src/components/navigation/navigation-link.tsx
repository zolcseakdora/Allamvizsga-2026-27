import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { NavigationItem } from '@/src/constants/roles';
import { colors } from '@/src/theme/colors';

function getItemStyle(sidebar: boolean, list: boolean) {
  if (sidebar) return styles.sidebarItem;
  if (list) return styles.moreMenuItem;
  return styles.moreItem;
}

export function NavigationLink({
  item,
  sidebar = false,
  list = false,
  active = false,
  badge,
  onPress,
}: {
  item: NavigationItem;
  sidebar?: boolean;
  list?: boolean;
  active?: boolean;
  badge?: number;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const itemStyle = getItemStyle(sidebar, list);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityState={{ selected: active }}
      style={[
        itemStyle,
        active && (sidebar ? styles.sidebarActiveItem : styles.activeItem),
      ]}
    >
      <Text style={[styles.itemIcon, sidebar && styles.sidebarIcon]}>{item.icon}</Text>
      <Text
        style={[
          styles.itemLabel,
          sidebar && styles.sidebarLabel,
          list && styles.moreLabel,
          active && styles.activeLabel,
        ]}
        numberOfLines={1}
      >
        {t(item.labelKey)}
      </Text>
      {badge !== undefined && badge > 0 && (
        <View style={styles.itemBadge}>
          <Text style={styles.itemBadgeText}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sidebarItem: {
    minHeight: 42,
    paddingHorizontal: 10,
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  moreMenuItem: {
    minHeight: 52,
    width: '100%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  moreItem: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 1,
    paddingVertical: 4,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  sidebarActiveItem: { backgroundColor: colors.activeSurface, borderLeftWidth: 3, borderLeftColor: colors.primary },
  activeItem: { backgroundColor: colors.activeSurfaceSubtle },
  itemIcon: { fontSize: 18 },
  sidebarIcon: { fontSize: 22 },
  itemLabel: { color: colors.textMuted, fontSize: 10, fontWeight: '600' },
  sidebarLabel: { fontSize: 15, fontWeight: '600' },
  moreLabel: { fontSize: 15, fontWeight: '600' },
  activeLabel: { color: colors.primary },
  itemBadge: {
    minWidth: 19,
    height: 19,
    borderRadius: 10,
    marginLeft: 'auto',
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  itemBadgeText: { color: colors.text, fontSize: 10, fontWeight: 'bold' },
});
