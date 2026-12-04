import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { adminCardStyles as styles } from '@/src/components/admin/admin-card-styles';
import { useCaptainCode } from '@/src/hooks/admin/use-captain-code';

export function CaptainCodeCard({ isHeadOrganizer }: { isHeadOrganizer: boolean }) {
  const { t, i18n } = useTranslation();
  const { code, isActive, expiresAt, isLoading, generate, revoke, copy } = useCaptainCode(isHeadOrganizer);
  const dateLocale = i18n.language === 'hu' ? 'hu-HU' : 'en-US';

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>🎓 {t('captainCode.title')}</Text>
      <Text style={styles.cardText}>{t('captainCode.description')}</Text>
      <Text style={styles.cardText}>
        {isActive
          ? t('captainCode.active', {
            expiresAt: expiresAt ? new Date(expiresAt).toLocaleString(dateLocale) : t('captainCode.unknownExpiry'),
          })
          : t('captainCode.inactive')}
      </Text>
      {code ? (
        <>
          <Text style={styles.profileLabel}>{t('captainCode.showOnce')}</Text>
          <Text selectable style={localStyles.codeValue}>{code}</Text>
          <TouchableOpacity style={styles.outlineButton} onPress={() => void copy()}>
            <Text style={styles.outlineButtonText}>📋 {t('captainCode.copy')}</Text>
          </TouchableOpacity>
        </>
      ) : isActive ? (
        <Text style={styles.cardText}>{t('captainCode.alreadyCreated')}</Text>
      ) : null}
      <TouchableOpacity
        style={styles.outlineButton}
        onPress={() => void (isActive ? revoke() : generate())}
        disabled={isLoading}
      >
        <Text style={styles.outlineButtonText}>
          {isLoading
            ? t('common.processing')
            : isActive
              ? `🛑 ${t('captainCode.revoke')}`
              : `🔑 ${t('captainCode.generate')}`}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const localStyles = StyleSheet.create({
  codeValue: { color: '#FFF', fontSize: 17, fontWeight: 'bold', padding: 12, backgroundColor: '#121212', borderRadius: 8, marginBottom: 12 },
});
