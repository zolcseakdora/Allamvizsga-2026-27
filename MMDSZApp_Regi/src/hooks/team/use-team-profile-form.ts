import * as ImagePicker from 'expo-image-picker';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { EventSeason } from '@/src/constants/event-schedule';
import { useTeams } from '@/src/hooks/use-teams';
import { processImage } from '@/src/services/images';
import { errorMessage } from '@/src/utils/error-message';

type TeamImageType = 'logo' | 'flag';

const IMAGE_MAX_SIDE: Record<TeamImageType, number> = { logo: 512, flag: 768 };

export function useTeamProfileForm(teamId: string, eventType: EventSeason, canRename: boolean) {
  const { t } = useTranslation();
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
      Alert.alert(t('alerts.permissionRequired'));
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
      if (error instanceof Error && error.message === 'image-too-large') {
        Alert.alert(t('alerts.imageTooLarge'));
        return;
      }
      Alert.alert(t('alerts.generic', { message: errorMessage(error) }));
    } finally {
      setUploadingImage(null);
    }
  };

  const save = async () => {
    if (!teamId) {
      Alert.alert(t('alerts.teamNameRequired'));
      return;
    }

    try {
      await saveTeam(teamId, {
        description,
        videoLink,
        ...(displayName && canRename ? { name: displayName } : {}),
      }, eventType);
      Alert.alert(t('alerts.teamSaved'));
    } catch (error) {
      Alert.alert(t('alerts.generic', { message: errorMessage(error) }));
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
