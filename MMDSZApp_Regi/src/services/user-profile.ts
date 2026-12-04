import { doc, getDoc, onSnapshot, updateDoc } from 'firebase/firestore';

import { db } from '@/src/config/firebase';
import {
  type AccountStatus,
  type MembershipStatus,
  type UserProfile,
  UserRole,
} from '@/src/types/auth';

const ACCOUNT_STATUSES: AccountStatus[] = [
  'pending_captain_approval',
  'pending_email_verification',
  'pending_verification',
  'pending_admin_approval',
  'pending_admin_activation',
  'active',
  'rejected',
  'disabled',
];

const MEMBERSHIP_STATUSES: MembershipStatus[] = [
  'pending_captain_approval',
  'pending_email_verification',
  'pending_verification',
  'pending_admin_approval',
  'pending_admin_activation',
  'active',
  'rejected',
];

function toUserRole(value: unknown): UserRole | undefined {
  return Object.values(UserRole).find((role) => role === value);
}

function toAccountStatus(value: unknown): AccountStatus | undefined {
  return ACCOUNT_STATUSES.find((status) => status === value);
}

function toMembershipStatus(value: unknown): MembershipStatus | undefined {
  return MEMBERSHIP_STATUSES.find((status) => status === value);
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' ? value as Record<string, unknown> : undefined;
}

function toEventMemberships(value: unknown): UserProfile['eventMemberships'] {
  const memberships: UserProfile['eventMemberships'] = {};
  for (const eventType of ['februtalis', 'diaknapok'] as const) {
    const membership = asRecord(asRecord(value)?.[eventType]);
    const role = toUserRole(membership?.role);
    if (!membership || !role) continue;
    if (membership.teamId !== undefined && typeof membership.teamId !== 'string') continue;
    memberships[eventType] = {
      ...(typeof membership.teamId === 'string' ? { teamId: membership.teamId } : {}),
      role,
    };
  }
  return memberships;
}

function toEventVerifications(value: unknown): UserProfile['eventVerifications'] {
  const verifications: UserProfile['eventVerifications'] = {};
  for (const eventType of ['februtalis', 'diaknapok'] as const) {
    const verification = asRecord(asRecord(value)?.[eventType]);
    if (!verification || typeof verification.imageUrl !== 'string') continue;
    if (verification.status !== 'pending' && verification.status !== 'approved') continue;
    verifications[eventType] = {
      imageUrl: verification.imageUrl,
      status: verification.status,
      ...(verification.uploadedAt ? { uploadedAt: verification.uploadedAt } : {}),
    };
  }
  return verifications;
}

function toUserProfile(data: Record<string, unknown>, fallbackEmail: string | null): UserProfile {
  return {
    name: typeof data.name === 'string' ? data.name : '',
    email: typeof data.email === 'string' ? data.email : fallbackEmail ?? '',
    team: typeof data.team === 'string' ? data.team : '',
    role: toUserRole(data.role) ?? UserRole.CSAPATTAG,
    igazolas: typeof data.igazolas === 'string' ? data.igazolas : undefined,
    isVerified: data.isVerified === true,
    profileImage: typeof data.profileImage === 'string' ? data.profileImage : null,
    accountStatus: toAccountStatus(data.accountStatus),
    membershipStatus: toMembershipStatus(data.membershipStatus),
    pendingRole: toUserRole(data.pendingRole),
    requestedTeamName: typeof data.requestedTeamName === 'string' ? data.requestedTeamName : undefined,
    eventMemberships: toEventMemberships(data.eventMemberships),
    eventVerifications: toEventVerifications(data.eventVerifications),
  };
}

export function subscribeToUserProfile(
  uid: string,
  fallbackEmail: string | null,
  onChange: (profile: UserProfile | null) => void,
) {
  return onSnapshot(doc(db, 'users', uid), (snapshot) => {
    onChange(snapshot.exists() ? toUserProfile(snapshot.data(), fallbackEmail) : null);
  });
}

export async function getUserRole(uid: string): Promise<UserRole | null | undefined> {
  const snapshot = await getDoc(doc(db, 'users', uid));
  if (!snapshot.exists()) return null;
  return toUserRole(snapshot.data().role);
}

export async function updateUserName(uid: string, name: string) {
  await updateDoc(doc(db, 'users', uid), { name });
}

export async function updateUserProfileImage(uid: string, profileImage: string) {
  await updateDoc(doc(db, 'users', uid), { profileImage });
}
