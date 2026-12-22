/**
 * Unified persistence layer for the fitness app.
 *
 * AsyncStorage is the source of truth for immediate offline writes. When
 * Supabase is configured, writes are queued for remote sync without blocking
 * the local database operations.
 *
 * Key principle: every screen imports `database` (or the repository type) and
 * calls typed CRUD helpers. No screen ever touches AsyncStorage directly.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { calculateProfile } from '@/utils/fitness';
import type { ActivityLevel, DeficitModeKey, Profile } from '@/utils/fitness';
import { supabase } from '@/services/supabase';
import { clearLocalCredential } from '@/services/localAuth';

/* ------------------------------------------------------------------ */
/* Generic key/value repository contract                               */
/* ------------------------------------------------------------------ */

export type Repository<T> = {
  getAll(): Promise<T[]>;
  getById(id: string): Promise<T | null>;
  create(item: T): Promise<T>;
  update(id: string, patch: Partial<T>): Promise<T | null>;
  remove(id: string): Promise<boolean>;
  findBy(predicate: (item: T) => boolean): Promise<T[]>;
  findByUserId(userId: string): Promise<T[]>;
  replaceAll(items: T[]): Promise<void>;
};

export type AsyncRepositoryConfig<T> = {
  key: string;
  cloudTable?: string;
  /** Normalise/upgrade a record before it is persisted. */
  normalize?: (item: unknown) => T;
};

class AsyncRepository<T extends { id: string }> implements Repository<T> {
  private readonly key: string;
  private readonly cloudTable?: string;
  private readonly normalize: (item: unknown) => T;

  constructor(config: AsyncRepositoryConfig<T>) {
    this.key = config.key;
    this.cloudTable = config.cloudTable;
    this.normalize = (item) =>
      config.normalize ? config.normalize(item) : (item as T);
  }

  private async readAll(): Promise<T[]> {
    const raw = await AsyncStorage.getItem(this.key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error(`Invalid data saved for ${this.key}.`);
    return parsed.filter((item): item is T => !!item && typeof item === 'object');
  }

  private async writeAll(items: T[]): Promise<void> {
    await AsyncStorage.setItem(this.key, JSON.stringify(items));
  }

  private async sync(item: T, deleted = false): Promise<void> {
    if (!this.cloudTable) return;
    const ownerId =
      this.cloudTable === 'user_profiles'
        ? item.id
        : 'userId' in item && typeof item.userId === 'string'
          ? item.userId
          : null;
    if (!ownerId) return;
    void queueCloudChange({
      table: this.cloudTable,
      ownerId,
      id: item.id,
      payload: item,
      deleted,
    }).catch((error) => console.error('Unable to queue a cloud change.', error));
  }

  async getAll(): Promise<T[]> {
    return this.readAll();
  }

  async getById(id: string): Promise<T | null> {
    const items = await this.readAll();
    return items.find((item) => item.id === id) ?? null;
  }

  async create(item: T): Promise<T> {
    const items = await this.readAll();
    const normalized = this.normalize(item);
    const next = [...items.filter((existing) => existing.id !== normalized.id), normalized];
    await this.writeAll(next);
    await this.sync(normalized);
    return normalized;
  }

  async update(id: string, patch: Partial<T>): Promise<T | null> {
    const items = await this.readAll();
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) return null;
    const updated = this.normalize({ ...items[index], ...patch }) as T;
    items[index] = updated;
    await this.writeAll(items);
    await this.sync(updated);
    return updated;
  }

  async remove(id: string): Promise<boolean> {
    const items = await this.readAll();
    const removed = items.find((item) => item.id === id);
    const next = items.filter((item) => item.id !== id);
    if (next.length === items.length) return false;
    await this.writeAll(next);
    if (removed) await this.sync(removed, true);
    return true;
  }

  async findBy(predicate: (item: T) => boolean): Promise<T[]> {
    const items = await this.readAll();
    return items.filter(predicate);
  }

