import { StyleSheet } from 'react-native';

import { colors } from '@/src/theme/colors';

export const screenStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' },
  webWrapper: { width: '100%', maxWidth: 1200, flex: 1, padding: 24, alignSelf: 'flex-start' },
  mobileWebWrapper: { paddingTop: 12, paddingHorizontal: 12, paddingBottom: 0 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  backText: { color: colors.primary, fontSize: 16, fontWeight: 'bold' },
  refreshText: { color: colors.success, fontSize: 15, fontWeight: 'bold' },
  mobileTitle: { marginTop: 0 },
  subtitle: { fontSize: 13, color: colors.textMuted, marginBottom: 20, textAlign: 'center' },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: colors.text, marginBottom: 6 },
  cardText: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },
});
