import { useCallback, useEffect, useState } from 'react';
import { Platform, Share } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useToast } from '@/src/context/ToastContext';
import {
  createCaptainCode,
  getCaptainCodeStatus,
  revokeCaptainCode,
  type CaptainCodeStatus,
} from '@/src/services/captain-code';
import { errorMessage } from '@/src/utils/error-message';
import { confirmAction } from '@/src/utils/confirm';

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
    getCaptainCodeStatus()
      .then((status) => applyStatus(status))
      .catch((error: unknown) => {
        console.error('Kapitányi kód állapotának lekérése sikertelen', error);
      });
  }, [applyStatus, isHeadOrganizer]);

  const generate = async () => {
    if (!isHeadOrganizer || isLoading || isActive) return;
    setIsLoading(true);
    try {
      const created = await createCaptainCode();
      setCode(created.code);
      setExpiresAt(created.expiresAt);
      setIsActive(true);
      showToast(t('captainCode.created'));
    } catch (error) {
      const message = errorMessage(error);
      showToast(t('captainCode.createFailed', { message }), 'error');
      await getCaptainCodeStatus().then(applyStatus).catch(() => undefined);
    } finally {
      setIsLoading(false);
    }
  };

  const performRevoke = async () => {
    setIsLoading(true);
    try {
      await revokeCaptainCode();
      setCode('');
      setIsActive(false);
      setExpiresAt(null);
      showToast(t('captainCode.revoked'));
    } catch (error) {
      const message = errorMessage(error);
      showToast(t('captainCode.revokeFailed', { message }), 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const revoke = () => {
    if (!isHeadOrganizer || isLoading || !isActive) return;
    confirmAction({
      title: t('captainCode.revoke'),
      message: t('captainCode.confirmRevoke'),
      confirmLabel: t('captainCode.revoke'),
      cancelLabel: t('common.cancel'),
      onConfirm: () => void performRevoke(),
    });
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