  async findByUserId(userId: string): Promise<T[]> {
    const items = await this.readAll();
    return items.filter(
      (item) => 'userId' in item && item.userId === userId,
    );
  }

  async replaceAll(items: T[]): Promise<void> {
    await this.writeAll(items.map((item) => this.normalize(item)));
  }
}

type PendingCloudChange = {
  table: string;
  ownerId: string;
  id: string;
  payload: unknown;
  deleted: boolean;
};

const PENDING_SYNC_KEY = 'app.cloud_sync_queue';

const readPendingChanges = async (): Promise<PendingCloudChange[]> => {
  const raw = await AsyncStorage.getItem(PENDING_SYNC_KEY);
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  return Array.isArray(parsed) ? (parsed as PendingCloudChange[]) : [];
};

const writePendingChanges = async (changes: PendingCloudChange[]): Promise<void> =>
  AsyncStorage.setItem(PENDING_SYNC_KEY, JSON.stringify(changes));

let pendingQueueLock: Promise<void> = Promise.resolve();

const updatePendingQueue = async (
  update: (pending: PendingCloudChange[]) => PendingCloudChange[],
): Promise<void> => {
  const next = pendingQueueLock.then(async () => {
    const pending = await readPendingChanges();
    await writePendingChanges(update(pending));
  });
  pendingQueueLock = next.catch(() => undefined);
  await next;
};

const sendCloudChange = async (change: PendingCloudChange): Promise<boolean> => {
  if (!supabase) return false;
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (data.session?.user.id !== change.ownerId) return false;

  if (change.deleted) {
    const { error: deleteError } = await supabase
      .from(change.table)
      .delete()
      .eq(change.table === 'user_profiles' ? 'user_id' : 'id', change.id);
    if (deleteError) throw deleteError;
    return true;
  }

  const { error: upsertError } =
    change.table === 'user_profiles'
      ? await supabase.from('user_profiles').upsert({
          user_id: change.ownerId,
          payload: change.payload,
          updated_at: new Date().toISOString(),
        })
      : await supabase.from(change.table).upsert({
          id: change.id,
          user_id: change.ownerId,
          payload: change.payload,
          created_at: new Date().toISOString(),
        });
  if (upsertError) throw upsertError;
  return true;
};

const cloudChangeLocks = new Map<string, Promise<void>>();

const applyCloudChange = async (change: PendingCloudChange): Promise<void> => {
  if (!supabase) return;
  try {
    if (!(await sendCloudChange(change))) return;
    await updatePendingQueue((pending) =>
      pending.filter((item) => item.table !== change.table || item.id !== change.id),
    );
  } catch (error) {
    await updatePendingQueue((pending) => [
      ...pending.filter((item) => item.table !== change.table || item.id !== change.id),
      change,
    ]);
    console.warn(`Cloud sync queued for ${change.table}/${change.id}.`, error);
  }
};

const queueCloudChange = async (change: PendingCloudChange): Promise<void> => {
  if (!supabase) return;
  const key = `${change.table}:${change.id}`;
  const previous = cloudChangeLocks.get(key) ?? Promise.resolve();
  const next = previous.catch(() => undefined).then(() => applyCloudChange(change));
  cloudChangeLocks.set(key, next);
  try {
    await next;
  } finally {
    if (cloudChangeLocks.get(key) === next) cloudChangeLocks.delete(key);
  }
};

