import { Image, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { authStyles as styles } from '@/src/components/auth/auth-styles';
import { LoginForm } from '@/src/components/auth/login-form';
import { RegisterForm } from '@/src/components/auth/register-form';
import { AuthMode } from '@/src/types/auth';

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
  onForgotPassword?: () => void;
  onSetMode: (mode: AuthMode) => void;
};

export function AuthScreen(props: AuthScreenProps) {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.webWrapper}>
        <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
          <Image
            source={require('@/assets/images/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          {props.mode === AuthMode.LOGIN ? <LoginForm {...props} /> : <RegisterForm {...props} />}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
