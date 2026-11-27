import { useCallback, useEffect, useState } from 'react';
import { Platform, Share } from 'react-native';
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
      showToast('A közös kapitányi kód létrejött. Másold ki most: később már nem jeleníthető meg.');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      showToast(`Nem sikerült létrehozni a kódot: ${message}`, 'error');
      await fetchCaptainCodeStatus().then(applyStatus).catch(() => undefined);
    } finally {
      setIsLoading(false);
    }
  };

  const revoke = async () => {
    if (!isHeadOrganizer || isLoading || !isActive) return;
    if (Platform.OS === 'web' && !window.confirm('Biztosan visszavonod a közös kapitányi kódot?')) return;
    setIsLoading(true);
    try {
      const revokeCode = httpsCallable<void, { status: 'revoked' }>(
        functions, 'revokeCaptainRegistrationCode',
      );
      await revokeCode();
      setCode('');
      setIsActive(false);
      setExpiresAt(null);
      showToast('A közös kapitányi kód visszavonva.');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      showToast(`Nem sikerült visszavonni a kódot: ${message}`, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const copy = async () => {
    if (!code) return;
    try {
      if (Platform.OS === 'web') {
        if (!navigator.clipboard) {
          showToast('A kódot jelöld ki és másold ki kézzel.', 'error');
          return;
        }
        await navigator.clipboard.writeText(code);
        showToast('A közös kapitányi kód a vágólapra került.');
      } else {
        await Share.share({ message: code });
      }
    } catch {
      showToast('A kód másolása sikertelen. Jelöld ki és másold ki kézzel.', 'error');
    }
  };

  return { code, isActive, expiresAt, isLoading, generate, revoke, copy };
}
