
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { AuthMode } from '../types/auth';
import { EventSelector } from '@/src/components/event-selector';
import { colors } from '@/src/theme/colors';

type AuthScreenProps = {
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

export function AuthScreen({
  mode,
  fullName,
  teamName,
  registrationCode,
  email,
  password,
  securePassword,
  onFullNameChange,
  onTeamNameChange,
  onRegistrationCodeChange,
  onEmailChange,
  onPasswordChange,
  onTogglePassword,
  onSubmit,
  onSetMode,
}: AuthScreenProps) {
  const { t } = useTranslation();

  // A regisztrációs szerepkör neve
  const getRole = () => {
    switch (mode) {
      case AuthMode.REGISTER_CAPTAIN:
        return t('auth.roleCaptain');

      case AuthMode.REGISTER_MEMBER:
      case AuthMode.REGISTER_INVITED:
        return t('auth.roleInvited');

      case AuthMode.REGISTER_ORGANIZER:
        return t('auth.roleOrganizer');

      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.webWrapper}>
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
        >
          {/* MMDSZ logó */}
          <Image
            source={require('@/assets/images/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />

          {/* Bejelentkezés vagy regisztráció címe */}
          <Text style={styles.title}>
            {t(
              mode === AuthMode.LOGIN
                ? 'auth.loginTitle'
                : 'auth.registerTitle'
            )}
          </Text>

          {/* Regisztráció esetén a szerepkör */}
          {mode !== AuthMode.LOGIN && (
            <Text style={styles.role}>{getRole()}</Text>
          )}

          <Text style={styles.subtitle}>
            {t('auth.appName')}
          </Text>

          {/* Eseményválasztó: bejelentkezés előtt itt lehet Februtálisra váltani */}
          {mode === AuthMode.LOGIN && (
            <View style={styles.eventSelector}>
              <EventSelector />
            </View>
          )}

          {/* Regisztrációs mezők */}
          {mode !== AuthMode.LOGIN && (
            <>
              <TextInput
                style={styles.input}
                placeholder={t('auth.fullName')}
                placeholderTextColor={colors.textSubtle}
                value={fullName}
                onChangeText={onFullNameChange}
              />

              {/* Csapatkapitány regisztráció */}
              {mode === AuthMode.REGISTER_CAPTAIN && (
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

              {/* Meghívott csapattag regisztráció */}
              {(mode === AuthMode.REGISTER_MEMBER || mode === AuthMode.REGISTER_INVITED) && (
                <Text style={styles.hint}>{t('auth.invitedRegistrationHint')}</Text>
              )}
            </>
          )}

          {/* E-mail cím */}
          <TextInput
            style={styles.input}
            placeholder={t('common.email')}
            placeholderTextColor={colors.textSubtle}
            keyboardType="email-address"
            value={email}
            onChangeText={onEmailChange}
            autoCapitalize="none"
          />

          {/* Jelszó */}
          <View style={styles.passwordContainer}>
            <TextInput
              style={styles.passwordInput}
              placeholder={t('common.password')}
              placeholderTextColor={colors.textSubtle}
              secureTextEntry={securePassword}
              value={password}
              onChangeText={onPasswordChange}
            />

            <TouchableOpacity
              onPress={onTogglePassword}
              style={styles.eyeIconContainer}
            >
              <Text>👁️</Text>
            </TouchableOpacity>
          </View>

          {/* Bejelentkezés / regisztráció gomb */}
          <TouchableOpacity
            style={styles.solidButton}
            onPress={onSubmit}
          >
            <Text style={styles.solidButtonText}>
              {t(
                mode === AuthMode.LOGIN
                  ? 'auth.login'
                  : 'auth.register'
              )}
            </Text>
          </TouchableOpacity>

          {/* Nyelvfüggő navigáció */}
          <View style={styles.toggleMode}>

            {/* Vissza a bejelentkezéshez */}
            {mode !== AuthMode.LOGIN && (
              <TouchableOpacity
                onPress={() => onSetMode(AuthMode.LOGIN)}
              >
                <Text style={styles.toggleModeText}>
                  {t('auth.backToLogin')}
                </Text>
              </TouchableOpacity>
            )}

            {/* Regisztráció csapatkapitányként */}
            {mode === AuthMode.LOGIN && (
              <TouchableOpacity
                onPress={() =>
                  onSetMode(AuthMode.REGISTER_CAPTAIN)
                }
              >
                <Text style={styles.toggleModeText}>
                  {t('auth.registerAsCaptain')}
                </Text>
              </TouchableOpacity>
            )}
            {mode === AuthMode.LOGIN && (
              <TouchableOpacity
                onPress={() => onSetMode(AuthMode.REGISTER_INVITED)}
                style={{ marginTop: 18 }}
              >
                <Text style={styles.toggleModeText}>
                  {t('auth.registerWithInvitation')}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },

  webWrapper: {
    width: '100%',
    maxWidth: 450,
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },

  scrollContainer: {
    flexGrow: 1,
    paddingVertical: 20,
  },

  logo: {
    width: 100,
    height: 100,
    marginBottom: 16,
    alignSelf: 'center',
  },

  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 4,
    textAlign: 'center',
    letterSpacing: 1,
  },

  role: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
    marginBottom: 4,
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },

  subtitle: {
    fontSize: 13,
    color: colors.textMuted,
    marginBottom: 20,
    textAlign: 'center',
  },

  eventSelector: {
    alignSelf: 'center',
    marginBottom: 20,
  },

  hint: {
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 12,
    textAlign: 'center',
  },

  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    backgroundColor: colors.surface,
    color: colors.text,
  },

  disabledInput: {
    backgroundColor: colors.inputBackground,
    color: colors.textSubtle,
    borderColor: colors.borderStrong,
  },

  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    marginBottom: 12,
    backgroundColor: colors.surface,
  },

  passwordInput: {
    flex: 1,
    padding: 12,
    color: colors.text,
  },

  eyeIconContainer: {
    paddingHorizontal: 12,
  },

  solidButton: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },

  solidButtonText: {
    color: colors.text,
    fontWeight: 'bold',
    letterSpacing: 1,
    textAlign: 'center',
  },

  toggleMode: {
    marginTop: 25,
    alignItems: 'center',
  },

  toggleModeText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: 'bold',
  },
});
