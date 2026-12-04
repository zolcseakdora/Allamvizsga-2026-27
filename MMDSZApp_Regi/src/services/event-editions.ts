import { t } from 'i18next';
import { collection, onSnapshot, Timestamp } from 'firebase/firestore';

import { db } from '@/src/config/firebase';
import { DEFAULT_EVENT_THEME, getRomanianMidnight } from '@/src/constants/event-schedule';
import type { EventEdition } from '@/src/types/event';

export function toEventEdition(id: string, value: Record<string, unknown>): EventEdition | null {
  if (value.published !== true) return null;
  const { type, editionYear, title, titleEn, startDate, endDate, theme, logoUrl } = value;
  if (
    (type !== 'februtalis' && type !== 'diaknapok')
    || typeof editionYear !== 'number'
    || !Number.isInteger(editionYear)
    || typeof title !== 'string'
    || typeof startDate !== 'string'
    || typeof endDate !== 'string'
  ) {
    throw new Error(t('errors.invalidEventEdition', { id }));
  }

  if (getRomanianMidnight(endDate) < getRomanianMidnight(startDate)) {
    throw new Error(t('errors.eventEndsBeforeStart', { id }));
  }

  const eventTheme: Record<string, unknown> = typeof theme === 'object' && theme !== null
    ? theme as Record<string, unknown>
    : {};
  const startsAt = value.startsAt instanceof Timestamp ? value.startsAt.toDate() : undefined;
  const endsAt = value.endsAt instanceof Timestamp ? value.endsAt.toDate() : undefined;
  if (startsAt && endsAt && endsAt <= startsAt) {
    throw new Error(t('errors.eventEndsBeforeStart', { id }));
  }

  return {
    id,
    type,
    editionYear,
    title,
    startDate,
    endDate,
    ...(startsAt ? { startsAt } : {}),
    ...(endsAt ? { endsAt } : {}),
    published: true,
    theme: {
      primary: typeof eventTheme.primary === 'string' ? eventTheme.primary : DEFAULT_EVENT_THEME.primary,
      background: typeof eventTheme.background === 'string' ? eventTheme.background : DEFAULT_EVENT_THEME.background,
      surface: typeof eventTheme.surface === 'string' ? eventTheme.surface : DEFAULT_EVENT_THEME.surface,
      border: typeof eventTheme.border === 'string' ? eventTheme.border : DEFAULT_EVENT_THEME.border,
      activeSurface: typeof eventTheme.activeSurface === 'string'
        ? eventTheme.activeSurface
        : DEFAULT_EVENT_THEME.activeSurface,
    },
    ...(typeof titleEn === 'string' ? { titleEn } : {}),
    ...(typeof value.displayTitle === 'string' ? { displayTitle: value.displayTitle } : {}),
    ...(typeof value.displayTitleEn === 'string' ? { displayTitleEn: value.displayTitleEn } : {}),
    ...(typeof logoUrl === 'string' ? { logoUrl } : {}),
  };
}

export function subscribeToEventEditions(
  onChange: (editions: EventEdition[]) => void,
  onError: (error: Error) => void,
) {
  return onSnapshot(
    collection(db, 'events'),
    (snapshot) => {
      try {
        const editions = snapshot.docs
          .map((item) => toEventEdition(item.id, item.data()))
          .filter((edition): edition is EventEdition => edition !== null);
        onChange(editions);
      } catch (cause) {
        onError(cause instanceof Error ? cause : new Error(String(cause)));
      }
    },
    onError,
  );
}
