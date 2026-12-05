import { httpsCallable } from 'firebase/functions';

import { functions } from '@/src/config/firebase';

export type CaptainCodeStatus = {
  active: boolean;
  expiresAt: string | null;
};

export async function getCaptainCodeStatus() {
  const getStatus = httpsCallable<void, CaptainCodeStatus>(functions, 'getCaptainRegistrationCodeStatus');
  const result = await getStatus();
  return result.data;
}

export async function createCaptainCode() {
  const createCode = httpsCallable<void, { code: string; expiresAt: string }>(
    functions,
    'createCaptainRegistrationCode',
  );
  const result = await createCode();
  return result.data;
}

export async function revokeCaptainCode() {
  const revokeCode = httpsCallable<void, { status: 'revoked' }>(functions, 'revokeCaptainRegistrationCode');
  await revokeCode();
}