const syncCollection = async <T extends { id: string }>(
  table: string,
  repository: Repository<T>,
  userId: string,
  isOwned: (item: T) => boolean,
): Promise<void> => {
  if (!supabase) return;
  const { data: rows, error } = await supabase
    .from(table)
    .select('payload')
    .eq('user_id', userId);
  if (error) throw error;

  const allItems = await repository.getAll();
  const ownedItems = allItems.filter(isOwned);
  const remoteIds = new Set<string>();
  const queued = await readPendingChanges();
  const pendingIds = new Set(
    queued
      .filter((change) => change.table === table && change.ownerId === userId)
      .map((change) => change.id),
  );
  const merged = new Map(ownedItems.map((item) => [item.id, item]));
  (rows ?? []).forEach((row) => {
    const payload = row.payload as T;
    if (payload && typeof payload.id === 'string' && isOwned(payload)) {
      remoteIds.add(payload.id);
      if (!pendingIds.has(payload.id)) merged.set(payload.id, payload);
    }
  });
  const deletedIds = new Set(
    queued
      .filter(
        (change) =>
          change.table === table && change.ownerId === userId && change.deleted,
      )
      .map((change) => change.id),
  );
  await repository.replaceAll([
    ...allItems.filter((item) => !isOwned(item)),
    ...Array.from(merged.values()).filter((item) => !deletedIds.has(item.id)),
  ]);

  for (const item of ownedItems.filter((local) => !remoteIds.has(local.id))) {
    await queueCloudChange({
      table,
      ownerId: userId,
      id: item.id,
      payload: item,
      deleted: false,
    });
  }
};

export const syncUserData = async (userId: string): Promise<void> => {
  if (!supabase) return;
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (data.session?.user.id !== userId) return;

  const pending = await readPendingChanges();
  for (const change of pending) {
    if (change.ownerId !== userId) continue;
    await queueCloudChange(change);
  }

  await Promise.all([
    syncCollection('user_profiles', users, userId, (item) => item.id === userId),
    syncCollection('workout_logs', workoutLogs, userId, (item) => 'userId' in item && item.userId === userId),
    syncCollection('cardio_logs', cardioLogs, userId, (item) => 'userId' in item && item.userId === userId),
    syncCollection('meal_logs', mealLogs, userId, (item) => 'userId' in item && item.userId === userId),
    syncCollection('water_logs', waterLogs, userId, (item) => 'userId' in item && item.userId === userId),
    syncCollection('body_metrics', bodyMetrics, userId, (item) => 'userId' in item && item.userId === userId),
  ]);
};

