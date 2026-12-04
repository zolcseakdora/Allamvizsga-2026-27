import { Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { adminCardStyles } from '@/src/components/admin/admin-card-styles';
import { FilterChip } from '@/src/components/controls/filter-chip';
import { WEEKDAYS, WEEKDAY_LABEL_KEYS } from '@/src/constants/event-days';
import { useProgramForm } from '@/src/hooks/admin/use-program-form';
import { colors } from '@/src/theme/colors';

type ProgramFormCardProps = {
  programId?: string;
  dayId?: string;
  canDeleteDays: boolean;
};

function weekdayLabelKey(weekday: string) {
  return WEEKDAY_LABEL_KEYS[weekday as keyof typeof WEEKDAY_LABEL_KEYS] ?? weekday;
}

export function ProgramFormCard({ programId, dayId, canDeleteDays }: ProgramFormCardProps) {
  const { t } = useTranslation();
  const form = useProgramForm({ programId, dayId });
  const saveLabelKey = form.isEditing ? 'admin.updateProgram' : 'admin.saveProgram';

  const weekdayChips = (
    <View style={adminCardStyles.dayList}>
      {WEEKDAYS.map((weekday) => (
        <FilterChip
          key={weekday}
          label={t(weekdayLabelKey(weekday))}
          selected={form.weekday === weekday}
          onPress={() => form.selectWeekday(weekday)}
          style={adminCardStyles.dayChip}
        />
      ))}
    </View>
  );

  const dateInput = (
    <TextInput
      style={adminCardStyles.input}
      placeholder={t('admin.programDatePlaceholder')}
      placeholderTextColor={colors.textSubtle}
      value={form.date}
      onChangeText={form.changeDate}
      keyboardType="numbers-and-punctuation"
    />
  );

  return (
    <View style={adminCardStyles.card}>
      <Text style={adminCardStyles.cardTitle}>📅 {t(form.isEditing ? 'admin.editProgram' : 'admin.addProgram')}</Text>
      <Text style={adminCardStyles.profileLabel}>{t('admin.chooseDay')}</Text>
      {form.isFebrutalis && form.eventDays.length > 0 ? (
        <>
          <View style={adminCardStyles.dayList}>
            {form.eventDays.map((day) => (
              <View key={day.id} style={styles.dynamicDayRow}>
                <FilterChip
                  label={t(weekdayLabelKey(day.weekday))}
                  selected={form.selectedDayId === day.id}
                  onPress={() => form.selectDay(day.id)}
                  style={adminCardStyles.dayChip}
                />
                {canDeleteDays && (
                  <TouchableOpacity style={styles.deleteDayButton} onPress={() => void form.removeDay(day.id)}>
                    <Text style={styles.deleteDayText}>{t('admin.deleteDay')}</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
          <Text style={adminCardStyles.profileLabel}>{t('admin.chooseWeekday')}</Text>
          {weekdayChips}
          {dateInput}
          <TouchableOpacity style={adminCardStyles.outlineButton} onPress={() => void form.addDay()}>
            <Text style={adminCardStyles.outlineButtonText}>＋ {t('admin.addDay')}</Text>
          </TouchableOpacity>
        </>
      ) : (
        <>
          {weekdayChips}
          {dateInput}
        </>
      )}
      <TextInput style={adminCardStyles.input} placeholder={t('admin.programTitlePlaceholder')} placeholderTextColor={colors.textSubtle} value={form.title} onChangeText={form.setTitle} />
      <TextInput style={adminCardStyles.input} placeholder={t('admin.timePlaceholder')} placeholderTextColor={colors.textSubtle} value={form.time} onChangeText={form.setTime} keyboardType="numbers-and-punctuation" />
      <TextInput style={adminCardStyles.input} placeholder={t('admin.locationPlaceholder')} placeholderTextColor={colors.textSubtle} value={form.location} onChangeText={form.setLocation} />
      <TextInput
        style={adminCardStyles.notificationBody}
        placeholder={t('admin.programDescriptionPlaceholder')}
        placeholderTextColor={colors.textSubtle}
        multiline
        value={form.description}
        onChangeText={form.setDescription}
      />
      <View style={adminCardStyles.dayList}>
        <FilterChip
          label={`⭐ ${t('admin.featuredProgram')}`}
          selected={form.isHeadline}
          onPress={() => form.setIsHeadline(!form.isHeadline)}
          style={adminCardStyles.dayChip}
        />
      </View>
      <TouchableOpacity style={adminCardStyles.outlineButton} onPress={() => void form.pickImage()} disabled={form.isSaving}>
        <Text style={adminCardStyles.outlineButtonText}>{t('admin.chooseProgramImage')}</Text>
      </TouchableOpacity>
      {form.imagePreview ? (
        <Image source={{ uri: form.imagePreview }} style={styles.programImagePreview} resizeMode="cover" />
      ) : null}
      <TouchableOpacity
        style={[adminCardStyles.solidButton, form.isSaving && styles.savingButton]}
        onPress={() => void form.save()}
        disabled={form.isSaving}
      >
        <Text style={adminCardStyles.solidButtonText}>
          {form.isSaving ? t('admin.uploading') : t(saveLabelKey)}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  dynamicDayRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  deleteDayButton: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, backgroundColor: colors.activeSurfaceSubtle, borderWidth: 1, borderColor: colors.primary },
  deleteDayText: { color: colors.primary, fontSize: 11, fontWeight: 'bold' },
  programImagePreview: { width: 120, height: 80, borderRadius: 8, alignSelf: 'center', marginBottom: 12 },
  savingButton: { opacity: 0.7 },
});
