export const EVENT_DAYS = ['Szerda', 'Csütörtök', 'Péntek', 'Szombat'];

export const WEEKDAYS = ['Hétfő', 'Kedd', 'Szerda', 'Csütörtök', 'Péntek', 'Szombat', 'Vasárnap'];

export const WEEKDAY_LABEL_KEYS = {
  Hétfő: 'days.monday',
  Kedd: 'days.tuesday',
  Szerda: 'days.wednesday',
  Csütörtök: 'days.thursday',
  Péntek: 'days.friday',
  Szombat: 'days.saturday',
  Vasárnap: 'days.sunday',
} as const;

/** A magyar napnév (pl. „Péntek”) fordítási kulcsa; ismeretlen napnévnél magát a nevet adja vissza. */
export function weekdayLabelKey(weekday: string) {
  return WEEKDAY_LABEL_KEYS[weekday as keyof typeof WEEKDAY_LABEL_KEYS] ?? weekday;
}

export const FEBRUTALIS_PREVIEW_DAYS = [
  { id: '2027-02-26', date: '2027-02-26', weekday: 'Péntek', order: 0 },
  { id: '2027-02-27', date: '2027-02-27', weekday: 'Szombat', order: 1 },
] as const;
