// A programok időpontja a Firestore-ban és az űrlapon szigorú ÓÓ:PP alakú (pl. 09:00).
// A régi programlistából átmásolt elemeknél viszont szabad szöveg áll (pl. „9:00”,
// „21:30-00:00”, „00:00 - 02:00”), ezért ezeket itt hozzuk egységes alakra.

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const LOOSE_TIME = /(\d{1,2})[:.](\d{2})/g;

export function isValidProgramTime(value: string): boolean {
  return TIME_PATTERN.test(value);
}

/** „9:00” → „09:00”; érvénytelen vagy üres szövegnél undefined. */
export function normalizeProgramTime(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const match = /^\s*(\d{1,2})[:.](\d{2})\s*$/.exec(value);
  if (!match) return undefined;
  const normalized = `${match[1].padStart(2, '0')}:${match[2]}`;
  return isValidProgramTime(normalized) ? normalized : undefined;
}

/**
 * Egy szabad szöveges időpontból kiveszi a kezdést és (ha van) a végét.
 * „21:30-00:00” → { start: '21:30', end: '00:00' }; „9:00” → { start: '09:00' }.
 */
export function splitProgramTime(value: string | undefined): { start?: string; end?: string } {
  if (!value) return {};
  const times = [...value.matchAll(LOOSE_TIME)]
    .map((match) => normalizeProgramTime(`${match[1]}:${match[2]}`))
    .filter((time): time is string => Boolean(time));
  return { start: times[0], end: times[1] };
}

/** A listában megjelenő időpont: „21:30-00:00”, ha van befejezés, különben a kezdés. */
export function formatProgramTime(startsAt: string | undefined, endsAt: string | undefined): string | undefined {
  if (!startsAt) return endsAt;
  return endsAt ? `${startsAt}-${endsAt}` : startsAt;
}
