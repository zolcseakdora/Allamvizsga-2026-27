import { Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { adminCardStyles } from '@/src/components/admin/admin-card-styles';
import { CaptainCodeCard } from '@/src/components/admin/captain-code-card';
import { ManagementCard } from '@/src/components/admin/management-card';
import { NotificationCard } from '@/src/components/admin/notification-card';
import { VerificationCard } from '@/src/components/admin/verification-card';
import { FilterChip } from '@/src/components/controls/filter-chip';
import {
  WEEKDAYS,
  WEEKDAY_LABEL_KEYS,
} from '@/src/constants/event-days';

type AdminDashboardScreenProps = {
  adminEventDay: string;
  adminEventTitle: string;
  adminEventTime: string;
  adminEventLocation: string;
  adminEventDescription: string;
  adminEventIsHeadline: boolean;
  adminEventImage?: string;
  adminEventDate: string;
  eventType?: 'februtalis' | 'diaknapok';
  isFebrutalisOrganizer?: boolean;
  isHeadOrganizer: boolean;
  autoLoadVerifications: boolean;
  canDeleteEvent?: boolean;
  eventDays?: Array<{ id: string; date: string; weekday: string; order: number }>;
  selectedDayId?: string | null;
  isEditingEvent: boolean;
  isUploading: boolean;
  onBack: () => void;
  onEventDayChange: (day: string) => void;
  onEventDateChange: (date: string) => void;
  onEventTitleChange: (value: string) => void;
  onEventTimeChange: (value: string) => void;
  onEventLocationChange: (value: string) => void;
  onEventDescriptionChange: (value: string) => void;
  onEventIsHeadlineChange: (value: boolean) => void;
  onEventDaySelect?: (dayId: string | null) => void;
  onNewDayNameChange?: (value: string) => void;
  onAddDay?: () => void;
  onDeleteDay?: (dayId: string) => void;
  onPickEventImage: () => void;
  onAddEvent: () => void;
}

export function AdminDashboardScreen({
  adminEventDay,
  adminEventTitle,
  adminEventTime,
  adminEventLocation,
  adminEventDescription,
  adminEventIsHeadline,
  adminEventImage,
  adminEventDate,
  eventType,
  isFebrutalisOrganizer = false,
  isHeadOrganizer,
  autoLoadVerifications,
  canDeleteEvent = true,
  eventDays,
  selectedDayId,
  isEditingEvent,
  isUploading,
  onBack,
  onEventDayChange,
  onEventDateChange,
  onEventTitleChange,
  onEventTimeChange,
  onEventLocationChange,
  onEventDescriptionChange,
  onEventIsHeadlineChange,
  onEventDaySelect,
  onNewDayNameChange,
  onAddDay,
  onDeleteDay,
  onPickEventImage,
  onAddEvent,
}: AdminDashboardScreenProps) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const isFebrutalis = eventType === 'februtalis';

  return (
    <SafeAreaView edges={['left', 'right']} style={styles.container}>
      <View style={styles.webWrapper}>
        <View style={styles.headerRow}>
          {width < 900 && <TouchableOpacity onPress={onBack}>
            <Text style={styles.backText}>← {t('common.back')}</Text>
          </TouchableOpacity>}
        </View>
        <Text style={styles.title}>⚙️ {t('admin.title')}</Text>

        <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
          {!isFebrutalis && !isFebrutalisOrganizer && <CaptainCodeCard isHeadOrganizer={isHeadOrganizer} />}
          <ManagementCard isFebrutalisOrganizer={isFebrutalisOrganizer} />

          <View style={adminCardStyles.card}>
            <Text style={adminCardStyles.cardTitle}>📅 {t(isEditingEvent ? 'admin.editProgram' : 'admin.addProgram')}</Text>
            <Text style={adminCardStyles.profileLabel}>{t('admin.chooseDay')}</Text>
            {isFebrutalis && eventDays && eventDays.length > 0 ? (
              <>
                <View style={adminCardStyles.dayList}>
                  {eventDays.map(day => (
                    <View key={day.id} style={styles.dynamicDayRow}>
                      <FilterChip label={t(WEEKDAY_LABEL_KEYS[day.weekday as keyof typeof WEEKDAY_LABEL_KEYS] ?? day.weekday)} selected={selectedDayId === day.id} onPress={() => onEventDaySelect?.(day.id)} style={adminCardStyles.dayChip} />
                      {canDeleteEvent && (
                        <TouchableOpacity style={styles.deleteDayButton} onPress={() => onDeleteDay?.(day.id)}>
                          <Text style={styles.deleteDayText}>{t('admin.deleteDay')}</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  ))}
                </View>
                <Text style={adminCardStyles.profileLabel}>{t('admin.chooseWeekday')}</Text>
                <View style={adminCardStyles.dayList}>
                  {WEEKDAYS.map((weekday) => (
                    <FilterChip
                      key={weekday}
                      label={t(WEEKDAY_LABEL_KEYS[weekday as keyof typeof WEEKDAY_LABEL_KEYS])}
                      selected={adminEventDay === weekday}
                      onPress={() => onNewDayNameChange?.(weekday)}
                      style={adminCardStyles.dayChip}
                    />
                  ))}
                </View>
                <TextInput style={adminCardStyles.input} placeholder={t('admin.programDatePlaceholder')} placeholderTextColor="#888" value={adminEventDate} onChangeText={onEventDateChange} keyboardType="numbers-and-punctuation" />
                <TouchableOpacity style={adminCardStyles.outlineButton} onPress={onAddDay}>
                  <Text style={adminCardStyles.outlineButtonText}>＋ {t('admin.addDay')}</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <View style={adminCardStyles.dayList}>
                  {WEEKDAYS.map((weekday) => (
                    <FilterChip
                      key={weekday}
                      label={t(WEEKDAY_LABEL_KEYS[weekday as keyof typeof WEEKDAY_LABEL_KEYS])}
                      selected={adminEventDay === weekday}
                      onPress={() => onEventDayChange(weekday)}
                      style={adminCardStyles.dayChip}
                    />
                  ))}
                </View>
                <TextInput
                  style={adminCardStyles.input}
                  placeholder={t('admin.programDatePlaceholder')}
                  placeholderTextColor="#888"
                  value={adminEventDate}
                  onChangeText={onEventDateChange}
                  keyboardType="numbers-and-punctuation"
                />
              </>
            )}
            <TextInput style={adminCardStyles.input} placeholder={t('admin.programTitlePlaceholder')} placeholderTextColor="#888" value={adminEventTitle} onChangeText={onEventTitleChange} />
            <TextInput style={adminCardStyles.input} placeholder={t('admin.timePlaceholder')} placeholderTextColor="#888" value={adminEventTime} onChangeText={onEventTimeChange} keyboardType="numbers-and-punctuation" />
            <TextInput style={adminCardStyles.input} placeholder={t('admin.locationPlaceholder')} placeholderTextColor="#888" value={adminEventLocation} onChangeText={onEventLocationChange} />
            <TextInput
              style={adminCardStyles.notificationBody}
              placeholder={t('admin.programDescriptionPlaceholder')}
              placeholderTextColor="#888"
              multiline
              value={adminEventDescription}
              onChangeText={onEventDescriptionChange}
            />
            <View style={adminCardStyles.dayList}>
              <FilterChip
                label={`⭐ ${t('admin.featuredProgram')}`}
                selected={adminEventIsHeadline}
                onPress={() => onEventIsHeadlineChange(!adminEventIsHeadline)}
                style={adminCardStyles.dayChip}
              />
            </View>
            <TouchableOpacity style={adminCardStyles.outlineButton} onPress={onPickEventImage} disabled={isUploading}>
              <Text style={adminCardStyles.outlineButtonText}>{t('admin.chooseProgramImage')}</Text>
            </TouchableOpacity>
            {adminEventImage && <Image source={{ uri: adminEventImage }} style={styles.programImagePreview} resizeMode="cover" />}
            <TouchableOpacity style={[adminCardStyles.solidButton, { opacity: isUploading ? 0.7 : 1 }]} onPress={onAddEvent} disabled={isUploading}>
              <Text style={adminCardStyles.solidButtonText}>{isUploading ? t('admin.uploading') : t(isEditingEvent ? 'admin.updateProgram' : 'admin.saveProgram')}</Text>
            </TouchableOpacity>
          </View>

          {!isFebrutalisOrganizer && <NotificationCard />}
          {!isFebrutalisOrganizer && (
            <VerificationCard autoLoad={autoLoadVerifications} canApprove={isHeadOrganizer} />
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212', justifyContent: 'center', alignItems: 'center' },
  webWrapper: { width: '100%', maxWidth: 1000, flex: 1, padding: 24, alignSelf: 'flex-start' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  backText: { color: '#EC2127', fontSize: 16, fontWeight: 'bold' },
  title: { fontSize: 20, fontWeight: 'bold', color: '#EC2127', marginBottom: 6, textAlign: 'center', letterSpacing: 1, marginTop: 15 },
  scroll: { width: '100%' },
  dynamicDayRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  deleteDayButton: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, backgroundColor: '#2A1C1D', borderWidth: 1, borderColor: '#EC2127' },
  deleteDayText: { color: '#EC2127', fontSize: 11, fontWeight: 'bold' },
  programImagePreview: { width: 120, height: 80, borderRadius: 8, alignSelf: 'center', marginBottom: 12 },
});