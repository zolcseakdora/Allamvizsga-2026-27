import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { authStyles as styles } from '@/src/components/auth/auth-styles';
import { colors } from '@/src/theme/colors';

type CredentialFieldsProps = {
  email: string;
  password: string;
  securePassword: boolean;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onTogglePassword: () => void;
};

export function CredentialFields({
  email,
  password,
  securePassword,
  onEmailChange,
  onPasswordChange,
  onTogglePassword,
}: CredentialFieldsProps) {
  const { t } = useTranslation();

  return (
    <>
      <TextInput
        style={styles.input}
        placeholder={t('common.email')}
        placeholderTextColor={colors.textSubtle}
        keyboardType="email-address"
        value={email}
        onChangeText={onEmailChange}
        autoCapitalize="none"
      />
      <View style={styles.passwordContainer}>
        <TextInput
          style={styles.passwordInput}
          placeholder={t('common.password')}
          placeholderTextColor={colors.textSubtle}
          secureTextEntry={securePassword}
          value={password}
          onChangeText={onPasswordChange}
        />
        <TouchableOpacity onPress={onTogglePassword} style={styles.eyeIconContainer}>
          <Text>👁️</Text>
        </TouchableOpacity>
      </View>
    </>
  );
}
