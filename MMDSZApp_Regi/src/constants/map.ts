import { colors } from '@/src/theme/colors';

export const MAP_CONFIG = {
  center: { lat: 46.5435, lng: 24.5772 },
  zoom: 15,
  maxZoom: 19,
  tileUrl: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  leafletVersion: '1.9.4',
  background: colors.background,
} as const;
