import { useCallback, useEffect, useState } from 'react';
import { Platform, Share } from 'react-native';
import { useTranslation } from 'react-i18next';
import { httpsCallable } from 'firebase/functions';

import { functions } from '@/src/config/firebase';
import { useToast } from '@/src/context/ToastContext';

type CaptainCodeStatus = { active: boolean; expiresAt: string | null };

async function fetchCaptainCodeStatus() {
  const getStatus = httpsCallable<void, CaptainCodeStatus>(functions, 'getCaptainRegistrationCodeStatus');
  const result = await getStatus();
  return result.data;
}

export function useCaptainCode(isHeadOrganizer: boolean) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [code, setCode] = useState('');
  const [isActive, setIsActive] = useState(false);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const applyStatus = useCallback((status: CaptainCodeStatus) => {
    setIsActive(status.active);
    setExpiresAt(status.expiresAt);
    if (!status.active) setCode('');
  }, []);

  useEffect(() => {
    if (!isHeadOrganizer) return;
    fetchCaptainCodeStatus()
      .then((status) => applyStatus(status))
      .catch((error: unknown) => {
        console.error('Kapitányi kód állapotának lekérése sikertelen', error);
      });
  }, [applyStatus, isHeadOrganizer]);

  const generate = async () => {
    if (!isHeadOrganizer || isLoading || isActive) return;
    setIsLoading(true);
    try {
      const createCode = httpsCallable<void, { code: string; expiresAt: string }>(
        functions, 'createCaptainRegistrationCode',
      );
      const response = await createCode();
      setCode(response.data.code);
      setExpiresAt(response.data.expiresAt);
      setIsActive(true);
      showToast(t('captainCode.created'));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      showToast(t('captainCode.createFailed', { message }), 'error');
      await fetchCaptainCodeStatus().then(applyStatus).catch(() => undefined);
    } finally {
      setIsLoading(false);
    }
  };

  const revoke = async () => {
    if (!isHeadOrganizer || isLoading || !isActive) return;
    if (Platform.OS === 'web' && !window.confirm(t('captainCode.confirmRevoke'))) return;
    setIsLoading(true);
    try {
      const revokeCode = httpsCallable<void, { status: 'revoked' }>(
        functions, 'revokeCaptainRegistrationCode',
      );
      await revokeCode();
      setCode('');
      setIsActive(false);
      setExpiresAt(null);
      showToast(t('captainCode.revoked'));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      showToast(t('captainCode.revokeFailed', { message }), 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const copy = async () => {
    if (!code) return;
    try {
      if (Platform.OS === 'web') {
        if (!navigator.clipboard) {
          showToast(t('captainCode.copyManually'), 'error');
          return;
        }
        await navigator.clipboard.writeText(code);
        showToast(t('captainCode.copied'));
      } else {
        await Share.share({ message: code });
      }
    } catch {
      showToast(t('captainCode.copyFailed'), 'error');
    }
  };

  return { code, isActive, expiresAt, isLoading, generate, revoke, copy };
}