const newId = (): string => `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;

/* ------------------------------------------------------------------ */
/* Domain types                                                        */
/* ------------------------------------------------------------------ */

export type GoalMode = 'calorieDeficit' | 'maintenance' | 'leanBulk';

export type Gender = 'male' | 'female';

export type ActivityLevelKey =
  | 'sedentary'
  | 'light'
  | 'moderate'
  | 'active'
  | 'athlete';

export type UserProfile = {
  id: string;
  email: string | null;
  name: string;
  gender: Gender;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: ActivityLevelKey;
  goal: GoalMode;
  /** Granular deficit/bulk mode (aggressive/standard/mild/maintenance/leanBulk). */
  deficitMode: string;
  /** Daily calorie target derived from the profile. */
  targetCalories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  createdAt: number;
  updatedAt: number;
};

export type WorkoutLog = {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  routineName: string;
  exerciseName: string;
  sets: number;
  reps: number;
  weightKg: number;
  notes?: string;
  createdAt: number;
};

export type CardioLog = {
  id: string;
  userId: string;
  date: string;
  activityType: string;
  durationMins: number;
  distanceKm?: number;
  intensity?: 'low' | 'moderate' | 'high';
  caloriesBurned: number;
  createdAt: number;
};

export type MealSlot = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';

export type MealLog = {
  id: string;
  userId: string;
  date: string;
  mealSlot: MealSlot;
  foodName: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  createdAt: number;
};

export type WaterLog = {
  id: string;
  userId: string;
  date: string;
  milliliters: number;
  dailyWaterGoal: number;
  createdAt: number;
};

export type BodyMetrics = {
  id: string;
  userId: string;
  date: string;
  bodyWeightKg: number;
  waistCm?: number;
  chestCm?: number;
  hipsCm?: number;
  armsCm?: number;
  createdAt: number;
};

/* ------------------------------------------------------------------ */
/* Records normalised from legacy entries                              */
/* ------------------------------------------------------------------ */

const USER_KEY = 'app.users';
const USER_SESSION_KEY = 'app.session';

const PROFILE_PREFIX = 'app.profile';

type LegacyProfile = Partial<Profile> & {
  onboarded?: boolean;
  deficitMode?: string;
};

const normaliseProfile = (value: unknown): UserProfile => {
  const raw = (value ?? {}) as LegacyProfile & Partial<UserProfile>;
  const goalMode =
    raw.goal === 'leanBulk' || raw.goal === 'maintenance' || raw.goal === 'calorieDeficit'
      ? raw.goal
      : goalModeFromLegacy(raw.goal ?? 'fatLoss');
  const profile: Profile = {
    gender: raw.gender ?? 'male',
    age: raw.age ?? 30,
    weightKg: raw.weightKg ?? 75,
    heightCm: raw.heightCm ?? 178,
    activity: raw.activity ?? 'moderate',
    goal:
      goalMode === 'leanBulk'
        ? 'muscleGain'
        : goalMode === 'maintenance'
          ? 'recomp'
          : 'fatLoss',
    onboarded: raw.onboarded ?? true,
  };
  const inferredMode =
    goalMode === 'leanBulk'
      ? 'leanBulk'
      : goalMode === 'maintenance'
        ? 'maintenance'
        : 'standard';
  const computed = calculateProfile(
    profile.gender,
    profile.age,
    profile.weightKg,
    profile.heightCm,
    profile.activity,
    (raw.deficitMode as DeficitModeKey | undefined) ?? inferredMode,
  );
  return {
    id: typeof raw.id === 'string' ? raw.id : newId(),
    email: typeof raw.email === 'string' ? raw.email : null,
    name: typeof raw.name === 'string' ? raw.name : 'Guest',
    gender: profile.gender,
    age: profile.age,
    heightCm: profile.heightCm,
    weightKg: profile.weightKg,
    activity: profile.activity as ActivityLevelKey,
    goal: goalMode,
    deficitMode: (raw.deficitMode as string) ?? inferredMode,
    targetCalories: computed.calories,
    proteinG: computed.proteinG,
    carbsG: computed.carbsG,
    fatG: computed.fatG,
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : Date.now(),
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
  };
};

const goalModeFromLegacy = (goal: string): GoalMode => {
  switch (goal) {
    case 'muscleGain':
      return 'leanBulk';
    case 'recomp':
      return 'maintenance';
    default:
      return 'calorieDeficit';
  }
};

/* ------------------------------------------------------------------ */
/* Collections                                                         */
/* ------------------------------------------------------------------ */

export const users: Repository<UserProfile> = new AsyncRepository<UserProfile>({
  key: USER_KEY,
  cloudTable: 'user_profiles',
  normalize: (item) => normaliseProfile(item),
});

const withUserScope = <T extends { id: string; userId: string }>(
  collection: Repository<T>,
): Repository<T> => ({
  getAll: () => collection.getAll(),
  getById: (id) => collection.getById(id),
  create: (item) => collection.create(item),
  update: (id, patch) => collection.update(id, patch),
  remove: (id) => collection.remove(id),
  findBy: (predicate) => collection.findBy(predicate),
  findByUserId: (userId) => collection.findByUserId(userId),
  replaceAll: (items) => collection.replaceAll(items),
});

export const workoutLogs: Repository<WorkoutLog> = withUserScope(
  new AsyncRepository<WorkoutLog>({ key: 'app.workout_logs', cloudTable: 'workout_logs' }),
);

export const cardioLogs: Repository<CardioLog> = withUserScope(
  new AsyncRepository<CardioLog>({ key: 'app.cardio_logs', cloudTable: 'cardio_logs' }),
);

export const mealLogs: Repository<MealLog> = withUserScope(
  new AsyncRepository<MealLog>({ key: 'app.meal_logs', cloudTable: 'meal_logs' }),
);

export const waterLogs: Repository<WaterLog> = withUserScope(
  new AsyncRepository<WaterLog>({ key: 'app.water_logs', cloudTable: 'water_logs' }),
);

export const bodyMetrics: Repository<BodyMetrics> = withUserScope(
  new AsyncRepository<BodyMetrics>({ key: 'app.body_metrics', cloudTable: 'body_metrics' }),
);

/* ------------------------------------------------------------------ */
/* Per-user convenience helpers (used by screens)                       */
/* ------------------------------------------------------------------ */

const dateKey = (date: Date = new Date()): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}`;

