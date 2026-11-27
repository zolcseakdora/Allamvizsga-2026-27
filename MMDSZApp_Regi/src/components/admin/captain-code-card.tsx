import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { adminCardStyles as styles } from '@/src/components/admin/admin-card-styles';
import { useCaptainCode } from '@/src/hooks/admin/use-captain-code';

export function CaptainCodeCard({ isHeadOrganizer }: { isHeadOrganizer: boolean }) {
  const { code, isActive, expiresAt, isLoading, generate, revoke, copy } = useCaptainCode(isHeadOrganizer);

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>🎓 Közös kapitányi regisztrációs kód</Text>
      <Text style={styles.cardText}>
        Egy kódot minden kapitány használhat a gyűlésen. A kód 30 napig érvényes, és csak a jelentkezést indítja el: a csapatot kizárólag a főszervező jóváhagyása után hozza létre a rendszer.
      </Text>
      <Text style={styles.cardText}>
        {isActive
          ? `Aktív közös kód (lejárat: ${expiresAt ? new Date(expiresAt).toLocaleString('hu-HU') : 'ismeretlen'})`
          : 'Nincs aktív közös kód.'}
      </Text>
      {code ? (
        <>
          <Text style={styles.profileLabel}>A kód csak most látható. Másold ki, és a gyűlésen vetítsd ki vagy oszd meg személyesen.</Text>
          <Text selectable style={localStyles.codeValue}>{code}</Text>
          <TouchableOpacity style={styles.outlineButton} onPress={() => void copy()}>
            <Text style={styles.outlineButtonText}>📋 Kód másolása</Text>
          </TouchableOpacity>
        </>
      ) : isActive ? (
        <Text style={styles.cardText}>A kód korábban már létrejött, biztonsági okból nem kérhető le újra. Ha elveszett, vond vissza, majd generálj újat.</Text>
      ) : null}
      <TouchableOpacity
        style={styles.outlineButton}
        onPress={() => void (isActive ? revoke() : generate())}
        disabled={isLoading}
      >
        <Text style={styles.outlineButtonText}>
          {isLoading
            ? 'Feldolgozás...'
            : isActive
              ? '🛑 Közös kód visszavonása'
              : '🔑 Új közös kapitányi kód generálása'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const localStyles = StyleSheet.create({
  codeValue: { color: '#FFF', fontSize: 17, fontWeight: 'bold', padding: 12, backgroundColor: '#121212', borderRadius: 8, marginBottom: 12 },
});
