import { addDoc, collection, deleteDoc, doc, getDocs, updateDoc } from 'firebase/firestore';

import { db } from '@/src/config/firebase';
import type { Sponsor } from '@/src/types/sponsor';

type SponsorInput = {
  name: string;
  logo: string;
};

function toSponsor(id: string, data: Record<string, unknown>): Sponsor | null {
  if (
    typeof data.name !== 'string'
    || !data.name.trim()
    || typeof data.logo !== 'string'
    || !data.logo
    || typeof data.team !== 'string'
    || !data.team.trim()
  ) return null;

  return {
    id,
    name: data.name,
    logo: data.logo,
    team: data.team,
  };
}

export async function getSponsors(): Promise<Sponsor[]> {
  const snapshot = await getDocs(collection(db, 'sponsors'));
  return snapshot.docs.flatMap((item) => {
    const sponsor = toSponsor(item.id, item.data());
    return sponsor ? [sponsor] : [];
  });
}

export async function createSponsor(team: string, sponsor: SponsorInput) {
  await addDoc(collection(db, 'sponsors'), { ...sponsor, team });
}

export async function updateSponsor(sponsorId: string, sponsor: SponsorInput) {
  await updateDoc(doc(db, 'sponsors', sponsorId), { ...sponsor });
}

export async function deleteSponsor(sponsorId: string) {
  await deleteDoc(doc(db, 'sponsors', sponsorId));
}
