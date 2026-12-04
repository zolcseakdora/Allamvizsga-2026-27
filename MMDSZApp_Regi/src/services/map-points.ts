import { collection, getDocs } from 'firebase/firestore';

import { db } from '@/src/config/firebase';
import { optionalNumber, optionalString } from '@/src/utils/optional-value';

export type MapPoint = {
  id: string;
  lat: number;
  lng: number;
  title?: string;
  description?: string;
};

export async function getMapPoints(): Promise<MapPoint[]> {
  const snapshot = await getDocs(collection(db, 'map_points'));
  return snapshot.docs.map((point) => {
    const data = point.data();
    return {
      id: point.id,
      lat: optionalNumber(data.lat) ?? 0,
      lng: optionalNumber(data.lng) ?? 0,
      title: optionalString(data.title),
      description: optionalString(data.description),
    };
  });
}
