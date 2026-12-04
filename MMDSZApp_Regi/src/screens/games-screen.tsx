import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import type { GameEntry } from '@/src/constants/games';
import { getGameText } from '@/src/constants/games';
import { colors } from '@/src/theme/colors';
import { screenStyles } from '@/src/theme/screen-styles';

type GamesScreenProps = {
  title: string;
  subtitle: string;
  items: GameEntry[];
  onBack?: () => void;
  onSelect: (item: GameEntry) => void;
};

export function GamesScreen({ title, subtitle, items, onBack, onSelect }: GamesScreenProps) {
  const { t, i18n } = useTranslation();
  const { width } = useWindowDimensions();
  const columns = width < 600 ? 2 : 3;
  const cardWidth = `${100 / columns - 1.5}%` as `${number}%`;

  return (
    <SafeAreaView edges={['left', 'right']} style={screenStyles.container}>
      <View style={[screenStyles.webWrapper, width < 900 && screenStyles.mobileWebWrapper]}>
        <View style={styles.headerRow}>
          {onBack ? (
            <TouchableOpacity onPress={onBack} accessibilityRole="button">
              <Text style={screenStyles.backText}>← {t('common.back')}</Text>
            </TouchableOpacity>
          ) : <View />}
        </View>
        <Text style={[styles.title, width < 900 && screenStyles.mobileTitle]}>{title}</Text>
        <Text style={screenStyles.subtitle}>{subtitle}</Text>
        {items.length > 0 ? (
          <ScrollView
            style={styles.folderList}
            contentContainerStyle={styles.folderGrid}
            showsVerticalScrollIndicator={false}
          >
            {items.map(item => (
              <TouchableOpacity
                key={item.id}
                style={[styles.folderCard, { width: cardWidth, minWidth: width >= 900 ? 220 : 0 }]}
                onPress={() => onSelect(item)}
                accessibilityRole="button"
                accessibilityLabel={item.titleKey
                  ? t(item.titleKey)
                  : getGameText(item.title, i18n.language)}
              >
                <Text style={styles.folderIcon}>{item.icon}</Text>
                <Text style={styles.folderName} numberOfLines={2}>
                  {item.titleKey ? t(item.titleKey) : getGameText(item.title, i18n.language)}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>{t('games.notFound')}</Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, minHeight: 22 },
  title: { fontSize: 20, fontWeight: 'bold', color: colors.text, marginBottom: 6, textAlign: 'center', letterSpacing: 1, marginTop: 15 },
  folderList: { flex: 1, width: '100%', marginTop: 10 },
  folderGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', paddingBottom: 16 },
  folderCard: { height: 160, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  folderIcon: { fontSize: 36, marginBottom: 8 },
  folderName: { color: colors.text, fontWeight: 'bold', fontSize: 14, textAlign: 'center' },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyStateText: { color: colors.textSubtle, textAlign: 'center' },
});
