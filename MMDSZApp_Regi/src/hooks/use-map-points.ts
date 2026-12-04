import { useCallback, useState } from 'react';

import { getMapPoints, type MapPoint } from '@/src/services/map-points';

export type { MapPoint };

export function useMapPoints() {
  const [points, setPoints] = useState<MapPoint[]>([]);

  const refresh = useCallback(async () => {
    setPoints(await getMapPoints());
  }, []);

  return { points, refresh };
}
