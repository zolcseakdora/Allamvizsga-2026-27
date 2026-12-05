import { t } from 'i18next';
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from 'react';

import { EVENT_CONFIG } from '@/src/constants/event-config';
import type { EventSeason } from '@/src/constants/event-schedule';
import * as authService from '@/src/services/auth';
import { createFebrutalisRegistration } from '@/src/services/event-registrations';
import { redeemPendingInvite } from '@/src/services/invites';
import { getUserRole, subscribeToUserProfile } from '@/src/services/user-profile';
import {
  type AuthState,
  type InviteRedemptionResult,
  type RegistrationInput,
  UserRole,
} from '@/src/types/auth';
import { normalizeTeamName } from '@/src/utils/team-name';

export type { InviteRedemptionResult };

type AuthContextValue = AuthState & {
  isLoggedIn: boolean;
  isLoading: boolean;
  /** Regisztráció folyamatban: a fiók már létrejöhetett, de a kérés eredménye még nem ismert. */
  isRegistering: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: RegistrationInput) => Promise<void>;
  registerForEvent: (eventType: EventSeason, teamName: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  confirmEmailAndRedeem: () => Promise<InviteRedemptionResult>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
};

const TEAM_ROLES = [UserRole.CSAPATTAG, UserRole.CSAPATKAPITANY, UserRole.ALCSAPATKAPITANY];

const initialAuthState: AuthState = {
  user: null,
  profile: null,
  status: 'loading',
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [authState, setAuthState] = useState<AuthState>(initialAuthState);
  const [isRegistering, setIsRegistering] = useState(false);

  useEffect(() => {
    let unsubscribeProfile: (() => void) | undefined;

    const unsubscribeAuth = authService.subscribeToAuthUser((user) => {
      unsubscribeProfile?.();
      unsubscribeProfile = undefined;

      if (!user) {
        setAuthState({ user: null, profile: null, status: 'unauthenticated' });
        return;
      }

      if (user.emailVerified) {
        void redeemPendingInvite(user).catch((error: unknown) => {
          console.error('Failed to redeem pending invitation on sign-in', error);
        });
      }

      unsubscribeProfile = subscribeToUserProfile(user.uid, user.email, (profile) => {
        setAuthState((current) => ({
          user: current.user?.uid === user.uid ? current.user : user,
          profile,
          status: 'authenticated',
        }));
      });
    });

    return () => {
      unsubscribeProfile?.();
      unsubscribeAuth();
    };
  }, []);

  const login = async (email: string, password: string) => {
    await authService.signIn(email.trim(), password);
  };

  const register = async ({ name, email, password, team, registrationCode, invited }: RegistrationInput) => {
    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const code = registrationCode?.trim() ?? '';
    const teamName = team?.trim() ?? '';

    if (!normalizedName || !normalizedEmail || !password) {
      throw new Error(t('errors.requiredFields'));
    }
    if (!code && !invited) {
      throw new Error(t('errors.codeOrInviteRequired'));
    }
    if (code && !teamName) {
      throw new Error(t('errors.teamNameRequired'));
    }

    // A fiók létrehozása és (elutasított kérésnél) törlése között a gyökér-layout ne
    // irányítson át, különben a regisztrációs űrlap újracsatolódik és a beírt adatok elvesznek.
    setIsRegistering(true);
    try {
      await authService.registerAccount({
        name: normalizedName,
        email: normalizedEmail,
        password,
        teamName,
        registrationCode: code,
        invited: invited === true,
      });
    } finally {
      setIsRegistering(false);
    }
  };

  const registerForEvent = async (eventType: EventSeason, teamName: string) => {
    if (!EVENT_CONFIG[eventType].features.inAppRegistration) {
      throw new Error(t('errors.unsupportedEventType'));
    }

    const user = authState.user;
    if (!user) {
      throw new Error(t('errors.signInFirst'));
    }

    const normalizedTeam = normalizeTeamName(teamName);
    if (normalizedTeam.length < 2 || normalizedTeam.length > 60) {
      throw new Error(t('errors.teamNameLength'));
    }

    const role = await getUserRole(user.uid);
    if (role === null) {
      throw new Error(t('errors.profileNotFound'));
    }
    if (!role || !TEAM_ROLES.includes(role)) {
      throw new Error(t('errors.roleCannotRegisterTeam'));
    }

    await createFebrutalisRegistration(user.uid, normalizedTeam);
  };

  const confirmEmailAndRedeem = async (): Promise<InviteRedemptionResult> => {
    const user = await authService.reloadCurrentUser();
    if (!user?.email) {
      return 'unverified';
    }

    setAuthState((current) => (
      current.user?.uid === user.uid ? { ...current, user } : current
    ));

    return redeemPendingInvite(user);
  };

  // A nyelvválasztás eszközszintű beállítás, ezért kijelentkezéskor megmarad;
  // az eseményválasztást az EventSeasonProvider állítja vissza a kijelentkezéskor.
  const logout = async () => {
    await authService.signOutUser();
  };

  const value: AuthContextValue = {
    ...authState,
    isLoggedIn: authState.status === 'authenticated',
    isLoading: authState.status === 'loading',
    isRegistering,
    login,
    register,
    registerForEvent,
    resendVerificationEmail: authService.resendVerificationEmail,
    confirmEmailAndRedeem,
    resetPassword: authService.sendPasswordReset,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
