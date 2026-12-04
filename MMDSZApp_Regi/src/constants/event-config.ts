import type { EventSeason } from '@/src/constants/event-schedule';
import { FEBRUTALIS_GALLERY_FOLDERS, GALLERY_FOLDERS } from '@/src/constants/gallery';
import { FEBRUTALIS_GAMES, GAMES, type GameEntry } from '@/src/constants/games';

export type GalleryFolder = {
  id: string;
  nameKey: string;
  icon: string;
};

export type EventConfig = {
  preview: {
    title: string;
    titleEn: string;
    displayTitle: string;
    nextEditionFromDecember: boolean;
  };
  galleryFolders: GalleryFolder[];
  games: GameEntry[];
  labels: {
    brand: string;
    teamsEmpty: string;
    adminTeamsEmpty: string;
    usersEmpty: string | null;
    adminInvitesButton: string;
    inviteTitle: string;
    inviteDescription: string;
  };
  features: {
    photoHunt: boolean;
    captainCode: boolean;
    registrationReview: boolean;
    inAppRegistration: boolean;
    organizerAssignsTeams: boolean;
    legacyVerification: boolean;
  };
};

export const EVENT_CONFIG: Record<EventSeason, EventConfig> = {
  diaknapok: {
    preview: {
      title: 'Diáknapok',
      titleEn: 'Student Days',
      displayTitle: '28. MAROSVÁSÁRHELYI DIÁKNAPOK',
      nextEditionFromDecember: false,
    },
    galleryFolders: GALLERY_FOLDERS,
    games: GAMES,
    labels: {
      brand: 'navigation.brandDiaknapok',
      teamsEmpty: 'teams.empty',
      adminTeamsEmpty: 'admin.noTeams',
      usersEmpty: null,
      adminInvitesButton: 'admin.invites',
      inviteTitle: 'inviteManagement.title',
      inviteDescription: 'inviteManagement.description',
    },
    features: {
      photoHunt: true,
      captainCode: true,
      registrationReview: true,
      inAppRegistration: false,
      organizerAssignsTeams: false,
      legacyVerification: true,
    },
  },
  februtalis: {
    preview: {
      title: 'Februtális',
      titleEn: 'Februtális',
      displayTitle: 'FEBRUTÁLIS',
      nextEditionFromDecember: true,
    },
    galleryFolders: FEBRUTALIS_GALLERY_FOLDERS,
    games: FEBRUTALIS_GAMES,
    labels: {
      brand: 'navigation.brandFebrutalis',
      teamsEmpty: 'admin.noRegisteredFebrutalisTeams',
      adminTeamsEmpty: 'admin.noRegisteredFebrutalisTeams',
      usersEmpty: 'users.emptyFebrutalis',
      adminInvitesButton: 'inviteManagement.februtalisTitle',
      inviteTitle: 'inviteManagement.februtalisTitle',
      inviteDescription: 'inviteManagement.februtalisDescription',
    },
    features: {
      photoHunt: false,
      captainCode: false,
      registrationReview: false,
      inAppRegistration: true,
      organizerAssignsTeams: true,
      legacyVerification: false,
    },
  },
};
