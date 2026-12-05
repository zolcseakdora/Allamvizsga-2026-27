import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { adminCardStyles as styles } from '@/src/components/admin/admin-card-styles';
import { FilterChip } from '@/src/components/controls/filter-chip';
import { useNotificationComposer } from '@/src/hooks/admin/use-notification-composer';
import { colors } from '@/src/theme/colors';

const AUDIENCES = ['everyone', 'captains', 'organizers'] as const;

export function NotificationCard() {
  const { t } = useTranslation();
  const {
    eventType,
    title,
    body,
    audience,
    isConfirming,
    setTitle,
    setBody,
    setAudience,
    requestSend,
    confirmSend,
    cancelSend,
  } = useNotificationComposer();

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>📯 {t('admin.sendNotification')}</Text>
      <Text style={styles.profileLabel}>{t('admin.notificationAudience')}</Text>
      <View style={styles.dayList}>
        {AUDIENCES.map((option) => (
          <FilterChip
            key={option}
            label={t(`notificationAudiences.${option}`)}
            selected={audience === option}
            onPress={() => setAudience(option)}
            style={styles.dayChip}
          />
        ))}
      </View>
      <TextInput style={styles.input} placeholder={t('admin.notificationTitlePlaceholder')} placeholderTextColor={colors.textSubtle} value={title} onChangeText={setTitle} />
      <TextInput style={styles.notificationBody} placeholder={t('admin.notificationBodyPlaceholder')} placeholderTextColor={colors.textSubtle} multiline value={body} onChangeText={setBody} />
      {isConfirming ? (
        <>
          <Text style={styles.emptyState}>
            {t('admin.notificationSummary', {
              event: t(`eventNames.${eventType}`),
              audience: t(`notificationAudiences.${audience}`),
            })}
          </Text>
          <View style={confirmStyles.row}>
            <TouchableOpacity style={[styles.solidButton, confirmStyles.button]} onPress={() => void confirmSend()}>
              <Text style={styles.solidButtonText}>{t('notifications.send')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.outlineButton, confirmStyles.button, confirmStyles.outline]} onPress={cancelSend}>
              <Text style={styles.outlineButtonText}>{t('common.cancel')}</Text>
            </TouchableOpacity>
          </View>
        </>
      ) : (
        <TouchableOpacity style={styles.solidButton} onPress={requestSend}>
          <Text style={styles.solidButtonText}>{t('admin.send')}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// A megerősítő gombok egyforma szélesek és magasak, egymás mellett.
const confirmStyles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10, marginTop: 5, marginBottom: 10 },
  button: { flex: 1, justifyContent: 'center', paddingHorizontal: 15 },
  outline: { marginBottom: 0 },
});
