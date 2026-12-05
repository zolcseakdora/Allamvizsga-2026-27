import { useRouter } from 'expo-router';
import { setAppLanguage } from '@/src/i18n';
import { LanguageSelectionScreen } from '@/src/screens/language-selection-screen';

export default function LanguageRoute() {
  const router = useRouter();

  const handleSelectLanguage = async (nextLanguage: 'hu' | 'en') => {
    await setAppLanguage(nextLanguage);
    router.replace('/'); 
  };

  return <LanguageSelectionScreen onSelectLanguage={handleSelectLanguage} />;
}