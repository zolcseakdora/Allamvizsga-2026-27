import { t } from 'i18next';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { httpsCallable } from 'firebase/functions';

import { auth, functions } from '@/src/config/firebase';
import type { AuthUser } from '@/src/types/auth';

export type AccountRegistration = {
  name: string;
  email: string;
  password: string;
  teamName: string;
  registrationCode: string;
  invited: boolean;
};

const REJECTED_REGISTRATION_CODES = [
  'functions/invalid-argument',
  'functions/not-found',
  'functions/failed-precondition',
  'functions/permission-denied',
  'functions/already-exists',
];

function toAuthUser(user: User): AuthUser {
  return {
    uid: user.uid,
    email: user.email,
    emailVerified: user.emailVerified,
    displayName: user.displayName,
  };
}

export function subscribeToAuthUser(onChange: (user: AuthUser | null) => void) {
  return onAuthStateChanged(auth, (user) => {
    onChange(user ? toAuthUser(user) : null);
  });
}

export async function signIn(email: string, password: string) {
  await signInWithEmailAndPassword(auth, email, password);
}

export async function signOutUser() {
  await signOut(auth);
}

export async function sendPasswordReset(email: string) {
  await sendPasswordResetEmail(auth, email);
}

export async function resendVerificationEmail() {
  const user = auth.currentUser;
  if (!user?.email) {
    throw new Error(t('errors.noEmailAddress'));
  }
  await sendEmailVerification(user);
}

export async function reloadCurrentUser(): Promise<AuthUser | null> {
  const user = auth.currentUser;
  if (!user) return null;
  await user.reload();
  await user.getIdToken(true);
  return toAuthUser(user);
}

async function submitRegistrationRequest(registration: AccountRegistration) {
  if (registration.registrationCode) {
    const requestCaptainRegistration = httpsCallable<
      { code: string; name: string; teamName: string },
      { status: string }
    >(functions, 'requestCaptainRegistration');
    await requestCaptainRegistration({
      code: registration.registrationCode,
      name: registration.name,
      teamName: registration.teamName,
    });
  } else if (registration.invited) {
    const prepareInvitedRegistration = httpsCallable<{ name: string }, { status: string }>(
      functions,
      'prepareInvitedRegistration',
    );
    await prepareInvitedRegistration({ name: registration.name });
  }
}

export async function registerAccount(registration: AccountRegistration) {
  const { user: createdUser } = await createUserWithEmailAndPassword(
    auth,
    registration.email,
    registration.password,
  );

  try {
    await submitRegistrationRequest(registration);
  } catch (error: unknown) {
    const errorCode = (error as { code?: string } | null)?.code;
    if (errorCode && REJECTED_REGISTRATION_CODES.includes(errorCode)) {
      try {
        await deleteUser(createdUser);
      } catch (cleanupError) {
        console.error('A regisztrációs fiók törlése sikertelen:', cleanupError);
        throw new Error(t('errors.registrationCleanupFailed'));
      }
      throw error;
    }

    console.error('A regisztráció állapota bizonytalan:', error);
    throw new Error(t('errors.registrationUncertain'));
  }

  try {
    await updateProfile(createdUser, { displayName: registration.name });
  } catch (profileError) {
    console.warn('A megjelenített név frissítése sikertelen:', profileError);
  }

  try {
    await sendEmailVerification(createdUser);
  } catch (verificationError) {
    console.error('E-mail-megerősítés küldési hiba:', verificationError);
    throw new Error(t('errors.verificationEmailFailed'));
  }
}
