import { Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AppLanguage } from '@/src/i18n';
import type { UserRole } from '@/src/types/auth';
import { roleLabel } from '@/src/utils/role-label';
import { colors } from '@/src/theme/colors';
import { screenStyles } from '@/src/theme/screen-styles';

type ProfileScreenProps = {
  name: string;
  email?: string | null;
  team: string;
  role: UserRole;
  profileImage: string | null;
  hasIgazolas: boolean;
  isVerified: boolean;
  isUploading: boolean;
  onBack: () => void;
  onUploadProfileImage: () => void;
  onSaveName: (name: string) => Promise<boolean>;
  language: AppLanguage;
  onChangeLanguage: (language: AppLanguage) => void;
};

export function ProfileScreen({
  name,
  email,
  team,
  role,
  profileImage,
  hasIgazolas,
  isVerified,
  isUploading,
  onBack,
  onUploadProfileImage,
  onSaveName,
  language,
  onChangeLanguage,
}: ProfileScreenProps) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const [draftName, setDraftName] = useState<string | null>(null);
  const [isSavingName, setIsSavingName] = useState(false);
  const editedName = draftName ?? name;
  const trimmedName = editedName.trim();
  const canSaveName = !isSavingName && trimmedName.length > 0 && trimmedName !== name.trim();

  const handleSaveName = async () => {
    setIsSavingName(true);
    try {
      if (await onSaveName(editedName)) setDraftName(null);
    } finally {
      setIsSavingName(false);
    }
  };

  const translatedRole = roleLabel(role, t);

  return (
    <SafeAreaView edges={['left', 'right']} style={screenStyles.container}>
      <View style={styles.webWrapper}>
        {width < 900 && (
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <Text style={screenStyles.backText}>← {t('profile.back')}</Text>
          </TouchableOpacity>
        )}
        <Text style={styles.title}>👤 {t('profile.title')}</Text>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <TouchableOpacity onPress={onUploadProfileImage} style={styles.avatarContainer} disabled={isUploading}>
            {profileImage ? <Image source={{ uri: profileImage }} style={styles.avatar} /> : <Text style={styles.avatarPlaceholder}>📷</Text>}
          </TouchableOpacity>
          <Text style={styles.avatarHint}>{isUploading ? t('common.uploading') : t('profile.editPhoto')}</Text>
          <View style={styles.profileInfoCard}>
            <Text style={styles.profileLabel}>{t('profile.name')}:</Text>
            <TextInput
              style={styles.nameInput}
              value={editedName}
              onChangeText={setDraftName}
              maxLength={120}
              placeholder={t('profile.noName')}
              placeholderTextColor={colors.textSubtle}
              accessibilityLabel={t('profile.name')}
            />
            <TouchableOpacity
              style={[styles.saveNameButton, !canSaveName && styles.saveNameButtonDisabled]}
              onPress={() => void handleSaveName()}
              disabled={!canSaveName}
            >
              <Text style={styles.saveNameText}>{t('profile.saveName')}</Text>
            </TouchableOpacity>
            <Text style={styles.profileLabel}>{t('common.email')}:</Text>
            <Text style={styles.profileValue}>{email}</Text>
            <Text style={styles.profileLabel}>{t('common.team')}:</Text>
            <Text style={styles.profileValue}>{team || t('profile.individualTeam')}</Text>
            <Text style={styles.profileLabel}>{t('common.role')}:</Text>
            <Text style={[styles.profileValue, styles.roleValue]}>{translatedRole}</Text>

            <Text style={styles.profileLabel}>{t('profile.studentId')}:</Text>
            <Text style={[styles.verificationStatus, { color: hasIgazolas ? (isVerified ? colors.success : colors.warning) : colors.primary }]}>
              {hasIgazolas ? (isVerified ? `✅ ${t('verification.accepted')}` : `⏳ ${t('verification.pending')}`) : `❌ ${t('verification.missing')}`}
            </Text>

            <Text style={styles.profileLabel}>{t('profile.language')}:</Text>
            <View style={styles.languageRow}>
              {(['hu', 'en'] as const).map((option) => (
                <TouchableOpacity
                  key={option}
                  style={[styles.languageButton, language === option && styles.languageButtonActive]}
                  onPress={() => onChangeLanguage(option)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: language === option }}
                >
                  <Text style={styles.languageButtonText}>
                    {t(option === 'hu' ? 'language.hungarian' : 'language.english')}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  webWrapper: { width: '100%', maxWidth: 1000, flex: 1, padding: 24, alignSelf: 'flex-start' },
  backButton: { marginBottom: 15 },
  title: { fontSize: 20, fontWeight: 'bold', color: colors.text, marginBottom: 6, textAlign: 'center', letterSpacing: 1 },
  scrollContent: { alignItems: 'center', paddingVertical: 10 },
  avatarContainer: { width: 90, height: 90, borderRadius: 45, backgroundColor: colors.surface, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: colors.primary, overflow: 'hidden', marginBottom: 5 },
  avatar: { width: '100%', height: '100%' },
  avatarPlaceholder: { fontSize: 35 },
  avatarHint: { fontSize: 12, color: colors.textMuted, marginBottom: 15 },
  profileInfoCard: { width: '100%', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 16, marginTop: 10 },
  profileLabel: { fontSize: 12, color: colors.textMuted, marginTop: 8 },
  profileValue: { fontSize: 15, fontWeight: 'bold', color: colors.text },
  nameInput: { borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 8, padding: 10, color: colors.text, marginTop: 4 },
  saveNameButton: { alignSelf: 'flex-start', backgroundColor: colors.primary, borderRadius: 7, paddingHorizontal: 14, paddingVertical: 9, marginTop: 8 },
  saveNameButtonDisabled: { opacity: 0.5 },
  saveNameText: { color: colors.text, fontWeight: 'bold' },
  roleValue: { color: colors.primary },
  verificationStatus: { fontWeight: 'bold' },
  languageRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  languageButton: { borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 7, paddingHorizontal: 12, paddingVertical: 8 },
  languageButtonActive: { borderColor: colors.primary, backgroundColor: colors.activeSurfaceSubtle },
  languageButtonText: { color: colors.text, fontWeight: 'bold' },
});