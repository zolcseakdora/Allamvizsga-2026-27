import { t } from 'i18next';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  setDoc,
} from 'firebase/firestore';

import { db } from '@/src/config/firebase';
import type {
  EventDay,
  EventEdition,
  EventProgramItem,
  EventProgramStatus,
  EventProgramType,
} from '@/src/types/event';
import { optionalString } from '@/src/utils/optional-value';

export type EventDayInput = {
  id?: string;
  date: string;
  weekday: string;
  order: number;
  isProgramDayOnly?: boolean;
};

export type EventProgramInput = {
  id?: string;
  dayId: string;
  title: string;
  startsAt: string;
  endsAt?: string;
  location: string;
  description: string;
  type?: EventProgramType;
  status: EventProgramStatus;
  isHeadline: boolean;
  image?: { image: string; thumb: string };
  /** Szerkesztésnél a nap, amelyben a program jelenleg van (napváltáskor innen költözik át). */
  previousDayId?: string;
};

const VALID_PROGRAM_TYPES: EventProgramType[] = [
  'pub_crawl',
  'game_block_a',
  'game_block_b',
  'kart',
  'gokart',
  'case',
  'party',
  'other',
];
const VALID_PROGRAM_STATUSES: EventProgramStatus[] = ['scheduled', 'postponed', 'cancelled'];

function toEventDay(id: string, data: Record<string, unknown>): EventDay {
  if (
    typeof data.date !== 'string'
    || typeof data.weekday !== 'string'
    || typeof data.order !== 'number'
  ) {
    throw new Error(t('errors.invalidEventDay', { id }));
  }

  return { id, date: data.date, weekday: data.weekday, order: data.order };
}

function toProgramItem(id: string, dayId: string, data: Record<string, unknown>): EventProgramItem {
  if (typeof data.title !== 'string' || typeof data.startsAt !== 'string') {
    throw new Error(t('errors.invalidProgramItem', { id }));
  }

  const type = VALID_PROGRAM_TYPES.find((candidate) => candidate === data.type);
  const status = VALID_PROGRAM_STATUSES.find((candidate) => candidate === data.status);
  if (data.type !== undefined && !type) {
    throw new Error(t('errors.unsupportedProgramType', { id }));
  }
  if (data.status !== undefined && !status) {
    throw new Error(t('errors.unsupportedProgramStatus', { id }));
  }

  return {
    id,
    dayId,
    title: data.title,
    startsAt: data.startsAt,
    ...(type ? { type } : {}),
    status: status ?? 'scheduled',
    ...(typeof data.endsAt === 'string' ? { endsAt: data.endsAt } : {}),
    ...(typeof data.isHeadline === 'boolean' ? { isHeadline: data.isHeadline } : {}),
    ...(data.eventType === 'diaknapok' || data.eventType === 'februtalis'
      ? { eventType: data.eventType }
      : {}),
    ...(typeof data.editionYear === 'number' ? { editionYear: data.editionYear } : {}),
    ...(typeof data.location === 'string' ? { location: data.location } : {}),
    ...(typeof data.description === 'string' ? { description: data.description } : {}),
    ...(typeof data.performer === 'string' ? { performer: data.performer } : {}),
    ...(typeof data.imageUrl === 'string' ? { imageUrl: data.imageUrl } : {}),
    ...(typeof data.thumbnailUrl === 'string' ? { thumbnailUrl: data.thumbnailUrl } : {}),
    ...(typeof data.legacyImageId === 'string' ? { legacyImageId: data.legacyImageId } : {}),
  };
}

function daysCollection(editionId: string) {
  return collection(db, 'events', editionId, 'days');
}

function programItemsCollection(editionId: string, dayId: string) {
  return collection(db, 'events', editionId, 'days', dayId, 'programItems');
}

export async function getEventDays(editionId: string): Promise<EventDay[]> {
  const snapshot = await getDocs(daysCollection(editionId));
  return snapshot.docs
    .map((item) => toEventDay(item.id, item.data()))
    .sort((left, right) => left.order - right.order);
}

export async function getDayProgramItems(editionId: string, dayId: string): Promise<EventProgramItem[]> {
  const snapshot = await getDocs(programItemsCollection(editionId, dayId));
  return snapshot.docs.map((item) => toProgramItem(item.id, dayId, item.data()));
}

export async function getEventDay(editionId: string, dayId: string): Promise<EventDay | null> {
  const snapshot = await getDoc(doc(daysCollection(editionId), dayId));
  return snapshot.exists() ? toEventDay(snapshot.id, snapshot.data()) : null;
}

/** A kiadás Firestore-dokumentuma a beépített adatokból (a firestore.rules validEdition szerint). */
function editionDocument(edition: EventEdition, startDate: string, endDate: string) {
  return {
    type: edition.type,
    editionYear: edition.editionYear,
    title: edition.title,
    startDate,
    endDate,
    published: edition.published,
    theme: edition.theme,
    ...(edition.titleEn ? { titleEn: edition.titleEn } : {}),
    ...(edition.displayTitle ? { displayTitle: edition.displayTitle } : {}),
    ...(edition.logoUrl ? { logoUrl: edition.logoUrl } : {}),
  };
}

