import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { AuthScreen } from '@/src/screens/auth-screen';
import { useAuth } from '@/src/context/AuthContext';
import { useToast } from '@/src/context/ToastContext';

import { AuthMode } from '@/src/types/auth';
import { errorMessage } from '@/src/utils/error-message';

export default function AuthRoute() {
  const { invite } = useLocalSearchParams<{ invite?: string }>();
  const [mode, setMode] = useState<AuthMode>(
    invite === '1' ? AuthMode.REGISTER_INVITED : AuthMode.LOGIN
  );
  const [previousInvite, setPreviousInvite] = useState(invite);
  if (invite !== previousInvite) {
    setPreviousInvite(invite);
    if (invite === '1') setMode(AuthMode.REGISTER_INVITED);
  }
  const { t } = useTranslation();
  const { login, register, resetPassword } = useAuth();
  const { showToast, showError } = useToast();
  const router = useRouter();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [teamName, setTeamName] = useState('');
  const [registrationCode, setRegistrationCode] = useState('');
  const [securePassword, setSecurePassword] = useState(true);

  const resetForm = () => {
    setFullName('');
    setEmail('');
    setPassword('');
    setTeamName('');
    setRegistrationCode('');
    setSecurePassword(true);
  };

  const handleLogin = async () => {
    if (!email || !password) return showToast(t('alerts.emailPasswordRequired'), 'error');
    try {
      await login(email, password);
      router.replace('/');
    } catch (error) {
      showToast(errorMessage(error), 'error');
    }
  };

  const handleForgotPassword = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) return showToast(t('alerts.resetEmailRequired'), 'error');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) return showToast(t('errors.invalidEmail'), 'error');
    try {
      await resetPassword(trimmedEmail);
      showToast(t('alerts.resetEmailSent'), 'success');
    } catch (error) {
      // Nem áruljuk el, hogy létezik-e fiók az adott címmel.
      if ((error as { code?: string } | null)?.code === 'auth/user-not-found') {
        showToast(t('alerts.resetEmailSent'), 'success');
        return;
      }
      showToast(errorMessage(error), 'error');
    }
  };

  const handleRegister = async () => {
    if (!fullName.trim() || !email.trim() || !password) {
      return showToast(t('alerts.requiredFields'), 'error');
    }
    if (mode === AuthMode.REGISTER_CAPTAIN && (!registrationCode.trim() || !teamName.trim())) {
      return showToast(t('alerts.requiredFields'), 'error');
    }

    try {
      await register({
        name: fullName.trim(),
        email: email.trim(),
        password,
        ...(mode === AuthMode.REGISTER_CAPTAIN
          ? { team: teamName.trim(), registrationCode: registrationCode.trim() }
          : {}),
        invited: mode === AuthMode.REGISTER_INVITED || mode === AuthMode.REGISTER_MEMBER,
      });
      router.replace('/');
    } catch (error: any) {
      showError(error);
    }
  };

  return (
    <AuthScreen
      mode={mode}
      fullName={fullName}
      teamName={teamName}
      registrationCode={registrationCode}
      email={email}
      password={password}
      securePassword={securePassword}
      onFullNameChange={setFullName}
      onTeamNameChange={setTeamName}
      onRegistrationCodeChange={setRegistrationCode}
      onEmailChange={setEmail}
      onPasswordChange={setPassword}
      onTogglePassword={() => setSecurePassword(!securePassword)}
      onSubmit={mode === AuthMode.LOGIN ? handleLogin : handleRegister}
      onForgotPassword={() => void handleForgotPassword()}
      onSetMode={(nextMode) => { setMode(nextMode); resetForm(); }}
    />
  );
}
