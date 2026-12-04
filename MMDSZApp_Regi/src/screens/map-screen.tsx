import { Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { MapPoint } from '@/src/hooks/use-map-points';
import { buildMapHtml } from '@/src/utils/map-html';

type MapScreenProps = {
  points: MapPoint[];
  onBack: () => void;
  onRefresh: () => void;
};

export function MapScreen({ points, onBack, onRefresh }: MapScreenProps) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const mapHtml = useMemo(() => buildMapHtml(points), [points]);

  return (
    <SafeAreaView edges={['left', 'right']} style={styles.container}>
      <View style={styles.webWrapper}>
        <View style={styles.headerRow}>
          {width < 900 && <TouchableOpacity onPress={onBack}><Text style={styles.backText}>← {t('common.back')}</Text></TouchableOpacity>}
          <TouchableOpacity onPress={onRefresh}><Text style={styles.refreshText}>🔄 {t('common.refresh')}</Text></TouchableOpacity>
        </View>
        <Text style={styles.title}>🗺️ {t('map.title')}</Text>
        <View style={styles.mapCard}>
          {Platform.OS === 'web' ? (
            <iframe width="100%" height="380" style={styles.mapFrame} srcDoc={mapHtml} />
          ) : (
            <ScrollView style={styles.pointList}>
              {points.map((point) => (
                <View key={point.id} style={styles.pointCard}>
                  <Text style={styles.pointTitle}>📍 {point.title}</Text>
                  <Text style={styles.pointDescription}>{point.description}</Text>
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212', justifyContent: 'center', alignItems: 'center' },
  webWrapper: { width: '100%', maxWidth: 1200, flex: 1, padding: 24, alignSelf: 'flex-start' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  backText: { color: '#EC2127', fontSize: 16, fontWeight: 'bold' },
  refreshText: { color: '#27AE60', fontSize: 15, fontWeight: 'bold' },
  title: { fontSize: 20, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 6, textAlign: 'center', letterSpacing: 1, marginTop: 10 },
  mapCard: { backgroundColor: '#1E1E1E', borderWidth: 1, borderColor: '#333', borderRadius: 12, overflow: 'hidden' },
  mapFrame: { borderWidth: 0, borderRadius: 10 },
  pointList: { padding: 15, maxHeight: 380 },
  pointCard: { marginBottom: 12, padding: 10, backgroundColor: '#1E1E1E', borderRadius: 8 },
  pointTitle: { fontWeight: 'bold', color: '#EC2127' },
  pointDescription: { fontSize: 13, color: '#ccc' },
});