import { t } from 'i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';

import { EVENT_CONFIG, type EventConfig } from '@/src/constants/event-config';
import diaknapok2027 from '@/data/events/diaknapok-2027.json';
import februtalis2027 from '@/data/events/februtalis-2027.json';
import {
  DEFAULT_EVENT_THEME,
  getActiveEvent,
  getNextRomanianMidnight,
  getRomanianDateKey,
  type EventSeason,
} from '@/src/constants/event-schedule';
import { useAuth } from '@/src/context/AuthContext';
import { UserRole } from '@/src/types/auth';
import { subscribeToEventEditions, toEventEdition } from '@/src/services/event-editions';
import type { EventEdition, EventTheme } from '@/src/types/event';

type EventSeasonContextValue = {
  season: EventSeason;
  eventType: EventSeason;
  eventConfig: EventConfig;
  setEventType: (event: EventSeason) => void;
  actualEventType: EventSeason;
  edition: EventEdition | null;
  theme: EventTheme;
  isLoading: boolean;
  error: Error | null;
  previewEvent: EventSeason | null;
  isPreview: boolean;
  setPreviewEvent: (event: EventSeason | null) => void;
};

const EventSeasonContext = createContext<EventSeasonContextValue | null>(null);

const SELECTED_EVENT_STORAGE_KEY = 'selectedEventType';

function isEventSeason(value: unknown): value is EventSeason {
  return value === 'diaknapok' || value === 'februtalis';
}

// Az utoljára választott esemény (bejelentkező oldalon vagy a fejlécben); induláskor ezzel folytatjuk.
async function loadSavedEventType(): Promise<EventSeason | null> {
  const saved = await AsyncStorage.getItem(SELECTED_EVENT_STORAGE_KEY);
  return isEventSeason(saved) ? saved : null;
}

const BUNDLED_EDITIONS = [
  toEventEdition(diaknapok2027.id, { ...diaknapok2027 }),
  toEventEdition(februtalis2027.id, { ...februtalis2027 }),
].filter((edition): edition is EventEdition => edition !== null);

function selectEdition(editions: EventEdition[], eventType: EventSeason, now: Date) {
  const dateKey = getRomanianDateKey(now);
  const liveEditions = new Map(editions.map((edition) => [edition.id, edition]));
  const combinedEditions = BUNDLED_EDITIONS.map((bundled) => {
    const live = liveEditions.get(bundled.id);
    if (!live) return bundled;
    liveEditions.delete(bundled.id);
    return {
      ...bundled,
      ...live,
      displayTitle: live.displayTitle ?? bundled.displayTitle,
      displayTitleEn: live.displayTitleEn ?? bundled.displayTitleEn,
    };
  });
  const matchingEditions = [...combinedEditions, ...liveEditions.values()]
    .filter((edition) => edition.type === eventType)
    .sort((left, right) => left.startDate.localeCompare(right.startDate));
  return matchingEditions.find((edition) => edition.endDate >= dateKey)
    ?? matchingEditions.at(-1)
    ?? null;
}

