import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Platform } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useToast } from '@/src/context/ToastContext';
import { useSponsors } from '@/src/hooks/use-sponsors';
import { processImage } from '@/src/services/images';
import type { Sponsor } from '@/src/types/sponsor';
import { confirmDestructive } from '@/src/utils/confirm';
import { errorMessage } from '@/src/utils/error-message';

export function useSponsorForm(teamId: string) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { sponsors, refreshSponsors, addSponsor, updateSponsor, deleteSponsor } = useSponsors();
  const [name, setName] = useState('');
  const [logo, setLogo] = useState<string>();
  const [editingSponsorId, setEditingSponsorId] = useState<string>();
  const [isBusy, setIsBusy] = useState(false);

  const showError = (error: unknown) => {
    showToast(t('alerts.generic', { message: errorMessage(error) }), 'error');
  };

  const clear = () => {
    setName('');
    setLogo(undefined);
    setEditingSponsorId(undefined);
  };

  const pickLogo = async () => {
    try {
      if (Platform.OS !== 'web') {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          showToast(t('alerts.permissionRequired'), 'error');
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 1,
        base64: false,
      });
      const uri = result.canceled ? undefined : result.assets[0]?.uri;
      if (!uri) return;

      setIsBusy(true);
      const { dataUrl } = await processImage(uri, { maxSide: 256, quality: 0.7, maxBytes: 200000 });
      setLogo(dataUrl);
    } catch (error) {
      if (error instanceof Error && error.message === 'image-too-large') {
        showToast(t('alerts.imageTooLarge'), 'error');
        return;
      }
      showError(error);
    } finally {
      setIsBusy(false);
    }
  };

  const save = async () => {
    if (!name.trim() || !logo) {
      showToast(t('teamManagement.sponsorFieldsRequired'), 'error');
      return;
    }

    setIsBusy(true);
    try {
      if (editingSponsorId) {
        await updateSponsor(editingSponsorId, { name, logo });
        showToast(t('teamManagement.sponsorUpdated'), 'success');
      } else {
        await addSponsor({ name, logo });
        showToast(t('teamManagement.sponsorAdded'), 'success');
      }
      clear();
    } catch (error) {
      showError(error);
    } finally {
      setIsBusy(false);
    }
  };

  const edit = (sponsor: Sponsor) => {
    setEditingSponsorId(sponsor.id);
    setName(sponsor.name);
    setLogo(sponsor.logo);
  };

  const remove = async (sponsor: Sponsor) => {
    setIsBusy(true);
    try {
      await deleteSponsor(sponsor.id);
      if (editingSponsorId === sponsor.id) clear();
      showToast(t('teamManagement.sponsorDeleted'), 'success');
    } catch (error) {
      showError(error);
    } finally {
      setIsBusy(false);
    }
  };

  const confirmRemove = (sponsor: Sponsor) => {
    confirmDestructive({
      title: t('teamManagement.deleteSponsor'),
      message: t('teamManagement.confirmDeleteSponsor', { name: sponsor.name }),
      confirmLabel: t('teamManagement.deleteSponsor'),
      cancelLabel: t('common.cancel'),
      onConfirm: () => void remove(sponsor),
    });
  };

  return {
    sponsors: sponsors.filter((sponsor) => sponsor.team === teamId),
    name,
    logo,
    isEditing: Boolean(editingSponsorId),
    isBusy,
    setName,
    refresh: refreshSponsors,
    pickLogo,
    save,
    edit,
    clear,
    confirmRemove,
  };
}
