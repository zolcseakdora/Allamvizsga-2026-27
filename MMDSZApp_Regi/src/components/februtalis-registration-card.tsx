import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/src/context/AuthContext';
import { useToast } from '@/src/context/ToastContext';
import { UserRole } from '@/src/types/auth';
import { normalizeTeamName } from '@/src/utils/team-name';
import { EventRegistrationExistsError, getFebrutalisRegistration } from '@/src/services/event-registrations';
import { colors } from '@/src/theme/colors';

// Csak csapatszerepkörrel lehet csapatként jelentkezni (a Firestore-szabály is ezt írja elő).
const TEAM_ROLES: UserRole[] = [UserRole.CSAPATTAG, UserRole.CSAPATKAPITANY, UserRole.ALCSAPATKAPITANY];

type RegistrationStatus =
  | { kind: 'loading' }
  | { kind: 'not-registered' }
  | { kind: 'registered'; teamName: string };

/**
 * Februtális-jelentkezés a már bejelentkezett felhasználónak, a Februtális nézetben.
 * Nem jelenik meg, ha a felhasználó már Februtális-csapatban van, vagy nem csapatszerepkörű.
 */
export function FebrutalisRegistrationCard() {
  const { t } = useTranslation();
  const { profile, user, registerForEvent } = useAuth();
  const { showToast, showError } = useToast();
  const [status, setStatus] = useState<RegistrationStatus>({ kind: 'loading' });
  const [teamName, setTeamName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const uid = user?.uid;
  const hasFebrutalisTeam = Boolean(profile?.eventMemberships?.februtalis?.teamId);
  const canRegister = Boolean(profile && TEAM_ROLES.includes(profile.role));
  const isVisible = Boolean(uid) && canRegister && !hasFebrutalisTeam;

  useEffect(() => {
    if (!uid || !isVisible) return undefined;
    let isCancelled = false;
    getFebrutalisRegistration(uid)
      .then((registration) => {
        if (isCancelled) return;
        setStatus(registration
          ? { kind: 'registered', teamName: registration.teamName }
          : { kind: 'not-registered' });
      })
      .catch((error: unknown) => {
        if (isCancelled) return;
        console.warn('A Februtális-jelentkezés állapota nem olvasható:', error);
        setStatus({ kind: 'not-registered' });
      });
    return () => {
      isCancelled = true;
    };
  }, [isVisible, uid]);

  if (!isVisible || status.kind === 'loading') return null;

  const handleSubmit = async () => {
    const normalizedTeamName = normalizeTeamName(teamName);
    if (normalizedTeamName.length < 2 || normalizedTeamName.length > 60) {
      showToast(t('februtalisRegistration.teamNameRequired'), 'error');
      return;
    }
    setIsSubmitting(true);
    try {
      await registerForEvent('februtalis', normalizedTeamName);
      setStatus({ kind: 'registered', teamName: normalizedTeamName });
      showToast(t('februtalisRegistration.success'), 'success');
    } catch (error) {
      if (error instanceof EventRegistrationExistsError) {
        showToast(t('februtalisRegistration.alreadyRegistered'), 'error');
      } else {
        showError(error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (status.kind === 'registered') {
    return (
      <View style={styles.card}>
        <Text style={styles.title}>✅ {t('februtalisRegistration.registeredTitle')}</Text>
        <Text style={styles.text}>
          {t('februtalisRegistration.registeredBody', { team: status.teamName })}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>📝 {t('februtalisRegistration.title')}</Text>
      <Text style={styles.text}>{t('februtalisRegistration.description')}</Text>
      <TextInput
        style={styles.input}
        placeholder={t('februtalisRegistration.teamNamePlaceholder')}
        placeholderTextColor={colors.textSubtle}
        value={teamName}
        onChangeText={setTeamName}
        maxLength={60}
      />
      <TouchableOpacity
        style={[styles.button, isSubmitting && styles.buttonDisabled]}
        onPress={() => void handleSubmit()}
        disabled={isSubmitting}
      >
        <Text style={styles.buttonText}>
          {isSubmitting ? t('februtalisRegistration.submitting') : t('februtalisRegistration.submit')}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary, borderRadius: 10, padding: 16, marginBottom: 15 },
  title: { fontSize: 16, fontWeight: 'bold', color: colors.text, marginBottom: 6 },
  text: { fontSize: 14, color: colors.textMuted, lineHeight: 20, marginBottom: 12 },
  input: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: 8, color: colors.text, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 12 },
  button: { backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 12, alignItems: 'center' },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: colors.text, fontWeight: 'bold' },
});