export async function saveEventDay(edition: EventEdition, day: EventDayInput) {
  const editionRef = doc(db, 'events', edition.id);
  // A nap azonosítója a dátum (ahogy az import-event-edition szkript is írja),
  // így ugyanarra a dátumra nem jöhet létre második nap-dokumentum.
  const dayRef = doc(daysCollection(edition.id), day.id ?? day.date);
  await runTransaction(db, async (transaction) => {
    const currentEdition = await transaction.get(editionRef);
    if (!currentEdition.exists()) {
      // A beépített (JSON) kiadásnak még nincs Firestore-dokumentuma (pl. friss adatbázis,
      // import nélkül): az első mentéskor létrehozzuk a beépített adatokból. A szabály ezt csak
      // a főszervezőnek engedi; másnak a tranzakció jogosultsági hibával áll le.
      const nextStart = day.date < edition.startDate && !day.isProgramDayOnly ? day.date : edition.startDate;
      const nextEnd = day.date > edition.endDate && !day.isProgramDayOnly ? day.date : edition.endDate;
      transaction.set(editionRef, editionDocument(edition, nextStart, nextEnd));
    } else {
      const currentData = currentEdition.data();
      const currentStart = optionalString(currentData.startDate) ?? edition.startDate;
      const currentEnd = optionalString(currentData.endDate) ?? edition.endDate;
      const nextStart = day.date < currentStart ? day.date : currentStart;
      const nextEnd = day.date > currentEnd ? day.date : currentEnd;
      if (!day.isProgramDayOnly && (nextStart !== currentStart || nextEnd !== currentEnd)) {
        transaction.update(editionRef, { startDate: nextStart, endDate: nextEnd });
      }
    }
    transaction.set(dayRef, {
      date: day.date,
      weekday: day.weekday.trim(),
      order: day.order,
      eventType: edition.type,
      editionYear: edition.editionYear,
      ...(day.isProgramDayOnly ? { programDayOnly: true } : {}),
    }, { merge: true });
  });
  return dayRef.id;
}

export async function getProgramItem(
  editionId: string,
  dayId: string,
  programId: string,
): Promise<EventProgramItem | null> {
  const snapshot = await getDoc(doc(programItemsCollection(editionId, dayId), programId));
  return snapshot.exists() ? toProgramItem(snapshot.id, dayId, snapshot.data()) : null;
}

export async function getProgramItemImage(
  editionId: string,
  dayId: string,
  programId: string,
): Promise<string | null> {
  const snapshot = await getDoc(doc(programItemsCollection(editionId, dayId), programId));
  const programData = snapshot.data();
  const directImage = programData?.imageUrl;
  if (typeof directImage === 'string') return directImage;
  const legacyImageId = typeof programData?.legacyImageId === 'string'
    ? programData.legacyImageId
    : undefined;
  if (!legacyImageId) return null;
  const legacySnapshot = await getDoc(doc(db, 'program_images', legacyImageId));
  const image = legacySnapshot.data()?.image;
  return optionalString(image) ?? null;
}

export async function saveProgramItem(edition: EventEdition, program: EventProgramInput) {
  const programCollection = programItemsCollection(edition.id, program.dayId);
  const programRef = program.id ? doc(programCollection, program.id) : doc(programCollection);
  const fields = programItemFields(edition, program);

  // Szerkesztéskor más napra tett program: egy tranzakcióban átköltözik (a régi nap alól
  // törlődik), és megtartja a régi dokumentum minden mezőjét (pl. a képet), különben a
  // program mindkét napon megjelenne.
  if (program.id && program.previousDayId && program.previousDayId !== program.dayId) {
    const previousRef = doc(programItemsCollection(edition.id, program.previousDayId), program.id);
    await runTransaction(db, async (transaction) => {
      const previous = await transaction.get(previousRef);
      const previousData: Record<string, unknown> = previous.exists() ? { ...previous.data() } : {};
      // Ha a régi dokumentum tárolta a nap azonosítóját, az új helyen az új napé legyen.
      if ('dayId' in previousData) previousData.dayId = program.dayId;
      transaction.set(programRef, { ...previousData, ...fields });
      if (previous.exists()) transaction.delete(previousRef);
    });
    return programRef.id;
  }

  await setDoc(programRef, fields, { merge: true });
  return programRef.id;
}

function programItemFields(edition: EventEdition, program: EventProgramInput) {
  return {
    title: program.title.trim(),
    startsAt: program.startsAt.trim(),
    ...(program.endsAt ? { endsAt: program.endsAt.trim() } : {}),
    location: program.location.trim(),
    description: program.description.trim(),
    ...(program.type ? { type: program.type } : {}),
    status: program.status,
    isHeadline: program.isHeadline,
    ...(program.image ? {
      imageUrl: program.image.image,
      thumbnailUrl: program.image.thumb,
    } : {}),
    eventType: edition.type,
    editionYear: edition.editionYear,
  };
}

export async function deleteProgramItem(editionId: string, dayId: string, programId: string) {
  await deleteDoc(doc(programItemsCollection(editionId, dayId), programId));
}
