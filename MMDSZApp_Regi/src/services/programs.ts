import { collection, doc, getDoc, getDocs, writeBatch } from 'firebase/firestore';

import { db } from '@/src/config/firebase';
import type { Program } from '@/src/types/program';
import { optionalString } from '@/src/utils/optional-value';

export type LegacyProgramInput = {
  id?: string;
  title: string;
  time: string;
  location: string;
  day: string;
  description?: string;
  image?: { image: string; thumb: string };
};

function toProgram(id: string, data: Record<string, unknown>): Program {
  return {
    id,
    title: optionalString(data.title),
    time: optionalString(data.time),
    helyszín: optionalString(data.helyszín),
    day: optionalString(data.day),
    image: optionalString(data.image),
    thumb: optionalString(data.thumb),
    description: optionalString(data.description),
  };
}

export async function getPrograms(): Promise<Program[]> {
  const snapshot = await getDocs(collection(db, 'programs'));
  return snapshot.docs.map((program) => toProgram(program.id, program.data()));
}

export async function getProgram(programId: string): Promise<Program | null> {
  const snapshot = await getDoc(doc(db, 'programs', programId));
  return snapshot.exists() ? toProgram(snapshot.id, snapshot.data()) : null;
}

export async function getProgramImage(programId: string): Promise<string | null> {
  const snapshot = await getDoc(doc(db, 'program_images', programId));
  const image = snapshot.exists() ? snapshot.data().image : undefined;
  return optionalString(image) ?? null;
}

export async function deleteProgram(programId: string) {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'programs', programId));
  batch.delete(doc(db, 'program_images', programId));
  await batch.commit();
}

export async function saveLegacyProgram(program: LegacyProgramInput, createdBy: string | undefined) {
  const programId = program.id ?? doc(collection(db, 'programs')).id;
  const batch = writeBatch(db);
  batch.set(doc(db, 'programs', programId), {
    title: program.title.trim(),
    time: program.time.trim(),
    helyszín: program.location.trim(),
    day: program.day,
    description: program.description?.trim() || '',
    ...(program.image ? { thumb: program.image.thumb } : {}),
    ...(!program.id ? { createdAt: new Date(), createdBy } : {}),
  }, { merge: true });
  if (program.image) {
    batch.set(doc(db, 'program_images', programId), { image: program.image.image });
  }
  await batch.commit();
  return programId;
}
