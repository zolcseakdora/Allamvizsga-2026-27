import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { authStyles as styles } from '@/src/components/auth/auth-styles';
import { CredentialFields } from '@/src/components/auth/credential-fields';
import { AuthMode } from '@/src/types/auth';
import { colors } from '@/src/theme/colors';

type RegisterFormProps = {
  mode: AuthMode;
  fullName: string;
  teamName: string;
  registrationCode?: string;
  email: string;
  password: string;
  securePassword: boolean;
  onFullNameChange: (value: string) => void;
  onTeamNameChange: (value: string) => void;
  onRegistrationCodeChange?: (value: string) => void;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onTogglePassword: () => void;
  onSubmit: () => void;
  onSetMode: (mode: AuthMode) => void;
};

const ROLE_LABEL_KEYS: Partial<Record<AuthMode, string>> = {
  [AuthMode.REGISTER_CAPTAIN]: 'auth.roleCaptain',
  [AuthMode.REGISTER_MEMBER]: 'auth.roleInvited',
  [AuthMode.REGISTER_INVITED]: 'auth.roleInvited',
  [AuthMode.REGISTER_ORGANIZER]: 'auth.roleOrganizer',
};

export function RegisterForm({
  mode,
  fullName,
  teamName,
  registrationCode,
  onFullNameChange,
  onTeamNameChange,
  onRegistrationCodeChange,
  onSubmit,
  onSetMode,
  ...credentials
}: RegisterFormProps) {
  const { t } = useTranslation();
  const roleLabelKey = ROLE_LABEL_KEYS[mode];
  const isCaptain = mode === AuthMode.REGISTER_CAPTAIN;
  const isInvited = mode === AuthMode.REGISTER_MEMBER || mode === AuthMode.REGISTER_INVITED;

  return (
    <>
      <Text style={styles.title}>{t('auth.registerTitle')}</Text>
      <Text style={styles.role}>{roleLabelKey ? t(roleLabelKey) : null}</Text>
      <Text style={styles.subtitle}>{t('auth.appName')}</Text>

      <TextInput
        style={styles.input}
        placeholder={t('auth.fullName')}
        placeholderTextColor={colors.textSubtle}
        value={fullName}
        onChangeText={onFullNameChange}
      />

      {isCaptain && (
        <>
          <TextInput
            style={styles.input}
            placeholder={t('auth.registrationCode')}
            placeholderTextColor={colors.textSubtle}
            value={registrationCode ?? ''}
            onChangeText={onRegistrationCodeChange}
            autoCapitalize="characters"
          />
          <TextInput
            style={styles.input}
            placeholder={t('auth.teamName')}
            placeholderTextColor={colors.textSubtle}
            value={teamName}
            onChangeText={onTeamNameChange}
          />
        </>
      )}

      {isInvited && <Text style={styles.hint}>{t('auth.invitedRegistrationHint')}</Text>}

      <CredentialFields {...credentials} />

      <TouchableOpacity style={styles.solidButton} onPress={onSubmit}>
        <Text style={styles.solidButtonText}>{t('auth.register')}</Text>
      </TouchableOpacity>

      <View style={styles.toggleMode}>
        <TouchableOpacity onPress={() => onSetMode(AuthMode.LOGIN)}>
          <Text style={styles.toggleModeText}>{t('auth.backToLogin')}</Text>
        </TouchableOpacity>
      </View>
    </>
  );
}