export const todayKey = dateKey;

const sortNewestFirst = <T extends { createdAt: number }>(items: T[]): T[] =>
  [...items].sort((a, b) => b.createdAt - a.createdAt);

export const workoutLogsForUser = async (
  userId: string,
  date?: string,
): Promise<WorkoutLog[]> => {
  const items = await workoutLogs.findByUserId(userId);
  const filtered = date ? items.filter((item) => item.date === date) : items;
  return sortNewestFirst(filtered);
};

export const cardioLogsForUser = async (
  userId: string,
  date?: string,
): Promise<CardioLog[]> => {
  const items = await cardioLogs.findByUserId(userId);
  const filtered = date ? items.filter((item) => item.date === date) : items;
  return sortNewestFirst(filtered);
};

export const mealLogsForUser = async (
  userId: string,
  date?: string,
): Promise<MealLog[]> => {
  const items = await mealLogs.findByUserId(userId);
  const filtered = date ? items.filter((item) => item.date === date) : items;
  return sortNewestFirst(filtered);
};

export const waterLogsForUser = async (
  userId: string,
  date?: string,
): Promise<WaterLog[]> => {
  const items = await waterLogs.findByUserId(userId);
  const filtered = date ? items.filter((item) => item.date === date) : items;
  return sortNewestFirst(filtered);
};

export const bodyMetricsForUser = async (
  userId: string,
  limit = 30,
): Promise<BodyMetrics[]> => {
  const items = await bodyMetrics.findByUserId(userId);
  return sortNewestFirst(items).slice(0, limit);
};

export const waterIntakeForDay = async (
  userId: string,
  date: string,
): Promise<number> => {
  const logs = await waterLogs.findByUserId(userId);
  return logs
    .filter((log) => log.date === date)
    .reduce((sum, log) => sum + (log.milliliters || 0), 0);
};

export const caloriesBurnedForDay = async (
  userId: string,
  date: string,
): Promise<number> => {
  const workouts = await workoutLogs.findByUserId(userId);
  const cardio = await cardioLogs.findByUserId(userId);
  const fromWorkouts = workouts
    .filter((log) => log.date === date)
    .reduce((sum, log) => sum + estimateWorkoutCalories(log), 0);
  const fromCardio = cardio
    .filter((log) => log.date === date)
    .reduce((sum, log) => sum + (log.caloriesBurned || 0), 0);
  return fromWorkouts + fromCardio;
};

export const caloriesConsumedForDay = async (
  userId: string,
  date: string,
): Promise<number> => {
  const meals = await mealLogs.findByUserId(userId);
  return meals
    .filter((log) => log.date === date)
    .reduce((sum, log) => sum + (log.calories || 0), 0);
};

export const macrosConsumedForDay = async (
  userId: string,
  date: string,
): Promise<{ protein: number; carbs: number; fats: number }> => {
  const meals = await mealLogs.findByUserId(userId);
  const selected = meals.filter((log) => log.date === date);
  return selected.reduce(
    (acc, log) => ({
      protein: acc.protein + (log.protein || 0),
      carbs: acc.carbs + (log.carbs || 0),
      fats: acc.fats + (log.fats || 0),
    }),
    { protein: 0, carbs: 0, fats: 0 },
  );
};

export const estimateWorkoutCalories = (log: WorkoutLog): number => {
  const met = log.weightKg > 0 ? 5 : 3.5;
  const hours = Math.max(0.25, Math.min(4, log.sets * (log.reps > 0 ? 0.75 : 0.5) / 60));
  return Math.round(met * (log.weightKg || 75) * hours);
};

/* ------------------------------------------------------------------ */
/* Account lifecycle                                                   */
/* ------------------------------------------------------------------ */

