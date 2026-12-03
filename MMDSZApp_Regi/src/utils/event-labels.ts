import type { TFunction } from 'i18next';

import type { EventEdition } from '@/src/types/event';

type DateParts = { year: number; month: number; day: number };

function parseDate(value: string): DateParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

function toLocale(language: string) {
  return language.startsWith('hu') ? 'hu-HU' : 'en-US';
}

function monthName(parts: DateParts, locale: string) {
  return new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' })
    .format(new Date(Date.UTC(parts.year, parts.month - 1, 1)));
}

export function formatEventDateRange(startDate: string, endDate: string, language: string, t: TFunction) {
  const start = parseDate(startDate);
  const end = parseDate(endDate);
  if (!start || !end) return '';

  const locale = toLocale(language);
  if (start.year === end.year && start.month === end.month && start.day === end.day) {
    return t('home.dateSingle', { year: start.year, month: monthName(start, locale), day: start.day });
  }
  if (start.year === end.year && start.month === end.month) {
    return t('home.dateRange', {
      year: start.year,
      month: monthName(start, locale),
      startDay: start.day,
      endDay: end.day,
    });
  }
  return t('home.dateRangeCrossMonth', {
    year: end.year,
    startMonth: monthName(start, locale),
    startDay: start.day,
    endMonth: monthName(end, locale),
    endDay: end.day,
  });
}

export function eventDisplayTitle(edition: EventEdition, language: string) {
  if (language.startsWith('hu')) return edition.displayTitle ?? edition.title;
  return edition.displayTitleEn ?? edition.titleEn ?? edition.displayTitle ?? edition.title;
}
