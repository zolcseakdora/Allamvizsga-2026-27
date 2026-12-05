import { useEffect, useState } from 'react';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, useSegments, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import i18n, { APP_LANGUAGE_STORAGE_KEY } from '@/src/i18n';
import AsyncStorage from '@react-native-async-storage/async-storage'; 
import { useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useColorScheme } from '@/src/hooks/use-color-scheme';
import { AuthProvider, useAuth } from '@/src/context/AuthContext';
import { EventSeasonProvider, useEventSeason } from '@/src/context/EventSeasonContext';
import { GalleryNavigationProvider } from '@/src/context/GalleryNavigationContext';
import { ToastProvider } from '@/src/context/ToastContext';
import { NotificationsProvider } from '@/src/hooks/use-notifications';
import { canAccessEventContent, getEventRole } from '@/src/constants/roles';
import { AppNavigationHeader } from '@/src/components/navigation/app-header';
import { AppNavigation } from '@/src/components/navigation/app-navigation';
import { colors } from '@/src/theme/colors';
import { installWebStyleOverrides } from '@/src/utils/web-styles';

installWebStyleOverrides();

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const { isLoggedIn, profile, isLoading, isRegistering } = useAuth(); 
  const { eventType } = useEventSeason();
  const segments = useSegments();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const hasApprovedAccess = Boolean(
    isLoggedIn
    && profile
    && profile.accountStatus !== 'disabled'
    && (
      profile.accountStatus
        ? profile.accountStatus === 'active'
        : canAccessEventContent(profile)
    ),
  );
  const navigationRole = getEventRole(profile, eventType);
  
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const initLang = async () => {
      try {
        const savedLang = await AsyncStorage.getItem(APP_LANGUAGE_STORAGE_KEY);
        if (savedLang) {
          await i18n.changeLanguage(savedLang);
        }
      } catch (e) {
        console.error("Language check failed", e);
      } finally {
        setIsReady(true);
      }
    };
    initLang();
  }, []);

  useEffect(() => {
    if (!isReady || isLoading || isRegistering) return; 

    const checkRouteAndRedirect = async () => {
      const savedLang = await AsyncStorage.getItem(APP_LANGUAGE_STORAGE_KEY);
      const hasLang = !!savedLang;
      
      const currentGroup = segments[0]; 
      const inAuthGroup = currentGroup === 'auth' || currentGroup === 'language' || currentGroup === 'verification';
      
      if (!hasLang) {
        if (currentGroup !== 'language') router.replace('/language');
      } else if (!isLoggedIn) {
        if (currentGroup !== 'auth' && currentGroup !== 'invites') router.replace('/auth');
      } else if (!hasApprovedAccess) {
        if (currentGroup !== 'verification') router.replace('/verification');
      } else if (inAuthGroup) {
        router.replace('/');
      }
    };

    checkRouteAndRedirect();
  }, [isLoggedIn, profile, hasApprovedAccess, isReady, isLoading, isRegistering, router, segments]);

  if (!isReady || isLoading) return null; 

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <View style={styles.app}>
        {hasApprovedAccess && navigationRole && <AppNavigationHeader role={navigationRole} />}
        <View style={[styles.contentRow, hasApprovedAccess && isDesktop && styles.desktopRow]}>
          {hasApprovedAccess && isDesktop && navigationRole && (
            <AppNavigation role={navigationRole} sidebar />
          )}
          <View style={styles.stack}>
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="index" />
              <Stack.Screen name="language" />
              <Stack.Screen name="auth" />
              <Stack.Screen name="verification" />
              <Stack.Screen name="notifications" />
              <Stack.Screen name="more" />
              <Stack.Screen
                name="admin"
                options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
              />
            </Stack>
          </View>
        </View>
        {hasApprovedAccess && !isDesktop && navigationRole && <AppNavigation role={navigationRole} />}
      </View>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

const styles = {
  app: { flex: 1, backgroundColor: colors.background },
  contentRow: { flex: 1, minHeight: 0 },
  desktopRow: { flexDirection: 'row' as const },
  stack: { flex: 1, minWidth: 0 },
};

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <EventSeasonProvider>
          <ToastProvider>
            <NotificationsProvider>
              <GalleryNavigationProvider>
                <RootLayoutNav />
              </GalleryNavigationProvider>
            </NotificationsProvider>
          </ToastProvider>
        </EventSeasonProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