export const userRepository = users;

export const createUser = async (input: {
  id?: string;
  email?: string | null;
  name: string;
  gender: Gender;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: ActivityLevelKey;
  goal: GoalMode;
  deficitMode?: string;
}): Promise<UserProfile> => {
  const email = input.email?.trim().toLowerCase() ?? null;
  if (email) {
    const existing = await users.findBy((user) => user.email?.toLowerCase() === email);
    if (existing.length > 0) throw new Error('An account already exists for that email.');
  }
  const inferredMode: DeficitModeKey =
    input.goal === 'leanBulk'
      ? 'leanBulk'
      : input.goal === 'maintenance'
        ? 'maintenance'
        : 'standard';
  const computed = calculateProfile(
    input.gender,
    input.age,
    input.weightKg,
    input.heightCm,
    input.activity as ActivityLevel,
    (input.deficitMode as DeficitModeKey | undefined) ?? inferredMode,
  );
  const now = Date.now();
  const profile: UserProfile = {
    id: input.id ?? newId(),
    email,
    name: input.name,
    gender: input.gender,
    age: input.age,
    heightCm: input.heightCm,
    weightKg: input.weightKg,
    activity: input.activity,
    goal: input.goal,
    deficitMode: input.deficitMode ?? inferredMode,
    targetCalories: computed.calories,
    proteinG: computed.proteinG,
    carbsG: computed.carbsG,
    fatG: computed.fatG,
    createdAt: now,
    updatedAt: now,
  };
  await users.create(profile);
  return profile;
};

export const updateUser = async (
  id: string,
  patch: Partial<Omit<UserProfile, 'id' | 'createdAt'>>,
): Promise<UserProfile | null> => {
  const current = await users.getById(id);
  if (!current) return null;
  const candidate = {
    ...current,
    ...patch,
    deficitMode:
      patch.deficitMode ??
      (patch.goal
        ? patch.goal === 'leanBulk'
          ? 'leanBulk'
          : patch.goal === 'maintenance'
            ? 'maintenance'
            : 'standard'
        : current.deficitMode),
  };
  const recomputed = calculateProfile(
    candidate.gender,
    candidate.age,
    candidate.weightKg,
    candidate.heightCm,
    candidate.activity as ActivityLevel,
    (candidate.deficitMode as DeficitModeKey | undefined) ?? 'standard',
  );
  const next: UserProfile = {
    ...candidate,
    targetCalories: recomputed.calories,
    proteinG: recomputed.proteinG,
    carbsG: recomputed.carbsG,
    fatG: recomputed.fatG,
    updatedAt: Date.now(),
  };
  return users.update(id, next);
};

export const getUserProfile = async (id: string): Promise<UserProfile | null> => {
  const local = await users.getById(id);
  if (local || !supabase) return local;
  const { data, error } = await supabase
    .from('user_profiles')
    .select('payload')
    .eq('user_id', id)
    .maybeSingle();
  if (error) throw error;
  if (!data?.payload) return null;
  return users.create(data.payload as UserProfile);
};

export const deleteUser = async (id: string): Promise<void> => {
  await users.remove(id);
  await clearLocalCredential(id);
  const [workouts, cardio, meals, waters, metrics] = await Promise.all([
    workoutLogs.findByUserId(id),
    cardioLogs.findByUserId(id),
    mealLogs.findByUserId(id),
    waterLogs.findByUserId(id),
    bodyMetrics.findByUserId(id),
  ]);
  await Promise.all([
    ...workouts.map((item) => workoutLogs.remove(item.id)),
    ...cardio.map((item) => cardioLogs.remove(item.id)),
    ...meals.map((item) => mealLogs.remove(item.id)),
    ...waters.map((item) => waterLogs.remove(item.id)),
    ...metrics.map((item) => bodyMetrics.remove(item.id)),
  ]);
};

/* ------------------------------------------------------------------ */
/* Session (mirrors AuthContext, kept here for non-React call sites)    */
/* ------------------------------------------------------------------ */

