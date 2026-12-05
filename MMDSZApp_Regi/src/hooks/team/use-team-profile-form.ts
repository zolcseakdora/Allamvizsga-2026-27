import * as ImagePicker from 'expo-image-picker';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { EventSeason } from '@/src/constants/event-schedule';
import { useToast } from '@/src/context/ToastContext';
import { useTeams } from '@/src/hooks/use-teams';
import { processImage } from '@/src/services/images';

type TeamImageType = 'logo' | 'flag';

const IMAGE_MAX_SIDE: Record<TeamImageType, number> = { logo: 512, flag: 768 };

export function useTeamProfileForm(teamId: string, eventType: EventSeason, canRename: boolean) {
  const { t } = useTranslation();
  const { showToast, showError } = useToast();
  const { getTeam, saveTeam } = useTeams();
  const [displayName, setDisplayName] = useState(teamId);
  const [description, setDescription] = useState('');
  const [videoLink, setVideoLink] = useState('');
  const [logo, setLogo] = useState<string | null>(null);
  const [flag, setFlag] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState<TeamImageType | null>(null);

  const load = useCallback(async () => {
    if (!teamId) return;
    const team = await getTeam(teamId, eventType);
    setDisplayName(team?.name ?? teamId);
    setDescription(team?.description ?? '');
    setVideoLink(team?.videoLink ?? '');
    setLogo(team?.logo ?? null);
    setFlag(team?.flag ?? null);
  }, [eventType, getTeam, teamId]);

  const uploadImage = async (type: TeamImageType) => {
    if (!teamId) return;
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showToast(t('alerts.permissionRequired'), 'error');
      return;
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 1,
        base64: false,
      });
      const uri = result.canceled ? undefined : result.assets[0]?.uri;
      if (!uri) return;

      setUploadingImage(type);
      const { dataUrl } = await processImage(uri, {
        maxSide: IMAGE_MAX_SIDE[type],
        quality: 0.8,
        maxBytes: 700000,
      });
      await saveTeam(teamId, { [type]: dataUrl }, eventType);
      if (type === 'logo') setLogo(dataUrl);
      else setFlag(dataUrl);
    } catch (error) {
      showError(error);
    } finally {
      setUploadingImage(null);
    }
  };

  const save = async () => {
    if (!teamId) {
      showToast(t('alerts.teamNameRequired'), 'error');
      return;
    }

    try {
      await saveTeam(teamId, {
        description,
        videoLink,
        ...(displayName && canRename ? { name: displayName } : {}),
      }, eventType);
      showToast(t('alerts.teamSaved'), 'success');
    } catch (error) {
      showError(error);
    }
  };

  return {
    displayName,
    description,
    videoLink,
    logo,
    flag,
    uploadingImage,
    setDescription,
    setVideoLink,
    load,
    uploadImage,
    save,
  };
}
