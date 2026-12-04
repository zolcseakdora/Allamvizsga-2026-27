import { t } from 'i18next';

const ERROR_CODE_KEYS: Record<string, string> = {
  'auth/email-already-in-use': 'errors.emailInUse',
  'auth/invalid-email': 'errors.invalidEmail',
  'auth/weak-password': 'errors.weakPassword',
  'auth/invalid-credential': 'errors.wrongCredentials',
  'auth/wrong-password': 'errors.wrongCredentials',
  'auth/user-not-found': 'errors.wrongCredentials',
  'auth/too-many-requests': 'errors.tooManyRequests',
  'auth/network-request-failed': 'errors.network',
  'permission-denied': 'errors.permissionDenied',
  'unavailable': 'errors.network',
  'not-found': 'errors.notFound',
  'storage/unauthorized': 'errors.permissionDenied',
  'storage/retry-limit-exceeded': 'errors.network',
  'functions/unavailable': 'errors.network',
  'functions/internal': 'errors.serverError',
};

const INTERNAL_ERROR_KEYS: Record<string, string> = {
  'permission-required': 'alerts.permissionRequired',
  'image-too-large': 'alerts.imageTooLarge',
};

function errorCode(error: unknown) {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' ? code : undefined;
}

export function errorMessage(error: unknown) {
  const code = errorCode(error);
  const translationKey = code ? ERROR_CODE_KEYS[code] : undefined;
  if (translationKey) return t(translationKey);
  const internalKey = error instanceof Error ? INTERNAL_ERROR_KEYS[error.message] : undefined;
  if (internalKey) return t(internalKey);
  if (code && !code.startsWith('functions/')) {
    console.error(error);
    return t('errors.unknown');
  }
  return error instanceof Error ? error.message : String(error);
}