export type SessionState = {
  userId: string | null;
  isAuthenticated: boolean;
  isGuest: boolean;
};

export const loadSession = async (): Promise<SessionState> => {
  try {
    const raw = await AsyncStorage.getItem(USER_SESSION_KEY);
    if (!raw) return { userId: null, isAuthenticated: false, isGuest: false };
    const parsed = JSON.parse(raw) as SessionState;
    if (
      typeof parsed.userId !== 'string' ||
      typeof parsed.isAuthenticated !== 'boolean' ||
      typeof parsed.isGuest !== 'boolean'
    ) {
      throw new Error('Invalid session data.');
    }
    return parsed;
  } catch (error) {
    console.warn('Unable to restore the saved session.', error);
    return { userId: null, isAuthenticated: false, isGuest: false };
  }
};

export const saveSession = async (session: SessionState): Promise<void> => {
  await AsyncStorage.setItem(USER_SESSION_KEY, JSON.stringify(session));
};

export const clearSession = async (): Promise<void> => {
  await AsyncStorage.removeItem(USER_SESSION_KEY);
};

export const readLegacyProfile = async (): Promise<UserProfile | null> => {
  try {
    const raw = await AsyncStorage.getItem(PROFILE_PREFIX);
    if (!raw) return null;
    return normaliseProfile(JSON.parse(raw));
  } catch {
    return null;
  }
};

export const createWorkoutLog = async (
  userId: string,
  input: Omit<WorkoutLog, 'id' | 'userId' | 'createdAt'> & {
    id?: string;
    createdAt?: number;
  },
): Promise<WorkoutLog> => {
  const log: WorkoutLog = {
    id: input.id ?? newId(),
    userId,
    date: input.date,
    routineName: input.routineName,
    exerciseName: input.exerciseName,
    sets: input.sets,
    reps: input.reps,
    weightKg: input.weightKg,
    notes: input.notes,
    createdAt: input.createdAt ?? Date.now(),
  };
  await workoutLogs.create(log);
  return log;
};

/**
 * Convenience used by the workouts screen: appends a workout_logs row.
 * The screen mirrors the same session into LogProvider so dashboard totals
 * stay consistent during the migration.
 */
export const logWorkoutSession = async (input: {
  userId: string;
  id?: string;
  date: string;
  routineName: string;
  exerciseName: string;
  sets: number;
  reps: number;
  weightKg: number;
  notes?: string;
  createdAt?: number;
}): Promise<WorkoutLog> => {
  const log = await createWorkoutLog(input.userId, input);
  return log;
};

export const logRoutineSession = async (input: {
  userId: string;
  id?: string;
  date: string;
  routineName: string;
  exerciseName: string;
  sets: number;
  reps: number;
  weightKg: number;
  notes?: string;
  createdAt?: number;
}): Promise<WorkoutLog> => createWorkoutLog(input.userId, input);

/**
 * Convenience for the meals screen: appends a meal_logs row.
 * The screen mirrors the same entry into LogProvider so dashboard totals stay
 * consistent during the migration.
 */
export const logMealEntry = async (log: MealLog): Promise<MealLog> => {
  await mealLogs.create(log);
  return log;
};

export const logCardioSession = async (log: CardioLog): Promise<CardioLog> => {
  await cardioLogs.create(log);
  return log;
};

export const logWaterIntake = async (
  userId: string,
  date: string,
  milliliters: number,
  dailyWaterGoal: number,
): Promise<WaterLog> => {
  const log: WaterLog = {
    id: newId(),
    userId,
    date,
    milliliters,
    dailyWaterGoal,
    createdAt: Date.now(),
  };
  await waterLogs.create(log);
  return log;
};

export const logBodyMetrics = async (metrics: BodyMetrics): Promise<BodyMetrics> => {
  await bodyMetrics.create(metrics);
  return metrics;
};