export function EventSeasonProvider({ children }: PropsWithChildren) {
  const { profile } = useAuth();
  const [now, setNow] = useState(() => new Date());
  const [selectedEventType, setSelectedEventType] = useState<EventSeason>('diaknapok');
  const hasUserSelectedEventRef = useRef(false);
  const [previewEvent, setPreviewEventState] = useState<EventSeason | null>(null);
  const [editions, setEditions] = useState<EventEdition[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const canReadEventData = Boolean(profile?.isVerified || profile?.role === UserRole.FOSZERVEZO);

  useEffect(() => {
    let updateTimer: ReturnType<typeof setTimeout>;
    const scheduleMidnightUpdate = () => {
      const current = new Date();
      const nextMidnight = getNextRomanianMidnight(current).getTime();
      updateTimer = setTimeout(() => {
        setNow(new Date());
        scheduleMidnightUpdate();
      }, Math.max(0, nextMidnight - current.getTime() + 50));
    };
    scheduleMidnightUpdate();
    return () => clearTimeout(updateTimer);
  }, []);

  useEffect(() => {
    if (!canReadEventData) return undefined;
    return subscribeToEventEditions(
      (nextEditions) => {
        setEditions(nextEditions);
        setError(null);
        setHasLoaded(true);
      },
      (cause) => {
        setError(cause);
        setHasLoaded(true);
      },
    );
  }, [canReadEventData]);

  const setPreviewEvent = useCallback((event: EventSeason | null) => {
    if (profile?.role !== UserRole.FOSZERVEZO) {
      throw new Error(t('errors.headOrganizerOnlyPreview'));
    }
    setPreviewEventState(event);
  }, [profile?.role]);

  useEffect(() => {
    let isCancelled = false;
    loadSavedEventType()
      .then((savedEventType) => {
        // Ha a felhasználó a betöltés alatt már választott, az ő választása az érvényes.
        if (isCancelled || hasUserSelectedEventRef.current || !savedEventType) return;
        setSelectedEventType(savedEventType);
      })
      .catch(() => {
        // Olvashatatlan mentés esetén marad az alapértelmezett esemény.
      });
    return () => {
      isCancelled = true;
    };
  }, []);

  const setEventType = useCallback((event: EventSeason) => {
    hasUserSelectedEventRef.current = true;
    setSelectedEventType(event);
    void AsyncStorage.setItem(SELECTED_EVENT_STORAGE_KEY, event).catch(() => {
      // A mentés hibája nem akadályozza a váltást, csak a következő indításkor nem emlékszünk rá.
    });
  }, []);

  const actualEventType = getActiveEvent(now);
  const authorizedPreview = profile?.role === UserRole.FOSZERVEZO ? previewEvent : null;
  const eventType = authorizedPreview ?? selectedEventType;
  const selectedEdition = selectEdition(editions, eventType, now);
  const previewYear = Number(getRomanianDateKey(now).slice(0, 4))
    + (authorizedPreview === 'februtalis' && getRomanianDateKey(now).slice(5, 7) === '12' ? 1 : 0);
  const previewEdition: EventEdition | null = useMemo(
    () => authorizedPreview
      ? {
        id: `preview-${authorizedPreview}-${previewYear}`,
        type: authorizedPreview,
        editionYear: previewYear,
        title: authorizedPreview === 'februtalis' ? 'Februtális' : 'Diáknapok',
        titleEn: authorizedPreview === 'februtalis' ? 'Februtális' : 'Student Days',
        displayTitle: authorizedPreview === 'februtalis' ? 'FEBRUTÁLIS' : '28. MAROSVÁSÁRHELYI DIÁKNAPOK',
        startDate: '',
        endDate: '',
        startsAt: undefined,
        endsAt: undefined,
        published: false,
        theme: DEFAULT_EVENT_THEME,
      }
      : null,
    [authorizedPreview, previewYear],
  );
  const edition = canReadEventData
    ? authorizedPreview ? previewEdition : selectedEdition
    : null;
  const theme = edition?.theme ?? DEFAULT_EVENT_THEME;

  const value = useMemo(() => ({
    season: eventType,
    eventType,
    eventConfig: EVENT_CONFIG[eventType],
    setEventType,
    actualEventType,
    edition,
    theme,
    isLoading: canReadEventData && !hasLoaded,
    error: canReadEventData ? error : null,
    previewEvent: authorizedPreview,
    isPreview: authorizedPreview !== null,
    setPreviewEvent,
  }), [actualEventType, authorizedPreview, canReadEventData, edition, error, eventType, hasLoaded, setEventType, setPreviewEvent, theme]);

  return <EventSeasonContext.Provider value={value}>{children}</EventSeasonContext.Provider>;
}

export function useEventSeason() {
  const context = useContext(EventSeasonContext);

  if (!context) {
    throw new Error('useEventSeason must be used within an EventSeasonProvider.');
  }

  return context;
}
