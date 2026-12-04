import { t } from 'i18next';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  updateDoc,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

import { db, functions } from '@/src/config/firebase';
import type { EventSeason } from '@/src/constants/event-schedule';
import { listFebrutalisRegistrations, type FebrutalisRegistration } from '@/src/services/event-admin';
import type { PendingUser, RegisteredUser } from '@/src/types/admin-user';
import { UserRole } from '@/src/types/auth';
import { isRegistrationReviewPending } from '@/src/utils/registration-review';
import { normalizeTeamName } from '@/src/utils/team-name';

const PENDING_STATUSES = new Set([
  'pending_captain_approval',
  'pending_verification',
  'pending_admin_approval',
  'pending_admin_activation',
]);

function toUserRole(value: unknown): UserRole | undefined {
  return Object.values(UserRole).find((role) => role === value);
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' ? value as Record<string, unknown> : undefined;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

async function callReview(
  functionName: 'reviewCaptainRegistration' | 'reviewPendingMembership',
  uid: string,
  approved: boolean,
) {
  const review = httpsCallable<{ uid: string; approved: boolean }, { status: string }>(functions, functionName);
  await review({ uid, approved });
}

function toFebrutalisRegisteredUser(
  uid: string,
  data: DocumentData,
  registration: FebrutalisRegistration,
): RegisteredUser | null {
  const role = toUserRole(data.role);
  const membership = asRecord(asRecord(data.eventMemberships)?.februtalis);
  if (
    role === UserRole.SZERVEZO
    || role === UserRole.ZSURI
    || role === UserRole.FOSZERVEZO
    || membership?.role === UserRole.SZERVEZO
    || membership?.role === UserRole.ZSURI
  ) {
    return null;
  }

  const verifications = asRecord(data.eventVerifications);
  const februtalisVerification = asRecord(verifications?.februtalis);
  const diaknapokVerification = asRecord(verifications?.diaknapok);
  const legacyImage = typeof data.igazolas === 'string'
    ? data.igazolas
    : typeof diaknapokVerification?.imageUrl === 'string'
      ? diaknapokVerification.imageUrl
      : undefined;

  return {
    id: uid,
    name: typeof data.name === 'string' ? data.name : undefined,
    role,
    igazolas: typeof februtalisVerification?.imageUrl === 'string'
      ? februtalisVerification.imageUrl
      : data.isVerified === true ? legacyImage : undefined,
    teamName: typeof registration.teamName === 'string' ? registration.teamName : undefined,
    teamKey: typeof registration.teamKey === 'string' ? registration.teamKey : undefined,
    isVerified: data.isVerified === true,
    isFebrutalisCaptain: membership?.role === UserRole.CSAPATKAPITANY,
  };
}

async function getFebrutalisRegisteredUsers(): Promise<RegisteredUser[]> {
  let registrations: FebrutalisRegistration[];
  try {
    registrations = await listFebrutalisRegistrations();
  } catch (error) {
    throw new Error(t('errors.februtalisRegistrationsFailed', { message: errorMessage(error) }));
  }

  const users = await Promise.all(registrations.map(async (registration) => {
    const uid = registration.uid;
    if (typeof uid !== 'string') return null;
    let userSnapshot;
    try {
      userSnapshot = await getDoc(doc(db, 'users', uid));
    } catch (error) {
      throw new Error(t('errors.usersProfileLookupFailed', { message: errorMessage(error) }));
    }
    if (!userSnapshot.exists()) return null;
    return toFebrutalisRegisteredUser(uid, userSnapshot.data(), registration);
  }));
  return users.filter((item): item is RegisteredUser => item !== null);
}

export async function getRegisteredUsers(eventType: EventSeason): Promise<RegisteredUser[]> {
  if (eventType === 'februtalis') return getFebrutalisRegisteredUsers();

  let snapshot;
  try {
    snapshot = await getDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc')));
  } catch (error) {
    throw new Error(t('errors.usersQueryFailed', { message: errorMessage(error) }));
  }
  return snapshot.docs.map((item) => {
    const data = item.data();
    // Az új feltöltések az eventVerifications.diaknapok.imageUrl mezőbe kerülnek;
    // a felső szintű igazolas csak a régi profiloknál van kitöltve.
    const diaknapokImageUrl = asRecord(asRecord(data.eventVerifications)?.diaknapok)?.imageUrl;
    const igazolas = [diaknapokImageUrl, data.igazolas]
      .find((value): value is string => typeof value === 'string' && value.trim() !== '');
    return {
      id: item.id,
      ...data,
      igazolas,
      role: toUserRole(data.role),
      pendingRole: toUserRole(data.pendingRole),
    } as RegisteredUser;
  });
}

function toPendingUser(id: string, data: DocumentData, eventType: EventSeason): PendingUser | null {
  const accountStatus = typeof data.accountStatus === 'string' ? data.accountStatus : undefined;
  const membershipStatus = typeof data.membershipStatus === 'string' ? data.membershipStatus : undefined;
  const verification = asRecord(asRecord(data.eventVerifications)?.[eventType]);
  const eventImageUrl = typeof verification?.imageUrl === 'string' && verification.imageUrl.trim()
    ? verification.imageUrl
    : undefined;
  const isRegistrationPending = eventType === 'diaknapok' && (
    (accountStatus !== undefined && PENDING_STATUSES.has(accountStatus))
    || (membershipStatus !== undefined && PENDING_STATUSES.has(membershipStatus))
  );
  const legacyImageUrl = typeof data.igazolas === 'string' && data.igazolas.trim()
    ? data.igazolas
    : undefined;
  const isLegacy = !eventImageUrl
    && !isRegistrationPending
    && eventType === 'diaknapok'
    && !accountStatus
    && !membershipStatus
    && data.isVerified !== true
    && legacyImageUrl !== undefined;
  if (!eventImageUrl && !isRegistrationPending && !isLegacy) return null;

  if (isRegistrationPending) {
    const requestedRole = toUserRole(data.pendingRole) ?? toUserRole(data.role);
    if (requestedRole === UserRole.SZERVEZO || requestedRole === UserRole.ZSURI) return null;
  }

  const imageUrl = eventImageUrl ?? legacyImageUrl;
  if (!imageUrl) return null;

  const isCaptainApplication = accountStatus === 'pending_captain_approval'
    || membershipStatus === 'pending_captain_approval';
  return {
    id,
    name: typeof data.name === 'string' ? data.name : undefined,
    role: isCaptainApplication
      ? UserRole.CSAPATKAPITANY
      : toUserRole(data.pendingRole) ?? toUserRole(data.role),
    email: typeof data.email === 'string' ? data.email : undefined,
    team: isCaptainApplication && typeof data.requestedTeamName === 'string'
      ? data.requestedTeamName
      : typeof data.team === 'string' ? data.team : undefined,
    isVerified: isRegistrationPending
      ? false
      : eventImageUrl
        ? verification?.status === 'approved'
        : data.isVerified === true,
    accountStatus,
    igazolas: imageUrl,
    eventType,
    isLegacy,
  };
}

export async function getPendingUsers(eventType: EventSeason): Promise<PendingUser[]> {
  const snapshot = await getDocs(collection(db, 'users'));
  return snapshot.docs.flatMap((item) => {
    const pendingUser = toPendingUser(item.id, item.data(), eventType);
    return pendingUser ? [pendingUser] : [];
  });
}

export async function approveUser(userId: string, eventType: EventSeason, isLegacy: boolean) {
  const userRef = doc(db, 'users', userId);
  const userSnapshot = await getDoc(userRef);
  if (!userSnapshot.exists()) throw new Error(t('errors.userProfileGone'));
  const data = userSnapshot.data();
  const status = typeof data.accountStatus === 'string' ? data.accountStatus : data.membershipStatus;

  if (eventType === 'diaknapok' && status === 'pending_captain_approval') {
    await callReview('reviewCaptainRegistration', userId, true);
  } else if (eventType === 'diaknapok' && PENDING_STATUSES.has(status)) {
    await callReview('reviewPendingMembership', userId, true);
  } else {
    const updates: Record<string, unknown> = { isVerified: true };
    if (!isLegacy) updates[`eventVerifications.${eventType}.status`] = 'approved';
    await updateDoc(userRef, updates);
  }
}

export async function reviewRegistration(userId: string, approved: boolean) {
  const userSnapshot = await getDoc(doc(db, 'users', userId));
  if (!userSnapshot.exists()) throw new Error(t('errors.profileNotFound'));
  const data = userSnapshot.data();
  if (!isRegistrationReviewPending(data)) throw new Error(t('errors.notPendingReview'));
  const status = data.accountStatus === 'pending_captain_approval'
    || data.membershipStatus === 'pending_captain_approval'
    ? 'pending_captain_approval'
    : data.accountStatus ?? data.membershipStatus;

  if (status === 'pending_captain_approval') {
    await callReview('reviewCaptainRegistration', userId, approved);
  } else if (PENDING_STATUSES.has(status)) {
    await callReview('reviewPendingMembership', userId, approved);
  } else {
    throw new Error(t('errors.notReviewable'));
  }
}

export async function normalizeUserTeamNames() {
  const usersSnapshot = await getDocs(collection(db, 'users'));
  const updates = usersSnapshot.docs.flatMap((item) => {
    const value: unknown = item.data().team;
    if (typeof value !== 'string') return [];
    const team = normalizeTeamName(value);
    return team !== value ? [{ id: item.id, team }] : [];
  });

  for (let start = 0; start < updates.length; start += 450) {
    const batch = writeBatch(db);
    updates.slice(start, start + 450).forEach(({ id, team }) => {
      batch.update(doc(db, 'users', id), { team });
    });
    await batch.commit();
  }
  return updates.length;
}
