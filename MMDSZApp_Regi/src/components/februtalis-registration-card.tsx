import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { doc, getDoc, FirestoreError } from 'firebase/firestore';

import { db } from '@/src/config/firebase';
import { useAuth } from '@/src/context/AuthContext';
import { useToast } from '@/src/context/ToastContext';
import { UserRole } from '@/src/types/auth';
import { normalizeTeamName } from '@/src/utils/team-name';

// Csak csapatszerepkörrel lehet csapatként jelentkezni (a Firestore-szabály is ezt írja elő).
const TEAM_ROLES: UserRole[] = [UserRole.CSAPATTAG, UserRole.CSAPATKAPITANY, UserRole.ALCSAPATKAPITANY];

type RegistrationStatus =
  | { kind: 'loading' }
  | { kind: 'not-registered' }
  | { kind: 'registered'; teamName: string };

function isPermissionDenied(error: unknown) {
  return error instanceof FirestoreError && error.code === 'permission-denied';
}

/**
 * Februtális-jelentkezés a már bejelentkezett felhasználónak, a Februtális nézetben.
 * Nem jelenik meg, ha a felhasználó már Februtális-csapatban van, vagy nem csapatszerepkörű.
 */
export function FebrutalisRegistrationCard() {
  const { t } = useTranslation();
  const { profile, user, registerForEvent } = useAuth();
  const { showToast } = useToast();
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
    getDoc(doc(db, 'event_registrations', `${uid}_februtalis`))
      .then((snapshot) => {
        if (isCancelled) return;
        const savedTeamName = snapshot.get('teamName');
        setStatus(snapshot.exists() && typeof savedTeamName === 'string'
          ? { kind: 'registered', teamName: savedTeamName }
          : { kind: 'not-registered' });
      })
      .catch((error: unknown) => {
        if (isCancelled) return;
        // A szabály a saját jelentkezés olvasását csak létező dokumentumra engedi,
        // ezért a nem létező jelentkezés olvasása permission-denied hibát ad: ez "még nem jelentkezett".
        if (!isPermissionDenied(error)) {
          console.warn('A Februtális-jelentkezés állapota nem olvasható:', error);
        }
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
      if (isPermissionDenied(error)) {
        // A jelentkezés csak egyszer hozható létre; az ismételt írást a szabály elutasítja.
        showToast(t('februtalisRegistration.alreadyRegistered'), 'error');
      } else {
        const message = error instanceof Error ? error.message : String(error);
        showToast(t('alerts.generic', { message }), 'error');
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
        placeholderTextColor="#888"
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
  card: { backgroundColor: '#1E1E1E', borderWidth: 1, borderColor: '#EC2127', borderRadius: 10, padding: 16, marginBottom: 15 },
  title: { fontSize: 16, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 6 },
  text: { fontSize: 14, color: '#aaa', lineHeight: 20, marginBottom: 12 },
  input: { backgroundColor: '#121212', borderWidth: 1, borderColor: '#333', borderRadius: 8, color: '#FFF', paddingHorizontal: 12, paddingVertical: 10, marginBottom: 12 },
  button: { backgroundColor: '#EC2127', borderRadius: 8, paddingVertical: 12, alignItems: 'center' },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: '#FFF', fontWeight: 'bold' },
});
