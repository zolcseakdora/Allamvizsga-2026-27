import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { PHOTO_HUNT_TASKS } from '@/src/constants/photo-hunt';
import { colors } from '@/src/theme/colors';
import { screenStyles } from '@/src/theme/screen-styles';

type PhotoHuntScreenProps = {
  progress: Record<number, boolean>;
  uploadingTaskId: number | null;
  onBack: () => void;
  onRefresh: () => void;
  onUpload: (taskId: number) => void;
};

export function PhotoHuntScreen({ progress, uploadingTaskId, onBack, onRefresh, onUpload }: PhotoHuntScreenProps) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();

  return (
    <SafeAreaView edges={['left', 'right']} style={screenStyles.container}>
      <View style={[screenStyles.webWrapper, width < 900 && screenStyles.mobileWebWrapper]}>
        <View style={screenStyles.headerRow}>
          <TouchableOpacity onPress={onBack} accessibilityRole="button">
            <Text style={styles.backText}>← {t('common.back')}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onRefresh}><Text style={styles.refreshText}>🔄 {t('common.refresh')}</Text></TouchableOpacity>
        </View>
        <Text style={[styles.title, width < 900 && screenStyles.mobileTitle]}>📷 {t('photoHunt.title')}</Text>
        <Text style={screenStyles.subtitle}>{t('photoHunt.subtitle')}</Text>
        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        >
          {PHOTO_HUNT_TASKS.map(task => (
            <View key={task.id} style={styles.card}>
              <View style={styles.taskRow}>
                <View style={styles.taskDescription}>
                  <Text style={screenStyles.cardTitle}>{t(`photoHunt.tasks.${task.id}.title`)}</Text>
                  <Text style={screenStyles.cardText}>{t('photoHunt.criteria', { criteria: t(`photoHunt.tasks.${task.id}.criteria`) })}</Text>
                </View>
                {progress[task.id] ? (
                  <Text style={styles.completeIcon}>✅</Text>
                ) : (
                  <TouchableOpacity style={styles.uploadButton} onPress={() => onUpload(task.id)} disabled={uploadingTaskId !== null}>
                    <Text style={styles.uploadButtonText}>{uploadingTaskId === task.id ? t('common.uploading') : t('common.upload')}</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  backText: { color: colors.primary, fontWeight: 'bold' },
  refreshText: { color: colors.success, fontWeight: 'bold' },
  title: { fontSize: 20, fontWeight: 'bold', color: colors.text, marginBottom: 6, textAlign: 'center', letterSpacing: 1, marginTop: 15 },
  list: { flex: 1, width: '100%' },
  listContent: { paddingBottom: 16 },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 16, marginBottom: 15 },
  taskRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  taskDescription: { flex: 1, paddingRight: 10 },
  completeIcon: { fontSize: 24 },
  uploadButton: { borderWidth: 2, borderColor: colors.primary, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12, alignItems: 'center', backgroundColor: colors.surface },
  uploadButtonText: { color: colors.text, fontWeight: 'bold' },
});