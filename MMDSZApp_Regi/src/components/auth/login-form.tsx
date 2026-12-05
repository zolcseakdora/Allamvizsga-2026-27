import { Text, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { authStyles as styles } from '@/src/components/auth/auth-styles';
import { CredentialFields } from '@/src/components/auth/credential-fields';
import { EventSelector } from '@/src/components/event-selector';
import { AuthMode } from '@/src/types/auth';

type LoginFormProps = {
  email: string;
  password: string;
  securePassword: boolean;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onTogglePassword: () => void;
  onSubmit: () => void;
  onForgotPassword?: () => void;
  onSetMode: (mode: AuthMode) => void;
};

export function LoginForm({
  email,
  password,
  securePassword,
  onEmailChange,
  onPasswordChange,
  onTogglePassword,
  onSubmit,
  onForgotPassword,
  onSetMode,
}: LoginFormProps) {
  const { t } = useTranslation();

  return (
    <>
      <Text style={styles.title}>{t('auth.loginTitle')}</Text>
      <Text style={styles.subtitle}>{t('auth.appName')}</Text>
      <View style={styles.eventSelector}>
        <EventSelector />
      </View>

      <CredentialFields
        email={email}
        password={password}
        securePassword={securePassword}
        onEmailChange={onEmailChange}
        onPasswordChange={onPasswordChange}
        onTogglePassword={onTogglePassword}
      />

      <TouchableOpacity style={styles.solidButton} onPress={onSubmit}>
        <Text style={styles.solidButtonText}>{t('auth.login')}</Text>
      </TouchableOpacity>

      {onForgotPassword && (
        <TouchableOpacity onPress={onForgotPassword} style={styles.forgotPassword} accessibilityRole="link">
          <Text style={styles.forgotPasswordText}>{t('auth.forgotPassword')}</Text>
        </TouchableOpacity>
      )}

      <View style={styles.toggleMode}>
        <TouchableOpacity onPress={() => onSetMode(AuthMode.REGISTER_CAPTAIN)}>
          <Text style={styles.toggleModeText}>{t('auth.registerAsCaptain')}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => onSetMode(AuthMode.REGISTER_INVITED)} style={{ marginTop: 18 }}>
          <Text style={styles.toggleModeText}>{t('auth.registerWithInvitation')}</Text>
        </TouchableOpacity>
      </View>
    </>
  );
}
