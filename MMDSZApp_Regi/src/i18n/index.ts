import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en';
import hu from './locales/hu';

void i18n.use(initReactI18next).init({
  resources: {
    hu: { translation: hu },
    en: { translation: en },
  },
  lng: 'hu',
  fallbackLng: 'hu',
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
});

export type AppLanguage = 'hu' | 'en';
export const APP_LANGUAGE_STORAGE_KEY = 'appLanguage';

/** Nyelv váltása és megjegyzése; a kijelentkezés nem törli, így nem kell újra választani. */
export async function setAppLanguage(language: AppLanguage) {
  await i18n.changeLanguage(language);
  await AsyncStorage.setItem(APP_LANGUAGE_STORAGE_KEY, language);
}

export default i18n;
