import * as ImagePicker from 'expo-image-picker';
import { doc, updateDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';

import { ProfileScreen } from '@/src/screens/profile-screen';
import { auth, db } from '@/src/config/firebase';
import { useAuth } from '@/src/context/AuthContext';
import { useEventSeason } from '@/src/context/EventSeasonContext';
import { useToast } from '@/src/context/ToastContext';
import { useEventRole } from '@/src/hooks/use-event-role';
import { useTeams } from '@/src/hooks/use-teams';
import { UserRole } from '@/src/types/auth';
import { goBackOrHome } from '@/src/utils/navigation';
import { processImage } from '@/src/services/images';

const MAX_NAME_LENGTH = 120;

export default function ProfileRoute() {
  const router = useRouter();
  const { t } = useTranslation();
  const { user, profile } = useAuth();
  const { eventType } = useEventSeason();
  const eventRole = useEventRole();
  const { showToast } = useToast();
  const { getTeam } = useTeams();
  const [isUploading, setIsUploading] = useState(false);
  
  const februtalisTeamId = profile?.eventMemberships?.februtalis?.teamId;
  const [loadedFebrutalisTeam, setLoadedFebrutalisTeam] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    if (eventType !== 'februtalis' || !februtalisTeamId) return undefined;
    let isCancelled = false;
    getTeam(februtalisTeamId, 'februtalis')
      .then((team) => {
        if (!isCancelled) setLoadedFebrutalisTeam({ id: februtalisTeamId, name: team?.name ?? '' });
      })
      .catch(() => {
        if (!isCancelled) setLoadedFebrutalisTeam({ id: februtalisTeamId, name: '' });
      });
    return () => {
      isCancelled = true;
    };
  }, [eventType, februtalisTeamId, getTeam]);

  const februtalisTeamName = loadedFebrutalisTeam?.id === februtalisTeamId
    ? loadedFebrutalisTeam?.name || t('profile.unknownTeam')
    : '…';
  const teamLabel = eventType === 'februtalis'
    ? februtalisTeamId ? februtalisTeamName : t('profile.noFebrutalisTeam')
    : profile?.team ?? '';
  const eventVerification = profile?.eventVerifications?.[eventType];
  const hasIgazolas = Boolean(eventVerification?.imageUrl
    || (eventType === 'diaknapok' && !eventVerification && profile?.igazolas));

  const handleSaveName = async (name: string) => {
    if (!auth.currentUser) return false;
    const trimmedName = name.trim().replace(/\s+/g, ' ');
    if (!trimmedName) {
      showToast(t('alerts.nameRequired'), 'error');
      return false;
    }
    if (trimmedName.length > MAX_NAME_LENGTH) {
      showToast(t('alerts.nameTooLong', { max: MAX_NAME_LENGTH }), 'error');
      return false;
    }
    try {
      await updateDoc(doc(db, 'users', auth.currentUser.uid), { name: trimmedName });
      showToast(t('alerts.nameUpdated'), 'success');
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      showToast(t('alerts.generic', { message }), 'error');
      return false;
    }
  };

  const handleUploadProfileImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showToast(t('alerts.permissionRequired'), 'error');
      return;
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 1,
        base64: false,
      });

      const uri = result.canceled ? undefined : result.assets[0]?.uri;
      const uid = auth.currentUser?.uid;
      if (!uri || !uid) return;

      setIsUploading(true);
      try {
        const { dataUrl } = await processImage(uri, { maxSide: 512, quality: 0.8, maxBytes: 700000 });
        await updateDoc(doc(db, 'users', uid), { profileImage: dataUrl });
        showToast(t('alerts.profileUpdated'), 'success');
      } finally {
        setIsUploading(false);
      }
    } catch (error) {
      if (error instanceof Error && error.message === 'image-too-large') {
        showToast(t('alerts.imageTooLarge'), 'error');
        return;
      }
      const message = error instanceof Error ? error.message : String(error);
      showToast(t('alerts.generic', { message }), 'error');
    }
  };

  return (
    <ProfileScreen
      name={profile?.name ?? ''}
      email={user?.email}
      team={teamLabel}
      role={eventRole ?? UserRole.CSAPATTAG}
      profileImage={profile?.profileImage ?? null}
      hasIgazolas={hasIgazolas}
      isVerified={eventVerification
        ? eventVerification.status === 'approved'
        : profile?.isVerified ?? false}
      isUploading={isUploading}
      onBack={() => goBackOrHome(router)}
      onUploadProfileImage={handleUploadProfileImage}
      onSaveName={handleSaveName}
    />
  );
}