export const logBodyWeight = async (
  userId: string,
  bodyWeightKg: number,
  date = dateKey(),
): Promise<BodyMetrics> => {
  const record: BodyMetrics = {
    id: newId(),
    userId,
    date,
    bodyWeightKg,
    createdAt: Date.now(),
  };
  await bodyMetrics.create(record);
  return record;
};

/* ------------------------------------------------------------------ */
/* Daily routines (per user, per date)                                 */
/* ------------------------------------------------------------------ */

export type RoutineItem = {
  id: string;
  label: string;
  done: boolean;
};

const ROUTINE_KEY = 'app.routines';

const readRoutines = async (): Promise<Record<string, RoutineItem[]>> => {
  try {
    const raw = await AsyncStorage.getItem(ROUTINE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, RoutineItem[]>) : {};
  } catch {
    return {};
  }
};

const writeRoutines = async (value: Record<string, RoutineItem[]>): Promise<void> => {
  try {
    await AsyncStorage.setItem(ROUTINE_KEY, JSON.stringify(value));
  } catch {
    // ignore
  }
};

const routineKey = (userId: string, date: string): string => `${userId}::${date}`;

export const routineForUser = async (
  userId: string,
  date: string,
): Promise<RoutineItem[]> => {
  const stored = await readRoutines();
  const key = routineKey(userId, date);
  if (stored[key]) return stored[key];
  const fresh: RoutineItem[] = [
    { id: 'r-wake', label: 'Wake up & drink 500ml water', done: false },
    { id: 'r-mobility', label: 'Morning mobility / fasted cardio', done: false },
    { id: 'r-breakfast', label: 'High-protein breakfast', done: false },
    { id: 'r-prew', label: 'Pre-workout meal (05:00 PM)', done: false },
    { id: 'r-gym', label: 'Gym strength session (05:30 PM)', done: false },
    { id: 'r-post', label: 'Post-workout meal (07:30 PM)', done: false },
    { id: 'r-stretch', label: 'Evening stretching & sleep prep (10:00 PM)', done: false },
  ];
  await writeRoutines({ ...stored, [key]: fresh });
  return fresh;
};

export const saveRoutineForUser = async (
  userId: string,
  date: string,
  items: RoutineItem[],
): Promise<void> => {
  const stored = await readRoutines();
  await writeRoutines({ ...stored, [routineKey(userId, date)]: items });
};

export type BestSet = {
  exerciseName: string;
  bestWeightKg: number;
  bestReps: number;
  estimated1RM: number;
  /** true when the user hit the top of a typical rep range and should add load. */
  readyToIncrease: boolean;
};

/**
 * Find the best (weight × reps) set per exercise from a list of workout logs.
 * The "best" is the set with the highest estimated 1RM (weight × reps × 0.033
 * + weight), which favours heavier submaximal sets fairly.
 */
export const bestSetsForUser = async (
  userId: string,
  logs?: WorkoutLog[],
): Promise<Record<string, BestSet>> => {
  const source = logs ?? (await workoutLogs.findByUserId(userId));
  const byExercise = new Map<string, WorkoutLog>();
  for (const log of source) {
    const current = byExercise.get(log.exerciseName);
    if (!current) {
      byExercise.set(log.exerciseName, log);
      continue;
    }
    if (estimate1RM(log) > estimate1RM(current)) byExercise.set(log.exerciseName, log);
  }
  const result: Record<string, BestSet> = {};
  byExercise.forEach((log, exerciseName) => {
    result[exerciseName] = {
      exerciseName,
      bestWeightKg: log.weightKg,
      bestReps: log.reps,
      estimated1RM: estimate1RM(log),
      readyToIncrease: log.reps >= 12 && log.weightKg > 0,
    };
  });
  return result;
};

export const estimate1RM = (log: WorkoutLog): number =>
  Math.round((log.weightKg * (1 + log.reps / 30)) * 10) / 10;

/** Progressive-overload suggestion: add 2.5 kg when the top of the range is hit. */
export const nextSuggestedWeight = (bestWeightKg: number): number =>
  Math.round((bestWeightKg + 2.5) * 10) / 10;
