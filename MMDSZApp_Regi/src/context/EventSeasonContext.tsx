import { t } from 'i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';

import { EVENT_CONFIG, type EventConfig } from '@/src/constants/event-config';
import diaknapok2027 from '@/data/events/diaknapok-2027.json';
import februtalis2027 from '@/data/events/februtalis-2027.json';
import {
  getActiveEvent,
  getNextRomanianMidnight,
  getRomanianDateKey,
  type EventSeason,
} from '@/src/constants/event-schedule';
import { useAuth } from '@/src/context/AuthContext';
import { canAccessEventContent, canRole } from '@/src/constants/roles';
import { subscribeToEventEditions, toEventEdition } from '@/src/services/event-editions';
import type { EventEdition, EventTheme } from '@/src/types/event';
import { DEFAULT_EVENT_THEME } from '@/src/theme/colors';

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

function createPreviewEdition(eventType: EventSeason, todayKey: string): EventEdition {
  const { preview } = EVENT_CONFIG[eventType];
  const isDecember = todayKey.slice(5, 7) === '12';
  const year = Number(todayKey.slice(0, 4)) + (preview.nextEditionFromDecember && isDecember ? 1 : 0);
  return {
    id: `preview-${eventType}-${year}`,
    type: eventType,
    editionYear: year,
    title: preview.title,
    titleEn: preview.titleEn,
    displayTitle: preview.displayTitle,
    startDate: '',
    endDate: '',
    startsAt: undefined,
    endsAt: undefined,
    published: false,
    theme: DEFAULT_EVENT_THEME,
  };
}

export function EventSeasonProvider({ children }: PropsWithChildren) {
  const { profile, user } = useAuth();
  const [now, setNow] = useState(() => new Date());
  // Mentett választás híján az aktuális szezon eseménye az alapértelmezett
  // (dec. 1. – márc. 15. Februtális, egyébként Diáknapok).
  const [selectedEventType, setSelectedEventType] = useState<EventSeason>(() => getActiveEvent(new Date()));
  const hasUserSelectedEventRef = useRef(false);
  const [previewEvent, setPreviewEventState] = useState<EventSeason | null>(null);
  const [editions, setEditions] = useState<EventEdition[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const canReadEventData = canAccessEventContent(profile);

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
    if (!canRole(profile?.role, 'previewEvents')) {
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

  // Kijelentkezéskor az előző felhasználó eseményválasztása nem öröklődhet a következőre:
  // visszaállunk a szezon szerinti alapértékre, és töröljük a mentett választást.
  const previousUidRef = useRef<string | null>(null);
  useEffect(() => {
    const uid = user?.uid ?? null;
    if (previousUidRef.current && !uid) {
      hasUserSelectedEventRef.current = false;
      setSelectedEventType(getActiveEvent(new Date()));
      setPreviewEventState(null);
      void AsyncStorage.removeItem(SELECTED_EVENT_STORAGE_KEY).catch(() => {
        // A törlés hibája csak a következő indításkor számít.
      });
    }
    previousUidRef.current = uid;
  }, [user?.uid]);

  const setEventType = useCallback((event: EventSeason) => {
    hasUserSelectedEventRef.current = true;
    setSelectedEventType(event);
    void AsyncStorage.setItem(SELECTED_EVENT_STORAGE_KEY, event).catch(() => {
      // A mentés hibája nem akadályozza a váltást, csak a következő indításkor nem emlékszünk rá.
    });
  }, []);

  const actualEventType = getActiveEvent(now);
  const authorizedPreview = canRole(profile?.role, 'previewEvents') ? previewEvent : null;
  const eventType = authorizedPreview ?? selectedEventType;
  const selectedEdition = selectEdition(editions, eventType, now);
  const todayKey = getRomanianDateKey(now);
  const previewEdition = useMemo(
    () => (authorizedPreview ? createPreviewEdition(authorizedPreview, todayKey) : null),
    [authorizedPreview, todayKey],
  );
  const edition = canReadEventData ? previewEdition ?? selectedEdition : null;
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
