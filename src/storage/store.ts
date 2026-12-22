import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ActivityLevel,
  Gender,
  GoalKey,
  Profile,
  todayKey,
} from '@/utils/fitness';

const PROFILE_KEY = 'fitness.profile';
const LOG_KEY = 'fitness.log';
const ROUTINE_KEY = 'fitness.routine';

export const LOG_ENTRY_TYPES = ['meal', 'water', 'cardio', 'workout'] as const;
export type LogEntryType = (typeof LOG_ENTRY_TYPES)[number];

export type LogEntry = {
  id: string;
  userId?: string;
  date: string;
  type: LogEntryType;
  label: string;
  calories?: number;
  waterMl?: number;
  minutes?: number;
  met?: number;
  createdAt: number;
};

export type RoutineItem = {
  id: string;
  label: string;
  done: boolean;
};

export type AppData = {
  profile: Profile | null;
  entries: LogEntry[];
  routine: RoutineItem[];
};

const emptyRoutine = (): RoutineItem[] => [
  { id: 'r-wake', label: 'Wake up & drink 500ml water', done: false },
  { id: 'r-mobility', label: 'Morning mobility / fasted cardio', done: false },
  { id: 'r-breakfast', label: 'High-protein breakfast', done: false },
  { id: 'r-prew', label: 'Pre-workout meal (05:00 PM)', done: false },
  { id: 'r-gym', label: 'Gym strength session (05:30 PM)', done: false },
  { id: 'r-post', label: 'Post-workout meal (07:30 PM)', done: false },
  { id: 'r-stretch', label: 'Evening stretching & sleep prep (10:00 PM)', done: false },
];

const todayRoutine = (): RoutineItem[] => {
  const items = emptyRoutine();
  items.forEach((item) => {
    const entry = (globalThis as unknown as { __routineSeed?: RoutineItem[] }).__routineSeed;
    void entry;
  });
  return items;
};

export const uid = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const readJson = async <T>(key: string, fallback: T): Promise<T> => {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch (error) {
    console.warn(`Unable to read saved data for ${key}.`, error);
    return fallback;
  }
};

const writeJson = async <T>(key: string, value: T): Promise<void> => {
  await AsyncStorage.setItem(key, JSON.stringify(value));
};

export const storage = {
  async loadProfile(): Promise<Profile | null> {
    const profile = await readJson<Profile | null>(PROFILE_KEY, null);
    return profile ?? null;
  },

  async saveProfile(profile: Profile): Promise<void> {
    await writeJson(PROFILE_KEY, profile);
  },

  async clearProfile(): Promise<void> {
    try {
      await AsyncStorage.removeItem(PROFILE_KEY);
    } catch {
      // ignore
    }
  },

  async loadEntries(): Promise<LogEntry[]> {
    const entries = await readJson<LogEntry[]>(LOG_KEY, []);
    return Array.isArray(entries) ? entries : [];
  },

  async loadEntriesForUser(userId: string): Promise<LogEntry[]> {
    const entries = await this.loadEntries();
    const migrated = entries.map((entry) =>
      entry.userId ? entry : { ...entry, userId },
    );
    if (migrated.some((entry, index) => entry !== entries[index])) {
      await writeJson(LOG_KEY, migrated);
    }
    return migrated.filter((entry) => entry.userId === userId);
  },

  async addEntry(entry: LogEntry): Promise<void> {
    const entries = await this.loadEntries();
    const otherUsers = entries.filter((item) => item.userId !== entry.userId);
    const userEntries = entries
      .filter((item) => item.userId === entry.userId)
      .filter((item) => item.id !== entry.id);
    const next = [...otherUsers, entry, ...userEntries.slice(0, 499)];
    await writeJson(LOG_KEY, next);
  },

  async removeEntry(id: string): Promise<void> {
    const entries = await this.loadEntries();
    await writeJson(
      LOG_KEY,
      entries.filter((entry) => entry.id !== id),
    );
  },

  async loadRoutine(date: string): Promise<RoutineItem[]> {
    const stored = await readJson<Record<string, RoutineItem[]>>(ROUTINE_KEY, {});
    const existing = stored[date];
    if (existing) return existing;
    const fresh = todayRoutine();
    await writeJson<Record<string, RoutineItem[]>>(ROUTINE_KEY, {
      ...stored,
      [date]: fresh,
    });
    return fresh;
  },

  async saveRoutine(date: string, items: RoutineItem[]): Promise<void> {
    const stored = await readJson<Record<string, RoutineItem[]>>(ROUTINE_KEY, {});
    await writeJson<Record<string, RoutineItem[]>>(ROUTINE_KEY, {
      ...stored,
      [date]: items,
    });
  },

  getTodayKey: todayKey,
};

export type ProfileInput = {
  gender: Gender;
  age: number;
  weightKg: number;
  heightCm: number;
  activity: ActivityLevel;
  goal: GoalKey;
};

export const defaultProfile = (input?: Partial<ProfileInput>): Profile => ({
  gender: input?.gender ?? 'male',
  age: input?.age ?? 30,
  weightKg: input?.weightKg ?? 75,
  heightCm: input?.heightCm ?? 178,
  activity: input?.activity ?? 'moderate',
  goal: input?.goal ?? 'fatLoss',
  onboarded: true,
});