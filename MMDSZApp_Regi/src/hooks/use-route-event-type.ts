import { useEffect, useRef } from 'react';

import { getActiveEvent, type EventSeason } from '@/src/constants/event-schedule';
import { useEventSeason } from '@/src/context/EventSeasonContext';

function asEventSeason(value: unknown): EventSeason | null {
  return value === 'diaknapok' || value === 'februtalis' ? value : null;
}

// Régi (eventType nélküli) linkeknél a nap dátumából következtetünk a szezonszabállyal
// (dec. 1. – márc. 15.: FebruTális, egyébként Diáknapok).
function eventFromDayId(dayId: unknown): EventSeason | null {
  if (typeof dayId !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dayId)) return null;
  return getActiveEvent(new Date(`${dayId}T12:00:00Z`));
}

/**
 * A program részletei/szerkesztése linkben utazó esemény (`eventType`). Ha eltér a kiválasztott
 * eseménytől (pl. újratöltéskor a korábban mentett választás áll vissza), egyszer átvált rá,
 * hogy a programot a saját kiadásában keressük. Visszaadja, hogy a váltás még folyamatban van-e.
 */
export function useRouteEventType(param: unknown, dayId?: unknown) {
  const { eventType, setEventType } = useEventSeason();
  const requested = asEventSeason(param) ?? eventFromDayId(dayId);
  const appliedRef = useRef<EventSeason | null>(null);

  useEffect(() => {
    if (!requested || appliedRef.current === requested) return;
    appliedRef.current = requested;
    if (requested !== eventType) setEventType(requested);
  }, [eventType, requested, setEventType]);

  // Ha a felhasználó később kézzel másik eseményre vált, nem kényszerítjük vissza (appliedRef),
  // de a link programja ilyenkor sem töltődik be, mert az a másik eseményhez tartozik.
  return requested !== null && requested !== eventType;
}
