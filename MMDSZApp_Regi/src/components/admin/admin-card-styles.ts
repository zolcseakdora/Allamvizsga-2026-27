import { StyleSheet } from 'react-native';
import { colors } from '@/src/theme/colors';

export const adminCardStyles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 16, marginBottom: 15 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: colors.text, marginBottom: 6 },
  cardText: { color: colors.textMuted, fontSize: 13, marginBottom: 12 },
  sectionSubtitle: { color: colors.text, fontSize: 14, fontWeight: 'bold', marginTop: 4, marginBottom: 6 },
  profileLabel: { fontSize: 12, color: colors.textMuted, marginTop: 8 },
  dayList: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10, marginTop: 5 },
  dayChip: { marginBottom: 6 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 12, marginBottom: 12, backgroundColor: colors.surface, color: colors.text },
  notificationBody: { height: 70, textAlignVertical: 'top', borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 12, marginBottom: 12, backgroundColor: colors.surface, color: colors.text },
  solidButton: { backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 14, alignItems: 'center' },
  solidButtonText: { color: colors.text, fontWeight: 'bold', letterSpacing: 1, textAlign: 'center' },
  outlineButton: { borderWidth: 2, borderColor: colors.primary, borderRadius: 8, paddingVertical: 10, paddingHorizontal: 15, alignItems: 'center', marginBottom: 14, backgroundColor: colors.surface },
  lastOutlineButton: { marginBottom: 0 },
  outlineButtonText: { color: colors.text, fontWeight: 'bold' },
  emptyState: { color: colors.textSubtle, textAlign: 'center', marginTop: 10 },
});
