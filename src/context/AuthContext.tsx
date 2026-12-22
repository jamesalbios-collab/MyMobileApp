/**
 * Authentication context.
 *
 * Behaviour:
 *  - Restores the persisted session from AsyncStorage on mount (survives restarts).
 *  - Uses Supabase Auth when configured and verified local credentials otherwise.
 *  - `continueAsGuest()` starts a guest session backed by a local profile so all
 *    logging works immediately without registration.
 *  - `signOut()` clears the active session while preserving the user's records.
 *
 * Guest vs registered: guests have `isGuest === true` and a device-local profile.
 * Registered users keep a stable `userId` that matches `users.id`.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { ActivityIndicator, View } from 'react-native';
import { PALETTE } from '@/utils/fitness';
import { defaultProfile, storage } from '@/storage/store';
import {
  createLocalCredential,
  verifyLocalCredential,
} from '@/services/localAuth';
import { supabase } from '@/services/supabase';
import {
  type GoalMode,
  type Gender,
  type UserProfile,
  createUser,
  loadSession,
  saveSession,
  clearSession,
  getUserProfile,
  logBodyWeight,
  syncUserData,
  updateUser,
  userRepository,
  type SessionState,
} from '@/services/database';

export type SignUpInput = {
  email: string;
  password: string;
  name: string;
  gender: Gender;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: 'sedentary' | 'light' | 'moderate' | 'active' | 'athlete';
  goal: GoalMode;
};

export type SignInInput = {
  email: string;
  password: string;
};

type AuthContextValue = {
  user: UserProfile | null;
  session: SessionState;
  isLoading: boolean;
  dataRevision: number;
  isAuthenticated: boolean;
  isGuest: boolean;
  signIn: (input: SignInInput) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<void>;
  continueAsGuest: (name?: string) => Promise<void>;
  updateProfile: (patch: Partial<Omit<UserProfile, 'id' | 'createdAt'>>) => Promise<UserProfile>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const GUEST_ID = 'guest';

const createProfileFromCloudUser = (
  id: string,
  email: string,
  metadata: Record<string, unknown>,
): Promise<UserProfile> =>
  createUser({
    id,
    email,
    name: typeof metadata.name === 'string' ? metadata.name : email.split('@')[0],
    gender: metadata.gender === 'female' ? 'female' : 'male',
    age: typeof metadata.age === 'number' ? metadata.age : 30,
    heightCm: typeof metadata.heightCm === 'number' ? metadata.heightCm : 178,
    weightKg: typeof metadata.weightKg === 'number' ? metadata.weightKg : 75,
    activity:
      metadata.activity === 'sedentary' ||
      metadata.activity === 'light' ||
      metadata.activity === 'moderate' ||
      metadata.activity === 'active' ||
      metadata.activity === 'athlete'
        ? metadata.activity
        : 'moderate',
    goal:
      metadata.goal === 'maintenance' || metadata.goal === 'leanBulk'
        ? metadata.goal
        : 'calorieDeficit',
  });

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [session, setSession] = useState<SessionState>({
    userId: null,
    isAuthenticated: false,
    isGuest: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [dataRevision, setDataRevision] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [restored, cloud] = await Promise.all([
          loadSession(),
          supabase?.auth.getSession(),
        ]);
        if (cloud?.error) throw cloud.error;
        if (!active) return;
        const userId =
          cloud?.data.session?.user.id ??
          (supabase
            ? restored.isGuest
              ? restored.userId
              : null
            : restored.userId);
        const nextSession: SessionState = userId
          ? {
              userId,
              isAuthenticated: true,
              isGuest: cloud?.data.session ? false : restored.isGuest,
            }
          : { userId: null, isAuthenticated: false, isGuest: false };
        setSession(nextSession);
        if (userId) {
          let profile = await getUserProfile(userId);
          if (!profile && cloud?.data.session?.user.email) {
            profile = await createProfileFromCloudUser(
              userId,
              cloud.data.session.user.email,
              cloud.data.session.user.user_metadata,
            );
          }
          if (profile) {
            setUser(profile);
            await saveSession(nextSession);
            void syncUserData(userId)
              .then(() => setDataRevision((revision) => revision + 1))
              .catch((error) => console.warn('Unable to sync account data.', error));
          } else {
            setSession({ userId: null, isAuthenticated: false, isGuest: false });
          }
        }
      } catch (error) {
        console.warn('Unable to restore the account.', error);
        setSession({ userId: null, isAuthenticated: false, isGuest: false });
      }
      if (active) setIsLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const applySession = useCallback(
    async (next: SessionState, profile: UserProfile | null) => {
      await saveSession(next);
      setSession(next);
      setUser(profile);
      if (profile) {
        await storage.saveProfile(
          defaultProfile({
            gender: profile.gender,
            age: profile.age,
            weightKg: profile.weightKg,
            heightCm: profile.heightCm,
            activity: profile.activity,
            goal:
              profile.goal === 'leanBulk'
                ? 'muscleGain'
                : profile.goal === 'maintenance'
                  ? 'recomp'
                  : 'fatLoss',
          }),
        );
      }
    },
    [],
  );

  const signIn = useCallback(
    async (input: SignInInput) => {
      const email = input.email.trim().toLowerCase();
      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password: input.password,
        });
        if (error) throw error;
        if (!data.user) throw new Error('Sign-in did not return an account.');
        let profile = await getUserProfile(data.user.id);
        if (!profile) {
          profile = await createProfileFromCloudUser(
            data.user.id,
            data.user.email ?? email,
            data.user.user_metadata,
          );
        }
        if (!profile) throw new Error('Account profile is missing. Sign up again or contact support.');
        const nextSession = {
          userId: profile.id,
          isAuthenticated: true,
          isGuest: false,
        };
        await applySession(nextSession, profile);
        void syncUserData(profile.id)
          .then(() => setDataRevision((revision) => revision + 1))
          .catch((syncError) => console.warn('Unable to sync account data.', syncError));
        return;
      }

      const found = await userRepository.findBy((item) => item.email?.toLowerCase() === email);
      const profile = found[0];
      if (!profile || !(await verifyLocalCredential(profile.id, input.password))) {
        throw new Error('Email or password is incorrect.');
      }
      await applySession(
        { userId: profile.id, isAuthenticated: true, isGuest: false },
        profile,
      );
    },
    [applySession],
  );

  const signUp = useCallback(
    async (input: SignUpInput) => {
      const email = input.email.trim().toLowerCase();
      if (!email || input.password.length < 8) {
        throw new Error('Enter a valid email and a password of at least 8 characters.');
      }
      let id: string | undefined;
      if (supabase) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password: input.password,
          options: {
            data: {
              name: input.name,
              gender: input.gender,
              age: input.age,
              heightCm: input.heightCm,
              weightKg: input.weightKg,
              activity: input.activity,
              goal: input.goal,
            },
          },
        });
        if (error) throw error;
        if (!data.session || !data.user) {
          throw new Error('Check your email to confirm your account, then sign in.');
        }
        id = data.user.id;
      }
      const profile = await createUser({
        id,
        email,
        name: input.name,
        gender: input.gender,
        age: input.age,
        heightCm: input.heightCm,
        weightKg: input.weightKg,
        activity: input.activity,
        goal: input.goal,
      });
      if (!supabase) {
        try {
          await createLocalCredential(profile.id, email, input.password);
        } catch (error) {
          await userRepository.remove(profile.id);
          throw error;
        }
      }
      await logBodyWeight(profile.id, profile.weightKg);
      await applySession(
        { userId: profile.id, isAuthenticated: true, isGuest: false },
        profile,
      );
      if (supabase) {
        void syncUserData(profile.id)
          .then(() => setDataRevision((revision) => revision + 1))
          .catch((syncError) => console.warn('Unable to sync account data.', syncError));
      }
    },
    [applySession],
  );

  const continueAsGuest = useCallback(
    async (name = 'Guest') => {
      const existing = await userRepository.getById(GUEST_ID);
      const profile =
        existing ??
        (await createUser({
          id: GUEST_ID,
          email: null,
          name,
          gender: 'male',
          age: 30,
          heightCm: 178,
          weightKg: 75,
          activity: 'moderate',
          goal: 'calorieDeficit',
        }));
      await applySession(
        { userId: GUEST_ID, isAuthenticated: true, isGuest: true },
        profile,
      );
    },
    [applySession],
  );

  const signOut = useCallback(async () => {
    if (supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    }
    await clearSession();
    setSession({ userId: null, isAuthenticated: false, isGuest: false });
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<Omit<UserProfile, 'id' | 'createdAt'>>) => {
      if (!user) throw new Error('No signed-in user to update.');
      const updated = await updateUser(user.id, patch);
      if (!updated) throw new Error('The profile could not be found.');
      if (updated.weightKg !== user.weightKg) {
        await logBodyWeight(updated.id, updated.weightKg);
      }
      setUser(updated);
      await storage.saveProfile(
        defaultProfile({
          gender: updated.gender,
          age: updated.age,
          weightKg: updated.weightKg,
          heightCm: updated.heightCm,
          activity: updated.activity,
          goal:
            updated.goal === 'leanBulk'
              ? 'muscleGain'
              : updated.goal === 'maintenance'
                ? 'recomp'
                : 'fatLoss',
        }),
      );
      return updated;
    },
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      isLoading,
      dataRevision,
      isAuthenticated: session.isAuthenticated,
      isGuest: session.isGuest,
      signIn,
      signUp,
      continueAsGuest,
      updateProfile,
      signOut,
    }),
    [user, session, isLoading, dataRevision, signIn, signUp, continueAsGuest, updateProfile, signOut],
  );

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: PALETTE.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={PALETTE.accent} size="large" />
      </View>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

/** Shorthand for screens that only need the current user. */
export const useUser = (): UserProfile | null => useAuth().user;